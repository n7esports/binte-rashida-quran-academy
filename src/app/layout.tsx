import type { Metadata } from 'next';
import { Cormorant_Garamond, Inter } from 'next/font/google';
import './globals.css';

const cormorant = Cormorant_Garamond({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-cormorant',
  display: 'swap',
});

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Binte Rashida Quran Academy | Dedicated One-to-One Online Quran Learning',
  description:
    'One-to-one online Quran Reading with Tajweed, Hifz-ul-Quran, Translation & Tafseer, Islamic Studies, and compassionate ADHD specialised learning support. Start your 3 Days Free Trial.',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${cormorant.variable} ${inter.variable} scroll-smooth`}>
      <body className="font-sans antialiased bg-[#FAFDF8] text-[#27403A] overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
