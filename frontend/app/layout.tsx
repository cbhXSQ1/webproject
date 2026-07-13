import type { Metadata } from 'next';
import { AuthProvider } from '@/lib/auth';
import Layout from '@/components/Layout';
import './globals.css';

export const metadata: Metadata = {
  title: '校园二手交易平台',
  description: '校园闲置物品流转',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN">
      <body>
        <AuthProvider>
          <Layout>{children}</Layout>
        </AuthProvider>
      </body>
    </html>
  );
}
