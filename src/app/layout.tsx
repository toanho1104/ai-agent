import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Suspense } from "react";
import { Spinner, ToastProvider } from "@/components/ui";
import { AppShell } from "@/components/app/AppShell";

const themeScript = `try{var d=JSON.parse(localStorage.getItem("teamdesk:data")||"null");var t=(d&&d.settings&&d.settings.theme)||"system";if(t==="system")t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.setAttribute("data-theme",t)}catch(e){}`;

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TeamDesk",
  description: "Team task and project management",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning className={`${geistSans.variable} ${geistMono.variable}`}>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-dvh antialiased"><ToastProvider>
          <Suspense fallback={<div className="flex min-h-dvh items-center justify-center"><Spinner label="Loading TeamDesk" /></div>}>
            <AppShell>{children}</AppShell>
          </Suspense>
        </ToastProvider></body>
    </html>
  );
}
