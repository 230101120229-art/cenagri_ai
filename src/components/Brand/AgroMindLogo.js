import React from 'react';

const AgroMindLogo = ({ size = 34, className = '', title = 'CenAgri AI Logo' }) => {
  const strokeWidth = 1.8;

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      role="img"
      aria-label={title}
      className={className}
    >
      <title>{title}</title>

      <defs>
        <linearGradient id="cenagriOrb" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0F172A" />
          <stop offset="0.55" stopColor="#0F766E" />
          <stop offset="1" stopColor="#22C55E" />
        </linearGradient>
        <linearGradient id="cenagriSpark" x1="18" y1="18" x2="46" y2="46" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#FDE68A" />
          <stop offset="1" stopColor="#F59E0B" />
        </linearGradient>
      </defs>

      <rect x="4" y="4" width="56" height="56" rx="16" fill="#F8FFFC" />
      <circle cx="32" cy="32" r="22" fill="url(#cenagriOrb)" fillOpacity="0.12" />

      <path
        d="M43 24.5C40.4 20.8 35.6 18.4 30.2 18.8C22.8 19.3 17.6 24.4 17.1 31.6C16.4 40 23 46.9 31.3 46.9C36.8 46.9 41.5 43.8 43.9 39.2"
        stroke="url(#cenagriOrb)"
        strokeWidth={strokeWidth * 1.7}
        strokeLinecap="round"
      />

      <path d="M29.4 23.6L23.6 37.4H29.6L34.1 28.6" stroke="#0F172A" strokeWidth={strokeWidth * 1.65} strokeLinecap="round" strokeLinejoin="round" />
      <path d="M34.8 26L40.6 40.4" stroke="#0F766E" strokeWidth={strokeWidth * 1.5} strokeLinecap="round" />
      <path d="M32.2 34.2H38.8" stroke="#0F766E" strokeWidth={strokeWidth * 1.45} strokeLinecap="round" />

      <path d="M41.4 18.6C43.6 17.4 45.8 16.9 48.1 17.4C47.6 19.8 46.2 21.6 44.1 22.9C42 24.1 39.8 24.6 37.5 24.1C38 21.7 39.4 19.8 41.4 18.6Z" fill="url(#cenagriSpark)" />
      <circle cx="44.5" cy="21.1" r="1" fill="#FFFFFF" />

      <circle cx="18.5" cy="45" r="1.5" fill="#0F766E" />
      <circle cx="46.5" cy="44" r="1.5" fill="#0F766E" />
      <circle cx="32" cy="48" r="1.5" fill="#22C55E" />
    </svg>
  );
};

export default AgroMindLogo;
