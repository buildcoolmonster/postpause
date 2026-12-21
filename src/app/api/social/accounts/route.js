import { getVerifiedSession, isOwner } from "@/lib/auth";
import config from "@/lib/config";
import { listAccounts } from "@/lib/integrations/social-manager";

export async function GET() {
  const session = await getVerifiedSession();
  if (!session?.user) return new Response("Unauthorized", { status: 401 });
  const { email } = session.user;
  try {
    const accounts = await listAccounts(email, config.ai.apiKey, isOwner(email));
    return Response.json(accounts);
  } catch {
    return Response.json({ error: "Unable to load connected accounts." }, { status: 502 });
  }
}
