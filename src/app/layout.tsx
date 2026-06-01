import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "英语口语助手",
  description: "AI驱动的英语口语练习助手",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="zh-CN">
      <body className="antialiased">
        {children}
      </body>
    </html>
  );
}
