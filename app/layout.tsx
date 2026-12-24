import type { Metadata } from 'next';
import {
  Alata,
  Instrument_Sans,
  Noto_Sans_Arabic,
  Red_Hat_Mono,
} from 'next/font/google';
import './globals.css';

const alata = Alata({
  subsets: ['latin'],
  weight: '400',
  variable: '--font-alata',
});

const instrumentSans = Instrument_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-instrument-sans',
});

const redHatMono = Red_Hat_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-red-hat-mono',
});

const notoArabic = Noto_Sans_Arabic({
  subsets: ['arabic'],
  weight: ['400', '500', '600'],
  variable: '--font-noto-arabic',
});

export const metadata: Metadata = {
  title: 'Safar Saathi — Karachi Transit Companion',
  description:
    'Dark-mode Karachi transit command center combining Green Line BRT & Peoples Bus maps, PKR fare comparison, bilingual Urdu/Roman Urdu AI chat, and photo hazard reporting.',
  openGraph: {
    title: 'Safar Saathi — Karachi Transit Companion',
    description:
      'Dark-mode Karachi transit command center combining Green Line BRT & Peoples Bus maps, PKR fare comparison, bilingual Urdu/Roman Urdu AI chat, and photo hazard reporting.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Safar Saathi — Karachi Transit Companion',
    description:
      'Compare Green Line BRT, Peoples Bus, Rickshaw, and Ride-Hail fares in Karachi with Urdu/Roman Urdu AI routing.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`dark ${alata.variable} ${instrumentSans.variable} ${redHatMono.variable} ${notoArabic.variable}`}
    >
      <body
        suppressHydrationWarning
        className="bg-[#0b1120] font-sans text-[#eef0ff] antialiased selection:bg-[#06b6d4]/30 selection:text-[#acedff]"
      >
        {children}
      </body>
    </html>
  );
}
