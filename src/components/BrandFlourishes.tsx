import React from 'react';

/**
 * Blanchette Soho-inspired bespoke hairline ink botanical & patisserie ornaments.
 * Kept restrained and architectural — never cartoonish or cluttered.
 */

export function BotanicalDivider({
  className = '',
  tone = 'dark',
}: {
  className?: string;
  tone?: 'dark' | 'light';
}) {
  const stroke = tone === 'light' ? '#C8AE8C' : '#3B2E26';
  const lineClass = tone === 'light' ? 'bg-[#F5F0E8]/20' : 'bg-[#26201B]/15';

  return (
    <div className={`flex items-center gap-4 ${className}`} aria-hidden="true">
      <span className={`h-px flex-1 ${lineClass}`} />
      <svg
        width="36"
        height="16"
        viewBox="0 0 36 16"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
      >
        <path
          d="M2 8C8 8 12 3 18 3C24 3 28 8 34 8C28 8 24 13 18 13C12 13 8 8 2 8Z"
          stroke={stroke}
          strokeWidth="1"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="18" cy="8" r="2" fill={stroke} />
      </svg>
      <span className={`h-px flex-1 ${lineClass}`} />
    </div>
  );
}

export function CoffeeSprigIllustration({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 88 44"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M6 34C22 30 42 22 82 10"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinecap="round"
      />
      {/* Leaves */}
      <path
        d="M26 27C21 19 25 11 33 12C35 19 32 25 26 27Z"
        stroke="currentColor"
        strokeWidth="1.05"
      />
      <path
        d="M46 21C49 29 58 33 65 29C62 22 54 19 46 21Z"
        stroke="currentColor"
        strokeWidth="1.05"
      />
      <path
        d="M57 17C53 10 57 4 65 5C66 11 63 15 57 17Z"
        stroke="currentColor"
        strokeWidth="1.05"
      />
      {/* Coffee cherries */}
      <circle cx="38" cy="24" r="3" stroke="currentColor" strokeWidth="1.05" />
      <circle cx="43" cy="27" r="2.5" stroke="currentColor" strokeWidth="1.05" />
      <circle cx="69" cy="14" r="2.5" stroke="currentColor" strokeWidth="1.05" />
    </svg>
  );
}

export function CroissantLineArt({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 96 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M14 35C12 24 26 11 48 11C70 11 84 24 82 35C74 37 68 33 65 29C60 32 54 33 48 33C42 33 36 32 31 29C28 33 22 37 14 35Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {/* Laminated folds */}
      <path
        d="M36 13C34 20 35 27 38 32"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M60 13C62 20 61 27 58 32"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M24 20C23 25 25 29 28 31"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      />
      <path
        d="M72 20C73 25 71 29 68 31"
        stroke="currentColor"
        strokeWidth="1"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BistroHouseSeal({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 112 112"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <circle cx="56" cy="56" r="52" stroke="currentColor" strokeWidth="1" strokeDasharray="3 3" />
      <circle cx="56" cy="56" r="44" stroke="currentColor" strokeWidth="0.9" />
      <path
        d="M42 56H70M56 42V70"
        stroke="currentColor"
        strokeWidth="0.8"
        strokeOpacity="0.45"
      />
      <text
        x="56"
        y="36"
        textAnchor="middle"
        fill="currentColor"
        fontSize="7"
        letterSpacing="2.4"
        fontFamily="sans-serif"
      >
        SATELLITE
      </text>
      <text
        x="56"
        y="60"
        textAnchor="middle"
        fill="currentColor"
        fontSize="16"
        fontStyle="italic"
        fontFamily="Georgia, serif"
      >
        B &amp; B
      </text>
      <text
        x="56"
        y="80"
        textAnchor="middle"
        fill="currentColor"
        fontSize="6.5"
        letterSpacing="2"
        fontFamily="sans-serif"
      >
        100% EGGLESS
      </text>
    </svg>
  );
}
