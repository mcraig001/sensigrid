import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import './globals.css';

const geistSans = Geist({ variable: '--font-geist-sans', subsets: ['latin'] });
const geistMono = Geist_Mono({ variable: '--font-geist-mono', subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'SensiGrid — Sensitivity Analysis Without Wrecking Your Excel Model',
  description:
    'Upload your .xlsx, pick inputs and an output cell, get a tornado chart and clean export in 60 seconds. Your original file stays untouched.',
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL ?? 'https://sensigrid.auriflowstudio.com'),
  openGraph: {
    title: 'SensiGrid — Sensitivity Analysis Without Wrecking Your Excel Model',
    description:
      'Upload your .xlsx, pick inputs and an output cell, get a tornado chart and clean export in 60 seconds.',
    type: 'website',
    url: '/',
    images: [{ url: '/og.png', width: 1200, height: 630, alt: 'SensiGrid' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'SensiGrid — Sensitivity Analysis Without Wrecking Your Excel Model',
    description: 'Upload .xlsx → pick inputs → get tornado chart in 60 seconds.',
    images: ['/og.png'],
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body className="min-h-screen flex flex-col">{children}</body>
    </html>
  );
}
