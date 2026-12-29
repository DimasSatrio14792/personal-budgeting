import React from 'react';
import { ThemeMode } from '../../types';

export function BrandLogo({
  size = 38,
  theme = 'light',
  className = '',
}: {
  size?: number;
  theme?: ThemeMode;
  className?: string;
}) {
  const isNoir = theme === 'noir';
  const gradId = isNoir ? 'pbLogoNoir' : 'pbLogoBlue';

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 512 512"
      fill="none"
      className={`shrink-0 drop-shadow-sm ${className}`}
      aria-label="Logo Personal Budgeting"
    >
      <defs>
        <linearGradient id={gradId} x1="40" y1="30" x2="472" y2="482" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor={isNoir ? '#18181B' : '#003E82'} />
          <stop offset="52%" stopColor={isNoir ? '#3F3F46' : '#0066CC'} />
          <stop offset="100%" stopColor={isNoir ? '#71717A' : '#00A8E8'} />
        </linearGradient>
      </defs>
      <rect x="16" y="16" width="480" height="480" rx="124" fill={`url(#${gradId})`} />
      <circle cx="400" cy="110" r="105" fill="rgba(255,255,255,0.14)" />
      <rect
        x="128"
        y="118"
        width="268"
        height="176"
        rx="34"
        transform="rotate(-7 262 206)"
        fill="rgba(255,255,255,0.28)"
        stroke="rgba(255,255,255,0.45)"
        strokeWidth="4"
      />
      <rect x="108" y="176" width="296" height="196" rx="38" fill="#FFFFFF" />
      <path
        d="M148 308 C186 270, 224 274, 256 248 C288 222, 326 232, 362 200"
        stroke={isNoir ? '#18181B' : '#005EB8'}
        strokeWidth="18"
        strokeLinecap="round"
        fill="none"
      />
      <circle cx="362" cy="200" r="14" fill={isNoir ? '#52525B' : '#0095DA'} />
      <rect x="148" y="214" width="66" height="22" rx="11" fill={isNoir ? '#E4E4E7' : '#BAE6FD'} />
    </svg>
  );
}
