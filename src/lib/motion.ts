import type { Transition } from 'motion/react';

export const EASE = {
  standard: [0.2, 0, 0, 1] as [number, number, number, number],
  decelerate: [0.05, 0.7, 0.1, 1] as [number, number, number, number],
  accelerate: [0.3, 0, 1, 1] as [number, number, number, number],
};

export const DUR = { short: 0.2, medium: 0.3, long: 0.5 };

export const enter: Transition = { duration: DUR.medium, ease: EASE.decelerate };
export const exit: Transition = { duration: DUR.short, ease: EASE.accelerate };
export const standard: Transition = { duration: DUR.medium, ease: EASE.standard };
export const emphasized: Transition = { duration: DUR.long, ease: EASE.standard };
