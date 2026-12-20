import { APP_NAME } from "@/lib/brand";
import AgentWorkspace from "@/components/agent/AgentWorkspace";

export const metadata = {
  title: "AI Social Agent",
  description: `Conversational ${APP_NAME} AI marketing agent with context memory and multi-channel scheduling.`,
};

export default function AgentsPage() {
  return <AgentWorkspace />;
}
