'use client';

import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { useIsClient } from '@/hooks/useIsClient';
import { animate } from 'animejs';
import {
  Compass,
  Terminal,
  Shapes,
  Sparkles,
  GraduationCap,
  BookOpen,
  Activity,
  type LucideIcon
} from 'lucide-react';

interface WelcomeAnimationProps {
  name: string;
  onComplete: () => void;
}

interface ThemeConfig {
  id: string;
  name: string;
  bg: string;
  accent: string;
  badgeBg: string;
  subtitle: string;
  Icon: LucideIcon;
}

const THEMES: ThemeConfig[] = [
  {
    id: 'cosmic',
    name: 'Cosmic Orbit',
    bg: 'bg-gradient-to-br from-background via-card to-background',
    accent: 'text-primary',
    badgeBg: 'bg-primary/10 border-primary/20 text-primary',
    subtitle: 'Menjelajahi Cakrawala Ilmu Pengetahuan',
    Icon: Compass
  },
  {
    id: 'cyber',
    name: 'Cyber Grid',
    bg: 'bg-gradient-to-br from-background via-card to-chart-2/20',
    accent: 'text-chart-2',
    badgeBg: 'bg-chart-2/15 border-chart-2/30 text-chart-2',
    subtitle: 'Inisialisasi Sistem Asesmen Digital Berkinerja Tinggi',
    Icon: Terminal
  },
  {
    id: 'origami',
    name: 'Geometric Origami',
    bg: 'bg-gradient-to-br from-background via-card to-chart-5/20',
    accent: 'text-chart-5',
    badgeBg: 'bg-chart-5/15 border-chart-5/30 text-chart-5',
    subtitle: 'Membuka Dimensi Baru Kemampuan Berpikir Kritis',
    Icon: Shapes
  },
  {
    id: 'celebration',
    name: 'Celebration Pulse',
    bg: 'bg-gradient-to-br from-background via-card to-chart-3/20',
    accent: 'text-chart-3',
    badgeBg: 'bg-chart-3/15 border-chart-3/30 text-chart-3',
    subtitle: 'Siapkan Semangat Menuju Prestasi Gemilang',
    Icon: Sparkles
  },
  {
    id: 'academic',
    name: 'Academic Achievement',
    bg: 'bg-gradient-to-br from-background via-card to-chart-4/20',
    accent: 'text-chart-4',
    badgeBg: 'bg-chart-4/15 border-chart-4/30 text-chart-4',
    subtitle: 'Menjunjung Tinggi Integritas & Keunggulan Belajar',
    Icon: GraduationCap
  },
  {
    id: 'curtain',
    name: 'Kinetic Curtain',
    bg: 'bg-gradient-to-br from-background via-muted to-accent/20',
    accent: 'text-accent-foreground',
    badgeBg: 'bg-accent/20 border-accent/40 text-accent-foreground',
    subtitle: 'Pintu Gerbang Menuju Potensi Tertinggi Terbuka',
    Icon: BookOpen
  },
  {
    id: 'zen',
    name: 'Zen Wave',
    bg: 'bg-gradient-to-br from-background via-card to-chart-1/20',
    accent: 'text-chart-1',
    badgeBg: 'bg-chart-1/15 border-chart-1/30 text-chart-1',
    subtitle: 'Ketenangan Fokus Menghasilkan Ketajaman Analisis',
    Icon: Activity
  }
];

