import '../styles/globals.css';
import { ReactNode } from 'react';
import { Fraunces, JetBrains_Mono, Space_Grotesk } from 'next/font/google';

const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-grotesk',
  display: 'swap',
});

const fraunces = Fraunces({
  subsets: ['latin'],
  variable: '--font-fraunces',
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

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en" className={`${spaceGrotesk.variable} ${fraunces.variable} ${jetbrainsMono.variable}`}>
      <body className="bg-aegis-surface text-[var(--aegis-text)] antialiased">
        {children}
      </body>
    </html>
  );
}
