import { motion } from 'framer-motion';

/**
 * Vibrant animated calligraphic "M" monogram for Mizpah R
 * combining brush-stroke calligraphy with a golden fountain-pen nib & open-book arc.
 */
export default function MizpahLogo({ size = 34 }) {
  return (
    <motion.span
      className="relative inline-flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      whileHover={{ scale: 1.09, rotate: -3 }}
      transition={{ type: 'spring', stiffness: 320, damping: 18 }}
    >
      {/* Subtle vibrant crimson-amber halo pulse */}
      <motion.span
        aria-hidden="true"
        className="absolute inset-0 rounded-[9px]"
        style={{
          background: 'linear-gradient(135deg, #be123c 0%, #f97316 55%, #fbbf24 100%)',
          filter: 'blur(6px)',
          opacity: 0.45,
        }}
        animate={{ opacity: [0.35, 0.65, 0.35], scale: [0.96, 1.04, 0.96] }}
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      />

      <svg
        xmlns="http://www.w3.org/2000/svg"
        viewBox="0 0 128 128"
        width={size}
        height={size}
        fill="none"
        className="relative z-10 drop-shadow-sm"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="mizpahLogoBg" x1="12" y1="8" x2="118" y2="122" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#9f1239" />
            <stop offset="52%" stopColor="#be123c" />
            <stop offset="100%" stopColor="#ea580c" />
          </linearGradient>
          <linearGradient id="mizpahLogoGold" x1="34" y1="88" x2="96" y2="104" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#fde68a" />
            <stop offset="50%" stopColor="#fbbf24" />
            <stop offset="100%" stopColor="#fef3c7" />
          </linearGradient>
        </defs>

        <rect x="4" y="4" width="120" height="120" rx="30" fill="url(#mizpahLogoBg)" />
        <rect
          x="7"
          y="7"
          width="114"
          height="114"
          rx="27"
          stroke="rgba(255,255,255,0.28)"
          strokeWidth="2"
        />

        {/* Open-book literary arc */}
        <motion.path
          d="M26 94 C42 87, 56 89, 64 95 C72 89, 86 87, 102 94"
          stroke="url(#mizpahLogoGold)"
          strokeWidth="4.4"
          strokeLinecap="round"
          initial={{ pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 1.1, delay: 0.25, ease: 'easeOut' }}
        />

        {/* Expressive calligraphic brush "M" stroke */}
        <motion.path
          d="M32 82 C36 52, 46 34, 54 34 C60 34, 61 72, 65 72 C70 72, 74 44, 82 44 C88 44, 84 74, 92 75 C97 76, 101 71, 104 66"
          stroke="#ffffff"
          strokeWidth="11.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          initial={{ pathLength: 0 }}
          animate={{ pathLength: 1 }}
          transition={{ duration: 1.05, ease: [0.22, 1, 0.36, 1] }}
        />

        {/* Fountain-pen nib tip */}
        <motion.polygon
          points="103,60 111,53 107,65"
          fill="url(#mizpahLogoGold)"
          animate={{ scale: [1, 1.15, 1] }}
          transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
        />

        {/* Literary star / ink sparkle */}
        <motion.circle
          cx="96"
          cy="30"
          r="4.5"
          fill="url(#mizpahLogoGold)"
          animate={{ opacity: [0.6, 1, 0.6], scale: [0.85, 1.2, 0.85] }}
          transition={{ duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        />
      </svg>
    </motion.span>
  );
}
