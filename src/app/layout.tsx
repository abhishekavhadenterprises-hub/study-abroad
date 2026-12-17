import type { Metadata } from "next";
import { Geist, Geist_Mono, Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/layout/app-shell";
import { cn } from "@/lib/utils";
import { CIPStoreProvider } from "@/store/cip-store";

const inter = Inter({ subsets: ["latin"], variable: "--font-sans" });

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CIP Study Abroad & Immigration Experts",
  description:
    "Connected international education platform: AI Programme Matcher, Study-to-PR Pathway Simulator, and Education Loan Readiness Calculator.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={cn(
        "h-full antialiased",
        geistSans.variable,
        geistMono.variable,
        "font-sans",
        inter.variable,
      )}
    >
      <body className="min-h-full flex flex-col">
        <CIPStoreProvider>
          <AppShell>{children}</AppShell>
        </CIPStoreProvider>
      </body>
    </html>
  );
}
