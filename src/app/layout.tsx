import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'MemFlow - 视觉记忆流',
  description: '将文本转化为视觉记忆卡片流',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body className="h-screen max-w-md mx-auto overflow-hidden relative bg-black">
        {children}
      </body>
    </html>
  );
}
