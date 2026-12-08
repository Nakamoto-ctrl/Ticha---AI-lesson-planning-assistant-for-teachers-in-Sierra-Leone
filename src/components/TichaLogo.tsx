import React from 'react';

interface TichaBubbleIconProps {
  className?: string;
  ariaLabel?: string;
}

// Inline SVG for the Ticha green speech-bubble tile containing the gold Greek letter α
export const TichaBubbleIcon: React.FC<TichaBubbleIconProps> = ({
  className = 'w-8 h-8',
  ariaLabel,
}) => (
  <svg
    viewBox="0 0 150 160"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    role={ariaLabel ? 'img' : undefined}
    aria-label={ariaLabel}
    aria-hidden={ariaLabel ? undefined : true}
  >
    <path
      d="M18 8h96a18 18 0 0 1 18 18v90a18 18 0 0 1-18 18H58l-30 26v-26H18A18 18 0 0 1 0 116V26A18 18 0 0 1 18 8z"
      fill="#0B6B4F"
    />
    <text
      x="66"
      y="108"
      fontFamily="Arial,sans-serif"
      fontWeight="700"
      fontSize="100"
      fill="#FFD84D"
      textAnchor="middle"
    >
      α
    </text>
  </svg>
);

interface TichaWordmarkProps {
  size?: 'sm' | 'md' | 'lg';
  inverted?: boolean;
}

// Full Ticha wordmark: bold "Tich" paired seamlessly with the α speech-bubble tile
export const TichaWordmark: React.FC<TichaWordmarkProps> = ({
  size = 'lg',
  inverted = false,
}) => {
  const config = {
    sm: {
      text: 'text-xl',
      bubble: 'w-6 h-6.5 translate-y-[2px]',
      gap: 'gap-0.5',
    },
    md: {
      text: 'text-3xl',
      bubble: 'w-8 h-9 translate-y-[3px]',
      gap: 'gap-1',
    },
    lg: {
      text: 'text-4xl sm:text-5xl',
      bubble: 'w-11 h-12 sm:w-13 sm:h-14 translate-y-[4px]',
      gap: 'gap-1',
    },
  }[size];

  return (
    <span
      className={`inline-flex items-center ${config.gap} leading-none select-none`}
      aria-label="Ticha"
    >
      <span
        className={`${config.text} font-extrabold tracking-tight ${
          inverted ? 'text-white' : 'text-[#12332B]'
        }`}
      >
        Tich
      </span>
      <span
        className={
          inverted
            ? 'inline-flex items-center justify-center rounded-lg bg-white/12 p-0.5'
            : 'inline-flex items-center'
        }
      >
        <TichaBubbleIcon className={config.bubble} />
      </span>
    </span>
  );
};
