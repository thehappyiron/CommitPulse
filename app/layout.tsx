import type { Metadata } from "next";
import { Plus_Jakarta_Sans, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const sans = Plus_Jakarta_Sans({
  variable: "--font-sans",
  subsets: ["latin"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "CommitPulse • Live Activity Tracker",
  description: "Monitor real-time GitHub commit activity and pushes from hackathon participants.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark h-full">
      <body
        className={`${sans.variable} ${mono.variable} antialiased bg-zinc-950 text-zinc-100 min-h-full flex flex-col`}
      >
        {children}
      </body>
    </html>
  );
}
