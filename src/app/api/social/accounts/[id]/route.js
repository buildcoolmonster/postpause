import { getVerifiedSession, isOwner } from "@/lib/auth";
import config from "@/lib/config";
import { listAccounts, EXTERNAL_ACCOUNTS, OWNER_ACCOUNTS } from "@/lib/integrations/social-manager";

async function changeAccount(req, { params }) {
  const session = await getVerifiedSession();
  if (!session?.user) return new Response("Unauthorized", { status: 401 });
  const { email } = session.user;
  const { id } = await params;
  const key = config.ai.apiKey;
  try {
    const accounts = await listAccounts(email, key, isOwner(email));
    const account = accounts.find(a => String(a.id) === id);
    if (!account) return Response.json({ error: "Account not found" }, { status: 404 });
    const base = account.ownerManaged ? OWNER_ACCOUNTS : EXTERNAL_ACCOUNTS;
    const headers = { "x-api-key": key };
    let body;
    if (req.method === "PATCH") {
      const name = (await req.json()).accountName;
      if (typeof name !== "string" || !name.trim()) {
        return Response.json({ error: "Enter an account name" }, { status: 400 });
      }
      headers["Content-Type"] = "application/json";
      body = JSON.stringify({ account_name: name.trim() });
    }
    const result = await fetch(base + "/" + account.id, { method: req.method, headers, body });
    if (!result.ok) throw new Error("Provider rejected change");
    return Response.json({ success: true });
  } catch {
    return Response.json({ error: "Unable to update the connected account." }, { status: 502 });
  }
}

export const DELETE = changeAccount;
export const PATCH = changeAccount;
