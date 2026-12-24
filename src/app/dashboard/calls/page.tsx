import { redirect } from "next/navigation";
import { getSessionWithRole } from "@/lib/auth/session";
import { TelephonyService } from "@/lib/services/telephony.service";
import { ContactService } from "@/lib/services/contact.service";
import { CallsClient } from "./components/calls-client";

export default async function CallsPage() {
    const session = await getSessionWithRole();
    if (!session) {
        redirect("/login");
    }

    const [calls, stats, voicemailDrops, queues, contactViews, compliance, ivrRoutes, voiceConfig, activeAiCalls] =
        await Promise.all([
            TelephonyService.getCalls(session.tenantId),
            TelephonyService.getCallStats(session.tenantId),
            TelephonyService.getVoicemailDrops(session.tenantId),
            TelephonyService.getDialerQueues(session.tenantId),
            ContactService.getContactViews(session.tenantId),
            TelephonyService.getCompliance(session.tenantId),
            TelephonyService.getIvrRoutes(session.tenantId),
            TelephonyService.getVoiceConfig(session.tenantId),
            TelephonyService.getActiveAiCalls(session.tenantId),
        ]);

    return (
        <CallsClient
            initialCalls={calls}
            initialStats={stats}
            initialVoicemailDrops={voicemailDrops}
            initialQueues={queues}
            contactViews={contactViews}
            initialCompliance={compliance}
            initialIvrRoutes={ivrRoutes}
            initialVoiceConfig={voiceConfig}
            initialActiveAiCalls={activeAiCalls}
            telnyxConfigured={Boolean(process.env.TELNYX_API_KEY)}
            webrtcConfigured={Boolean(process.env.TELNYX_API_KEY && process.env.TELNYX_CONNECTION_ID)}
        />
    );
}
