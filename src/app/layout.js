import { APP_NAME } from "@/lib/brand";
import { getVerifiedSession } from "@/lib/auth";
import LoginForm from "./login/LoginForm";
import { Inter } from "next/font/google";
import "./globals.css";
import { Providers } from "./providers";
import AppShell from "@/components/layout/AppShell";
import LiquidGlassDefs from "@/components/ui/LiquidGlassDefs";

const inter = Inter({ 
  variable: "--font-inter", 
  subsets: ["latin"], 
  display: "swap" 
});

export const metadata = {
  title: {
    default: `${APP_NAME} — AI Social Media Scheduler`,
    template: `%s | ${APP_NAME}`,
  },
  description: `Schedule, preview, and publish AI-powered content across all your social platforms with ${APP_NAME}.`,
};

export default async function RootLayout({ children }) {
  const session = await getVerifiedSession();
  return (
    <html lang="en" suppressHydrationWarning className="h-full w-full overflow-hidden">
      <body className={`${inter.variable} ${inter.className} h-full w-full antialiased overflow-hidden`}>
        <LiquidGlassDefs />
        <Providers session={session}>
          {session ? <AppShell>{children}</AppShell> : <LoginForm />}
        </Providers>
      </body>
    </html>
  );
}

