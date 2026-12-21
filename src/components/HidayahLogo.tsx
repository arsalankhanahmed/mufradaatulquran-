import React from 'react';

interface HidayahLogoProps {
  className?: string;
}

export const HidayahLogo: React.FC<HidayahLogoProps> = ({ className = 'h-8 w-8' }) => {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      fill="none"
      aria-hidden="true"
      className={className}
    >
      <rect
        width="40"
        height="40"
        rx="10"
        className="fill-emerald-900 dark:fill-emerald-500"
      />
      <rect
        x="3.5"
        y="3.5"
        width="33"
        height="33"
        rx="8"
        className="stroke-emerald-300/30 dark:stroke-emerald-950/20"
        strokeWidth="1"
      />
      {/* Four-point guidance star */}
      <path
        d="M20 7.2L21.75 11.1L25.65 12.85L21.75 14.6L20 18.5L18.25 14.6L14.35 12.85L18.25 11.1L20 7.2Z"
        className="fill-amber-300 dark:fill-emerald-950"
      />
      {/* Open manuscript pages */}
      <path
        d="M9.5 18.5C9.5 17.67 10.17 17 11 17C14.2 17 17.2 18.1 20 20.1C22.8 18.1 25.8 17 29 17C29.83 17 30.5 17.67 30.5 18.5V29C30.5 29.83 29.83 30.5 29 30.5C25.8 30.5 22.8 31.3 20 33C17.2 31.3 14.2 30.5 11 30.5C10.17 30.5 9.5 29.83 9.5 29V18.5Z"
        className="fill-[#FAF9F6] dark:fill-emerald-950"
      />
      <path
        d="M20 20.1V33"
        className="stroke-emerald-900 dark:stroke-emerald-400"
        strokeWidth="1.6"
        strokeLinecap="round"
      />
      <path
        d="M12.5 21.8C14.5 22.1 16.3 22.8 17.8 23.8M12.5 25.3C14.5 25.6 16.3 26.2 17.8 27.1"
        className="stroke-emerald-800/55 dark:stroke-emerald-300/75"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M27.5 21.8C25.5 22.1 23.7 22.8 22.2 23.8M27.5 25.3C25.5 25.6 23.7 26.2 22.2 27.1"
        className="stroke-emerald-800/55 dark:stroke-emerald-300/75"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
};
