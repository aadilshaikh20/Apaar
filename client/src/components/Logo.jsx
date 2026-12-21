import { useId } from 'react';

/** Rounded tile with a bold "A"; the amber crossbar reads as a verified-record bar. */
export function LogoMark({ size = 36, className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" className={className} role="img" aria-label="APAAR Registry logo">
      <defs>
        <linearGradient id={`bg${id}`} x1="6" y1="4" x2="58" y2="62" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#1E3556" />
          <stop offset="1" stopColor="#0B6E6E" />
        </linearGradient>
        <linearGradient id={`hl${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity="0.22" />
          <stop offset="0.6" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#bg${id})`} />
      <rect width="64" height="64" rx="16" fill={`url(#hl${id})`} />
      <path d="M19 47 L32 17 L45 47" fill="none" stroke="#fff" strokeWidth="6.5" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M25.5 38.5 H38.5" stroke="#F5A83B" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}

export default function Logo({ size = 36, light = true, compact = false }) {
  return (
    <div className="flex items-center gap-3">
      <LogoMark size={size} />
      <div className="leading-tight">
        <div className={`text-lg font-bold tracking-tight ${light ? 'text-white' : 'text-ink'}`}>APAAR Registry</div>
        {!compact && <div className={`text-xs ${light ? 'text-white/70' : 'text-ink/60'}`}>AICTE student data platform</div>}
      </div>
    </div>
  );
}
