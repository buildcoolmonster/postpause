"use client";

import { createContext, useContext } from "react";
import { logout } from "@/app/login/actions";

const Session = createContext(null);

export function SessionProvider({ session, children }) {
  return <Session.Provider value={session}>{children}</Session.Provider>;
}

export function useSession() {
  const data = useContext(Session);
  return { data, status: data ? "authenticated" : "unauthenticated" };
}

export function signIn() {
  window.location.assign("/login");
}

export async function signOut() {
  await logout();
  window.location.replace("/login");
}
