import { Variants } from 'framer-motion';

export const springToken = {
  type: 'spring' as const,
  stiffness: 260,
  damping: 24
};

export const transitionFast = { duration: 0.12, ease: 'easeOut' } as const;
export const transitionMedium = { duration: 0.22, ease: [0.25, 1, 0.5, 1] } as const;
export const transitionPremium = { duration: 0.32, ease: [0.25, 1, 0.5, 1] } as const;
export const transitionHero = { duration: 0.45, ease: [0.25, 1, 0.5, 1] } as const;

export const staggerContainer: Variants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.08
    }
  }
};

export const staggerItem: Variants = {
  hidden: { opacity: 0, y: 16 },
  show: {
    opacity: 1,
    y: 0,
    transition: springToken
  }
};

export const cardHover = {
  y: -4,
  scale: 1.01,
  filter: 'brightness(1.03)',
  boxShadow: '0 12px 30px rgba(200, 241, 53, 0.08), 0 0 15px rgba(200, 241, 53, 0.03)'
};

export const buttonHover = {
  scale: 1.03,
  y: -1,
  transition: transitionFast
};

export const clickActive = {
  scale: 0.97,
  transition: { duration: 0.08 }
};
