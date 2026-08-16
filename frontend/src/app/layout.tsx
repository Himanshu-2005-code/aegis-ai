import '../styles/globals.css';
import { ReactNode } from 'react';

export const metadata = {
  title: 'Aegis — AI Code Review',
  description: 'AI-powered code review platform for engineering teams',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-aegis-surface text-gray-100 antialiased">
        {children}
      </body>
    </html>
  );
}
