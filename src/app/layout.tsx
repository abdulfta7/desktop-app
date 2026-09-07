import type { Metadata } from 'next';
import { Cairo } from 'next/font/google';
import './globals.css';
import type { ReactNode } from 'react';
import { ToastProvider } from '@/components/ui/toast';

const cairo = Cairo({
  variable: '--font-cairo',
  subsets: ['latin', 'arabic'],
  weight: ['300', '400', '500', '600', '700', '800', '900'],
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'نظام الإدارة والمحاسبة',
  description: 'نظام متكامل لإدارة الأعمال والمحاسبة',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="ar" dir="rtl" className={`${cairo.variable} h-full`}>
      <body className="min-h-full flex flex-col font-sans antialiased">
        <ToastProvider>
          {children}
        </ToastProvider>
      </body>
    </html>
  );
}
