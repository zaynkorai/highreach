import { inngest } from "@/lib/inngest/client";
import { db, calls, contactActivities } from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { analyzeCallTranscript } from "@/lib/telephony/voice-ai";
import type { TranscriptSegment } from "@/types/telephony";

export const voiceCallPostProcess = inngest.createFunction(
    { id: "voice-call-post-process", retries: 2 },
    { event: "call.completed" },
    async ({ event, step }) => {
        const { tenant_id, call_id } = event.data;
        if (!tenant_id || !call_id) {
            return { skipped: true, reason: "missing_ids" };
        }

        const callRecord = await step.run("load-call", async () => {
            const [row] = await db
                .select()
                .from(calls)
                .where(and(eq(calls.id, call_id), eq(calls.tenantId, tenant_id)))
                .limit(1);
            return row || null;
        });

        if (!callRecord || !callRecord.transcript?.trim()) {
            return { skipped: true, reason: "no_transcript" };
        }

        const analysis = await step.run("analyze-transcript", async () => {
            const segments = Array.isArray(callRecord.transcriptSegments)
                ? (callRecord.transcriptSegments as TranscriptSegment[])
                : [];
            return await analyzeCallTranscript(callRecord.transcript || "", segments);
        });

        await step.run("save-analysis", async () => {
            const existingMeta = (callRecord.aiMetadata || {}) as Record<string, unknown>;
            await db
                .update(calls)
                .set({
                    aiSummary: analysis.summary,
                    aiSentiment: analysis.sentiment,
                    aiMetadata: {
                        ...existingMeta,
                        intent: analysis.intent,
                        actionItems: analysis.actionItems,
                        analysisModel: analysis.modelUsed,
                        analyzedAt: new Date().toISOString(),
                    },
                    updatedAt: new Date(),
                })
                .where(and(eq(calls.id, call_id), eq(calls.tenantId, tenant_id)));

            if (callRecord.contactId) {
                await db.insert(contactActivities).values({
                    contactId: callRecord.contactId,
                    tenantId: tenant_id,
                    type: "call_log",
                    content: `AI Call Summary (${analysis.sentiment}): ${analysis.summary}`,
                    metadata: {
                        call_id,
                        sentiment: analysis.sentiment,
                        intent: analysis.intent,
                        action_items: analysis.actionItems,
                    },
                });
            }
        });

        return { processed: true, call_id, sentiment: analysis.sentiment, intent: analysis.intent };
    }
);
