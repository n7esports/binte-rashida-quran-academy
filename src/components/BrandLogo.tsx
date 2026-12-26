'use client';

import { useState } from 'react';
import { BookOpen } from 'lucide-react';

interface BrandLogoProps {
  variant: 'light' | 'dark';
  className?: string;
}

/**
 * Supports /public/images/logo-light.png (for light backgrounds/header)
 * and /public/images/logo-dark.png (for dark backgrounds/footer).
 * Gracefully falls back to a crisp editorial wordmark until PNGs are dropped in.
 */
export function BrandLogo({ variant, className = '' }: BrandLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const src = variant === 'light' ? '/images/logo-light.png' : '/images/logo-dark.png';

  if (!imgFailed) {
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={src}
        alt="Binte Rashida Quran Academy"
        className={`h-10 w-auto object-contain ${className}`}
        onError={() => setImgFailed(true)}
      />
    );
  }

  const isDarkBg = variant === 'dark';

  return (
    <span className={`inline-flex items-center gap-2.5 select-none ${className}`}>
      <span
        className={`inline-flex h-10 w-10 items-center justify-center rounded-full border ${
          isDarkBg
            ? 'border-white/35 bg-white/10 text-white'
            : 'border-[#B1D3B9] bg-[#E6F2DD] text-[#4B7268]'
        }`}
      >
        <BookOpen className="h-5 w-5" strokeWidth={1.75} />
      </span>
      <span className="flex flex-col leading-tight">
        <span
          className={`font-serif text-xl font-semibold tracking-tight ${
            isDarkBg ? 'text-white' : 'text-[#27403A]'
          }`}
        >
          Binte Rashida
        </span>
        <span
          className={`text-[10px] font-medium uppercase tracking-[0.18em] ${
            isDarkBg ? 'text-[#E6F2DD]' : 'text-[#4B7268]'
          }`}
        >
          Quran Academy
        </span>
      </span>
    </span>
  );
}
