import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Highlight AI API - 安全可靠的AI模型代理服务",
  description: "Highlight AI API代理服务，提供安全、可靠的AI模型访问，支持多种模型和OpenAI兼容接口。",
  keywords: ["Highlight AI", "API", "代理服务", "AI模型", "OpenAI", "TypeScript", "Next.js"],
  authors: [{ name: "三文鱼" }],
  openGraph: {
    title: "Highlight AI API",
    description: "安全、可靠的AI模型代理服务",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Highlight AI API",
    description: "安全、可靠的AI模型代理服务",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