export function WelcomeAnimation({ name, onComplete }: WelcomeAnimationProps) {
  const mounted = useIsClient();
  const [theme] = useState<ThemeConfig>(() => {
    if (typeof window !== 'undefined') {
      const lastIndexStr = localStorage.getItem('exaprep_welcome_theme_idx');
      const lastIndex = lastIndexStr ? parseInt(lastIndexStr, 10) : -1;
      const nextIndex = (lastIndex + 1) % THEMES.length;
      try {
        localStorage.setItem('exaprep_welcome_theme_idx', String(nextIndex));
      } catch { /* ignore */ }
      return THEMES[nextIndex] || THEMES[0];
    }
    return THEMES[0];
  });

  const containerRef = useRef<HTMLDivElement | null>(null);
  const cardRef = useRef<HTMLDivElement | null>(null);
  const iconRef = useRef<HTMLDivElement | null>(null);
  const titleRef = useRef<HTMLHeadingElement | null>(null);
  const nameRef = useRef<HTMLHeadingElement | null>(null);
  const subtitleRef = useRef<HTMLParagraphElement | null>(null);
  const wipeRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!mounted) return;

    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    // Failsafe timer: ensures onComplete is unconditionally called after 2.8 seconds
    const failsafeTimer = setTimeout(() => {
      document.body.style.overflow = originalOverflow;
      onComplete();
    }, 2800);

    const runningAnimations: Array<{ pause?: () => void; revert?: () => void }> = [];

    if (cardRef.current) {
      runningAnimations.push(
        animate(cardRef.current, {
          scale: [0.85, 1],
          opacity: [0, 1],
          duration: 650,
          ease: 'outBack'
        }) as unknown as { pause?: () => void; revert?: () => void }
      );
    }

    if (iconRef.current) {
      runningAnimations.push(
        animate(iconRef.current, {
          translateY: [0, -14, 0],
          rotate: [-5, 5, -5],
          scale: [1, 1.06, 1],
          duration: 2000,
          loop: true,
          ease: 'inOutSine'
        }) as unknown as { pause?: () => void; revert?: () => void }
      );
    }

    if (titleRef.current) {
      runningAnimations.push(
        animate(titleRef.current, {
          opacity: [0, 1],
          translateY: [-16, 0],
          duration: 450,
          delay: 180,
          ease: 'outQuad'
        }) as unknown as { pause?: () => void; revert?: () => void }
      );
    }

    if (nameRef.current) {
      runningAnimations.push(
        animate(nameRef.current, {
          opacity: [0, 1],
          translateY: [24, 0],
          scale: [0.92, 1],
          duration: 550,
          delay: 300,
          ease: 'outBack'
        }) as unknown as { pause?: () => void; revert?: () => void }
      );
    }

    if (subtitleRef.current) {
      runningAnimations.push(
        animate(subtitleRef.current, {
          opacity: [0, 1],
          translateY: [12, 0],
          duration: 450,
          delay: 450,
          ease: 'outQuad'
        }) as unknown as { pause?: () => void; revert?: () => void }
      );
    }

    const elements = containerRef.current?.querySelectorAll('.theme-geo-shape');
    if (elements && elements.length > 0) {
      elements.forEach((el, idx) => {
        runningAnimations.push(
          animate(el, {
            opacity: [0, 0.65, 0],
            translateY: [
              `${(idx % 2 === 0 ? 1 : -1) * 70}px`,
              `${(idx % 2 === 0 ? -1 : 1) * 100}px`
            ],
            rotate: [0, 180 + idx * 30],
            duration: 2000 + (idx % 3) * 300,
            delay: idx * 80,
            ease: 'outQuad'
          }) as unknown as { pause?: () => void; revert?: () => void }
        );
      });
    }

    if (wipeRef.current) {
      runningAnimations.push(
        animate(wipeRef.current, {
          top: ['100%', '0%'],
          delay: 2200,
          duration: 450,
          ease: 'inOutQuad',
          onComplete: () => {
            clearTimeout(failsafeTimer);
            document.body.style.overflow = originalOverflow;
            onComplete();
          }
        }) as unknown as { pause?: () => void; revert?: () => void }
      );
    }

    return () => {
      clearTimeout(failsafeTimer);
      document.body.style.overflow = originalOverflow;
      runningAnimations.forEach((anim) => {
        try {
          anim.pause?.();
          anim.revert?.();
        } catch { /* noop */ }
      });
    };
  }, [mounted, onComplete]);

  if (!mounted) return null;

  const CurrentIcon = theme.Icon;

  const content = (
    <div
      ref={containerRef}
      className={`fixed inset-0 w-screen h-screen z-[99999] flex items-center justify-center ${theme.bg} text-foreground overflow-hidden select-none p-4`}
    >
      {[...Array(12)].map((_, i) => (
        <div
          key={i}
          className="theme-geo-shape absolute rounded-2xl border border-foreground/10 bg-foreground/5 backdrop-blur-sm pointer-events-none opacity-0"
          style={{
            width: `${28 + (i % 4) * 18}px`,
            height: `${28 + (i % 4) * 18}px`,
            top: `${8 + (i * 7) % 78}%`,
            left: `${4 + (i * 13) % 88}%`,
            transform: `rotate(${i * 25}deg)`
          }}
        />
      ))}

      <div ref={cardRef} className="text-center z-10 max-w-lg w-full px-4 flex flex-col items-center justify-center opacity-0 my-auto">
        <div
          ref={iconRef}
          className="w-20 h-20 md:w-28 md:h-28 rounded-3xl bg-card/40 border border-border/40 backdrop-blur-md flex items-center justify-center shadow-2xl shadow-background/50 mb-5"
        >
          <CurrentIcon className={`w-10 h-10 md:w-14 md:h-14 ${theme.accent}`} />
        </div>

        <h1
          ref={titleRef}
          className="text-2xl md:text-4xl font-black tracking-tight text-foreground drop-shadow-md opacity-0"
        >
          Selamat Datang,
        </h1>

        <h2
          ref={nameRef}
          className={`text-xl md:text-3xl font-extrabold mt-3 px-5 py-2 rounded-2xl inline-block border backdrop-blur-md shadow-xl opacity-0 ${theme.badgeBg}`}
        >
          {name}
        </h2>

        <p
          ref={subtitleRef}
          className="mt-4 text-xs md:text-sm font-medium text-muted-foreground tracking-wide uppercase opacity-0 max-w-sm mx-auto"
        >
          {theme.subtitle}
        </p>
      </div>

      <div
        ref={wipeRef}
        className="absolute inset-0 bg-background z-20 pointer-events-none"
        style={{ top: '100%' }}
      />
    </div>
  );

  return createPortal(content, document.body);
}
