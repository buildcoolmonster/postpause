import { getVerifiedSession } from "@/lib/auth";
import LoginForm from "./login/LoginForm";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import AppShell from "@/components/layout/AppShell";

const inter = Inter({ 
  variable: "--font-inter", 
  subsets: ["latin"], 
  display: "swap" 
});

export const metadata = {
  title: "AI Social Media Scheduler & Creator Studio",
  description: "Schedule, preview and publish AI-powered content across all your social platforms.",
};

export default async function RootLayout({ children }) {
  const session = await getVerifiedSession();
  return (
    <html lang="en" suppressHydrationWarning className="h-full w-full overflow-hidden">
      <body className={`${inter.variable} ${inter.className} h-full w-full antialiased overflow-hidden`}>
        <Providers session={session}>
          {session ? <AppShell>{children}</AppShell> : <LoginForm />}
        </Providers>
      </body>
    </html>
  );
}

