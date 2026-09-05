import '../styles/globals.css';
import { ReactNode } from 'react';
import { Inter } from 'next/font/google';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata = {
  title: 'Aegis — AI Code Review',
  description: 'AI-powered code review platform for engineering teams',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={inter.variable}>
      <body className="bg-aegis-surface text-gray-100 antialiased">
        {children}
      </body>
    </html>
  );
}
