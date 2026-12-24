# AI Voice Receptionist Specification

Implemented across `/dashboard/calls` (AI Voice tab), `/api/telephony/voice-gateway`, `/api/webhooks/telnyx`, `src/lib/telephony/voice-ai.ts`, `src/lib/telephony/voice-tools.ts`, and `src/inngest/functions/voice-post-process.ts`.

## Pipeline
1. **Ingress**: Inbound call webhook (`call.initiated` / `call.answered`) on `/api/webhooks/telnyx` matches active IVR route or tenant AI Voice Receptionist (`voice_receptionist_configs`).
2. **Audio & STT**: Starts dual-channel MP3 recording (`recordCalls`) and Deepgram/Telnyx/Google live transcription (`transcribeCalls`, default `deepgram` / `nova-2`), appending finalized transcript segments to `calls.transcript_segments`.
3. **LLM Turn Engine**: `/api/telephony/voice-gateway` receives caller utterances (from external gateway with `x-voice-gateway-secret` or dashboard simulator with session auth), runs OpenRouter/OpenAI (with deterministic fallback), and executes enabled tools:
   - `search_kb` (pgvector RAG via `retrieveKnowledgeContext`)
   - `check_availability` (active calendars lookup)
   - `book_appointment` (logs high-priority booking request task)
   - `update_contact` (updates linked CRM contact)
   - `create_task` (creates follow-up task)
   - `transfer_human` (transfers call via Telnyx Call Control)
4. **TTS & Call Control**: Speaks reply via Telnyx `speak` (configurable voice/provider) and supports transfer or hangup signals.
5. **Post-Call Processing**: `call.hangup` emits `call.completed` to Inngest `voice-call-post-process`, which generates `calls.ai_summary`, `calls.ai_sentiment`, intent, and action items, and logs a `contact_activities` entry.
6. **Live Oversight**: `/dashboard/calls` AI Voice tab polls active AI calls with live transcripts and 1-click **Take Over** (transfers to `transfer_phone`) or **End**.

## Optional Environment Variables
- `TELNYX_API_KEY`, `TELNYX_PUBLIC_KEY`, `TELNYX_CONNECTION_ID`, `TELNYX_WEBHOOK_URL`
- `VOICE_GATEWAY_SECRET` (authenticates external STT/media gateway relays)
- `DEEPGRAM_API_KEY`, `ELEVENLABS_API_KEY`
- `OPENROUTER_API_KEY` / `OPENAI_API_KEY`
