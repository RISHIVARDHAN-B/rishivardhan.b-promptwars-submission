import { motion } from 'motion/react';

export function BrandLogo({ size = 28 }: { size?: number }) {
  return (
    <div className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0">
      <motion.svg
        width={size}
        height={size}
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        initial={{ rotate: 0 }}
        animate={{ rotate: 360 }}
        transition={{ duration: 48, repeat: Infinity, ease: 'linear' }}
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="careeros_grad" x1="2" y1="2" x2="30" y2="30" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#FF4D6D" />
            <stop offset="55%" stopColor="#FF7A33" />
            <stop offset="100%" stopColor="#FFB703" />
          </linearGradient>
        </defs>
        <circle cx="16" cy="16" r="13.5" stroke="url(#careeros_grad)" strokeWidth="1.75" strokeDasharray="6 3" />
        <path
          d="M16 7.5L22.5 16L16 24.5L9.5 16L16 7.5Z"
          stroke="#F4F4F6"
          strokeWidth="1.6"
          strokeLinejoin="round"
        />
        <circle cx="16" cy="16" r="2.6" fill="url(#careeros_grad)" />
      </motion.svg>
      <span className="font-display text-lg font-bold tracking-tight text-[#F4F4F6]">
        CareerOS
      </span>
    </div>
  );
}
