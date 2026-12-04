import type { CSSProperties } from 'react';

export const MONO = 'var(--lp-mono)';

export const sectionHeading: CSSProperties = {
  margin: 0,
  fontSize: 'clamp(30px,4.2vw,46px)',
  lineHeight: 1.06,
  fontWeight: 600,
  letterSpacing: '-0.035em',
  textWrap: 'balance',
};

export const sectionPad = 'clamp(72px,10vw,128px) 0 0';

export const container: CSSProperties = { maxWidth: 1200, margin: '0 auto', padding: '0 24px' };

export const primaryButton: CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  borderRadius: 12,
  border: '1px solid #e53925',
  background: '#e53925',
  fontSize: 14.5,
  fontWeight: 500,
  color: '#fff',
  whiteSpace: 'nowrap',
};
