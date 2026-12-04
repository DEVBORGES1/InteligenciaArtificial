import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Link } from 'react-router';
import { Logo } from '@/pages/landing/landing-ui';
import { ButtonLink } from '../ui/button';
import { Card } from '../ui/card';

export interface AuthTopLink {
  /** Question shown before the link, e.g. "Ainda não tem conta?". */
  prompt: string;
  label: string;
  to: string;
}

export interface AuthBubble {
  icon: LucideIcon;
  title: string;
  subtitle: string;
}

const gradients =
  'radial-gradient(60% 80% at 85% 100%,rgba(229,57,37,.55),transparent 70%),radial-gradient(40% 60% at 60% 110%,rgba(255,122,102,.25),transparent 70%),radial-gradient(50% 70% at 10% 0%,rgba(173,23,0,.35),transparent 70%),#120807';

const gridLines =
  'linear-gradient(rgba(229,57,37,.09) 1px,transparent 1px),linear-gradient(90deg,rgba(229,57,37,.09) 1px,transparent 1px)';

/**
 * Full-screen shell shared by the sign-in, sign-up and password pages: ember background, the
 * mascot on large screens and a glass card with the form.
 */
export function AuthCard({
  title,
  description,
  children,
  footer,
  topLink,
  bubble,
}: {
  title: string;
  description?: ReactNode;
  children: ReactNode;
  footer?: ReactNode;
  topLink?: AuthTopLink;
  bubble?: AuthBubble;
}) {
  const BubbleIcon = bubble?.icon;
  return (
    <div
      className="relative isolate min-h-dvh overflow-hidden bg-[#120807] text-fg"
      style={{
        ['--stage' as string]: 'min(100vw, 160dvh)',
        ['--card-left' as string]: 'calc((100vw - var(--stage)) / 2 + var(--stage) * 0.075)',
      }}
    >
      <div aria-hidden className="absolute inset-0 -z-10" style={{ background: gradients }} />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-[linear-gradient(90deg,rgba(11,11,11,.9)_0%,rgba(11,11,11,.6)_45%,rgba(11,11,11,.15)_100%)]"
      />
      <div
        aria-hidden
        className="absolute inset-0 -z-10 opacity-55"
        style={{
          backgroundImage: gridLines,
          backgroundSize: '56px 56px',
          maskImage: 'radial-gradient(70% 70% at 70% 40%,#000,transparent 100%)',
          WebkitMaskImage: 'radial-gradient(70% 70% at 70% 40%,#000,transparent 100%)',
        }}
      />
      {/*
        The art keeps the mockup's 1280×800 composition: everything is placed on a centered "stage"
        that is as wide as the screen, but never wider than 1.6× its height, so the mascot does not
        outgrow the card on wide screens. On short screens the art keeps the mockup's distance from
        the 420px card (instead of sliding under it) and is cropped on the right.
      */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-y-0 left-1/2 -z-10 hidden w-(--stage) -translate-x-1/2 lg:block"
      >
        <img
          src="/assets/mascote.webp"
          width={1000}
          height={943}
          alt=""
          className="absolute top-[18.75%] left-[max(36.7%,calc(7.5%_+_374px))] w-[64%] max-w-none drop-shadow-[0_30px_60px_rgba(0,0,0,.6)]"
        />
        {bubble && BubbleIcon && (
          <div className="absolute top-[18.75%] left-[max(44.7%,calc(7.5%_+_476px))] flex items-center gap-2.5 rounded-[14px_14px_4px_14px] border border-[#2e2e2e] bg-[rgba(24,24,24,.92)] py-[9px] pr-3.5 pl-[9px] shadow-[0_12px_32px_rgba(0,0,0,.45)] backdrop-blur-[8px]">
            <span className="flex size-[26px] flex-none items-center justify-center rounded-lg bg-primary-subtle text-[#ff7a66]">
              <BubbleIcon className="size-3.5" />
            </span>
            <span className="flex flex-col gap-px">
              <span className="text-[13px] font-medium whitespace-nowrap">{bubble.title}</span>
              <span className="font-mono text-[10.5px] whitespace-nowrap text-[#8a8a8a]">
                {bubble.subtitle}
              </span>
            </span>
          </div>
        )}
      </div>

      <div className="flex min-h-dvh flex-col">
        <header className="flex h-[76px] shrink-0 items-center gap-4 px-6 sm:px-12">
          <Link to="/" className="flex items-center gap-2.5" aria-label="DOCSENSE AI — início">
            <Logo size={28} />
            <span className="text-sm font-semibold tracking-[-0.01em] whitespace-nowrap">
              DOCSENSE <span className="text-primary">AI</span>
            </span>
          </Link>
          <span className="flex-1" />
          {topLink && (
            <>
              <span className="hidden text-[13.5px] text-[#d4d4d4] sm:inline">
                {topLink.prompt}
              </span>
              <ButtonLink to={topLink.to} variant="secondary">
                {topLink.label}
              </ButtonLink>
            </>
          )}
        </header>

        <main className="flex flex-1 items-center px-4 pt-2 pb-12 sm:px-12 lg:pl-(--card-left)">
          <div className="mx-auto w-full max-w-[420px] animate-slide-up lg:mx-0">
            <Card className="relative flex flex-col gap-6 overflow-hidden rounded-[18px] border-[#2c2c2c] bg-[rgba(23,23,23,.86)] p-6 shadow-[0_30px_80px_rgba(0,0,0,.5)] backdrop-blur-[14px] sm:p-8">
              <span
                aria-hidden
                className="absolute inset-x-0 top-0 h-px bg-[linear-gradient(90deg,transparent_10%,rgba(229,57,37,.6)_50%,transparent_90%)]"
              />
              <div className="flex flex-col gap-1.5">
                <h1 className="text-[28px] leading-[1.1] font-semibold tracking-[-0.035em]">
                  {title}
                </h1>
                {description && <p className="text-sm text-[#929292]">{description}</p>}
              </div>
              {children}
            </Card>
            {footer && <div className="mt-6 text-center text-sm text-muted">{footer}</div>}
          </div>
        </main>
        <p className="pointer-events-none absolute bottom-9 left-6 hidden font-mono text-[11px] tracking-[0.09em] text-[#8a8a8a] uppercase sm:left-12 lg:left-(--card-left) lg:block">
          Estude · Aprenda · Evolua
        </p>
      </div>
    </div>
  );
}
