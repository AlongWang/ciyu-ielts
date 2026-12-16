import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "词屿 · 雅思词汇",
  description: "雅思词汇间隔复习与学习打卡",
  icons: {
    icon: "/favicon.svg",
    shortcut: "/favicon.svg",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">{children}</body>
    </html>
  );
}
