import { getVerifiedSession, isOwner } from "@/lib/auth";
import config from "@/lib/config";
import { connectSocial } from "@/lib/integrations/connect";

export async function POST(req) {
  const session = await getVerifiedSession();
  if (!session?.user) return Response.json({ error: "Please sign in again." }, { status: 401 });
  const body = await req.json().catch(() => null);
  const apiKey = config.ai.apiKey;
  if (!apiKey) return Response.json({ error: "The administrator needs to configure MUAPIAPP_API_KEY." }, { status: 503 });
  const { email } = session.user;
  const origin = process.env.NODE_ENV === "development" ? req.url : config.auth.url;
  if (!URL.canParse(origin)) return Response.json({ error: "Check the configured app URL." }, { status: 503 });
  const result = await connectSocial({
    platform: body?.platform, email, apiKey, owner: isOwner(email),
    accountName: typeof body?.accountName === "string" ? body.accountName.trim() : "",
    redirect: new URL("/integrations", origin).href,
  });
  return result.url ? Response.json(result) : Response.json({ error: result.error }, { status: result.status });
}
