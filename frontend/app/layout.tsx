import type { Metadata } from 'next';
import { Noto_Sans_SC } from 'next/font/google';
import { AuthProvider } from '@/lib/auth';
import Layout from '@/components/Layout';
import './globals.css';

const notoSans = Noto_Sans_SC({
  subsets: ['latin'],
  weight: ['400', '500', '700'],
});

export const metadata: Metadata = {
  title: '校园二手交易平台',
  description: '校园闲置物品流转',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" className={notoSans.className}>
      <body>
        <AuthProvider>
          <Layout>{children}</Layout>
        </AuthProvider>
      </body>
    </html>
  );
}
