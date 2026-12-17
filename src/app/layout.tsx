import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { Suspense } from "react";
import { Spinner, ToastProvider } from "@/components/ui";
import { Shell } from "@/components/app/Shell";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export const metadata: Metadata = {
  title: "TeamDesk",
  description: "Team task and project management",
};

// Runs before first paint so a saved theme never flashes the wrong colors.
const themeScript = `try{var t=((JSON.parse(localStorage.getItem("teamdesk:data"))||{}).settings||{}).theme;if(t==="system"||!t)t=matchMedia("(prefers-color-scheme: dark)").matches?"dark":"light";document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`} suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="min-h-dvh antialiased">
        <ToastProvider>
          <Suspense fallback={<div className="flex min-h-dvh items-center justify-center"><Spinner label="Loading TeamDesk" /></div>}>
            <Shell>{children}</Shell>
          </Suspense>
        </ToastProvider>
      </body>
    </html>
  );
}
