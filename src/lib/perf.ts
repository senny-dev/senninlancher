import type { PerfMode } from '../types';

type NavigatorExt = Navigator & { deviceMemory?: number };

const nav = navigator as NavigatorExt;
const lowHardware = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 4;

export function resolvePerf(mode: PerfMode): 'low' | 'full' {
  if (mode === 'auto') return lowHardware ? 'low' : 'full';
  return mode;
}

export function isLow() {
  return document.documentElement.dataset.perf === 'low';
}
