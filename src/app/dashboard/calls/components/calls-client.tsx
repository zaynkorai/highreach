"use client";

import { useState } from "react";
import { PhoneCall, Bot, GitFork, ShieldCheck, Voicemail, ListOrdered } from "lucide-react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useSoftphoneStore } from "@/stores/softphone-store";
import { CallLogsTab } from "./call-logs-tab";
import { PowerDialerTab } from "./power-dialer-tab";
import { VoicemailDropsTab } from "./voicemail-drops-tab";
import { IvrTab } from "./ivr-tab";
import { VoiceAiTab } from "./voice-ai-tab";
import { ComplianceTab } from "./compliance-tab";
import type { ContactView } from "@/types/contact";
import type {
    CallLogItem,
    CallStats,
    DialerQueueSummary,
    IvrRouteItem,
    TelephonyComplianceData,
    VoicemailDropItem,
    VoiceReceptionistConfigData,
} from "@/types/telephony";

interface CallsClientProps {
    initialCalls: CallLogItem[];
    initialStats: CallStats;
    initialVoicemailDrops: VoicemailDropItem[];
    initialQueues: DialerQueueSummary[];
    contactViews: ContactView[];
    initialCompliance: TelephonyComplianceData;
    initialIvrRoutes: IvrRouteItem[];
    initialVoiceConfig: VoiceReceptionistConfigData;
    initialActiveAiCalls: CallLogItem[];
    telnyxConfigured: boolean;
    webrtcConfigured: boolean;
}

export function CallsClient({
    initialCalls,
    initialStats,
    initialVoicemailDrops,
    initialQueues,
    contactViews,
    initialCompliance,
    initialIvrRoutes,
    initialVoiceConfig,
    initialActiveAiCalls,
    telnyxConfigured,
    webrtcConfigured,
}: CallsClientProps) {
    const setSoftphoneOpen = useSoftphoneStore((s) => s.setOpen);
    const [calls, setCalls] = useState(initialCalls);
    const [stats, setStats] = useState(initialStats);
    const [voicemailDrops, setVoicemailDrops] = useState(initialVoicemailDrops);
    const [queues, setQueues] = useState(initialQueues);
    const [ivrRoutes, setIvrRoutes] = useState(initialIvrRoutes);

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">Calls &amp; Voice</h1>
                    <p className="text-sm text-muted-foreground">
                        Softphone, Power Dialer, voicemail drops, IVR routing, AI Voice Receptionist, and 10DLC/TCPA compliance.
                    </p>
                </div>
                <div className="flex items-center gap-2">
                    <Badge
                        variant="outline"
                        className={
                            webrtcConfigured
                                ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20"
                                : telnyxConfigured
                                ? "bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20"
                                : "bg-zinc-500/10 text-zinc-600 dark:text-zinc-400"
                        }
                    >
                        {webrtcConfigured ? "WebRTC Ready" : telnyxConfigured ? "Call Control Mode" : "Simulated Mode"}
                    </Badge>
                    <Button size="sm" onClick={() => setSoftphoneOpen(true)} className="gap-1.5">
                        <PhoneCall className="w-3.5 h-3.5" /> Open Softphone
                    </Button>
                </div>
            </div>

            <Tabs defaultValue="logs" className="space-y-5">
                <TabsList className="flex flex-wrap h-auto gap-1 justify-start">
                    <TabsTrigger value="logs" className="gap-1.5 text-xs">
                        <PhoneCall className="w-3.5 h-3.5" /> Logs &amp; Reporting
                    </TabsTrigger>
                    <TabsTrigger value="dialer" className="gap-1.5 text-xs">
                        <ListOrdered className="w-3.5 h-3.5" /> Power Dialer
                    </TabsTrigger>
                    <TabsTrigger value="voicemail" className="gap-1.5 text-xs">
                        <Voicemail className="w-3.5 h-3.5" /> Voicemail Drops
                    </TabsTrigger>
                    <TabsTrigger value="ivr" className="gap-1.5 text-xs">
                        <GitFork className="w-3.5 h-3.5" /> IVR &amp; Routing
                    </TabsTrigger>
                    <TabsTrigger value="voice-ai" className="gap-1.5 text-xs">
                        <Bot className="w-3.5 h-3.5" /> AI Voice
                    </TabsTrigger>
                    <TabsTrigger value="compliance" className="gap-1.5 text-xs">
                        <ShieldCheck className="w-3.5 h-3.5" /> 10DLC &amp; TCPA
                    </TabsTrigger>
                </TabsList>

                <TabsContent value="logs">
                    <CallLogsTab
                        calls={calls}
                        stats={stats}
                        onUpdate={(nextCalls, nextStats) => {
                            setCalls(nextCalls);
                            setStats(nextStats);
                        }}
                    />
                </TabsContent>

                <TabsContent value="dialer">
                    <PowerDialerTab
                        queues={queues}
                        views={contactViews}
                        voicemailDrops={voicemailDrops}
                        onQueuesChange={setQueues}
                    />
                </TabsContent>

                <TabsContent value="voicemail">
                    <VoicemailDropsTab drops={voicemailDrops} onDropsChange={setVoicemailDrops} />
                </TabsContent>

                <TabsContent value="ivr">
                    <IvrTab routes={ivrRoutes} onRoutesChange={setIvrRoutes} />
                </TabsContent>

                <TabsContent value="voice-ai">
                    <VoiceAiTab initialConfig={initialVoiceConfig} initialActiveCalls={initialActiveAiCalls} />
                </TabsContent>

                <TabsContent value="compliance">
                    <ComplianceTab initialCompliance={initialCompliance} />
                </TabsContent>
            </Tabs>
        </div>
    );
}
