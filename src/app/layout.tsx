import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "智能作业生成与批改系统",
  description: "基于AI的中高考作业自动生成、PDF导出与手写批改系统",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="zh-CN">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
