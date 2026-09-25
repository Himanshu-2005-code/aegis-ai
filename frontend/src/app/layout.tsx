import '../styles/globals.css';
import { ReactNode } from 'react';
import { JetBrains_Mono, Rajdhani, Teko } from 'next/font/google';

const rajdhani = Rajdhani({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-rajdhani',
  display: 'swap',
});

const teko = Teko({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-teko',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jbmono',
  display: 'swap',
});

export const metadata = {
  title: 'Aegis AI — Automated PR Review',
  description: 'Automated code-review platform for GitHub pull requests: a deterministic rule engine plus an optional, output-validated LLM reviewer.',
};

// Tints the mobile browser address bar to match the dark HUD background.
export const viewport = {
  themeColor: '#07090a',
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${rajdhani.variable} ${teko.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-aegis-surface text-[var(--aegis-text)] antialiased">
        {children}
      </body>
    </html>
  );
}
