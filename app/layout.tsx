import type { Metadata } from "next";
import "../styles.css";

export const metadata: Metadata = {
  title: "香港身份与赴港生育路径评估",
  description: "3 分钟完成香港身份与赴港生育路径初步评估，生成精简版路径报告。",
  openGraph: {
    title: "香港身份与赴港生育路径评估",
    description: "面向家庭资产配置、子女教育与赴港生育规划的在线评估。",
    images: ["/hk-assessment-cover-premium.png"],
  },
  twitter: {
    card: "summary_large_image",
    title: "香港身份与赴港生育路径评估",
    description: "3 分钟完成香港身份与赴港生育路径初步评估。",
    images: ["/hk-assessment-cover-premium.png"],
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-CN">
      <body>{children}</body>
    </html>
  );
}
