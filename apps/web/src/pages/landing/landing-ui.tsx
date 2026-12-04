import type { ReactNode } from 'react';
import { MONO } from './landing-styles';

/** The "D" brand mark used across the landing page. */
export function Logo({ size }: { size: number }) {
  return (
    <svg viewBox="0 0 48 48" width={size} height={size} aria-hidden style={{ display: 'block' }}>
      <path d="M7 5h17.5C35.8 5 43 12.7 43 24S35.8 43 24.5 43H7l5.5-6.5V11.5z" fill="#e53925" />
      <path d="M19 16.5v15l12-7.5z" fill="#0b0b0b" />
    </svg>
  );
}

/** Small uppercase mono label that sits above section headings. */
export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <span
      style={{
        fontFamily: MONO,
        fontSize: 11,
        fontWeight: 500,
        letterSpacing: '0.09em',
        color: '#ff7a66',
        textTransform: 'uppercase',
      }}
    >
      {children}
    </span>
  );
}

/** File-type chip ("PDF", "DOCX"...). */
export function TypeChip({ children, small }: { children: ReactNode; small?: boolean }) {
  return (
    <span
      style={{
        display: 'inline-flex',
        height: small ? 19 : 21,
        alignItems: 'center',
        borderRadius: 5,
        border: '1px solid #2c2c2c',
        background: '#1d1d1d',
        padding: small ? '0 6px' : '0 7px',
        fontFamily: MONO,
        fontSize: small ? 10 : 10.5,
        letterSpacing: '0.04em',
        color: '#a1a1a1',
      }}
    >
      {children}
    </span>
  );
}

/** Small count badge ("18", "4"). */
export function CountBadge({ children, hot }: { children: ReactNode; hot?: boolean }) {
  return (
    <span
      style={{
        borderRadius: 6,
        padding: '2px 6px',
        fontFamily: MONO,
        fontSize: 10.5,
        lineHeight: 1,
        background: hot ? 'rgba(229,57,37,.14)' : '#202020',
        color: hot ? '#ff7a66' : '#8a8a8a',
      }}
    >
      {children}
    </span>
  );
}

/** Thin progress bar. */
export function Bar({ value, color }: { value: number; color: string }) {
  return (
    <span
      style={{
        display: 'block',
        height: 4,
        overflow: 'hidden',
        borderRadius: 4,
        background: '#262626',
      }}
    >
      <span
        style={{
          display: 'block',
          height: '100%',
          width: `${value}%`,
          borderRadius: 4,
          background: color,
        }}
      />
    </span>
  );
}

/** Hairline accent used on the top edge of featured cards. */
export function TopGlow() {
  return (
    <span
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        height: 1,
        background: 'linear-gradient(90deg,transparent 10%,rgba(229,57,37,.6) 50%,transparent 90%)',
      }}
    />
  );
}
