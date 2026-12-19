import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";

export default async function Login() {
  if (await getVerifiedSession()) redirect("/");
  return null;
}
