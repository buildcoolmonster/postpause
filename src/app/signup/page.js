import { redirect } from "next/navigation";
import { getVerifiedSession } from "@/lib/auth";

export default async function Signup() {
  if (await getVerifiedSession()) redirect("/");
  return null;
}
