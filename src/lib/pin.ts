import type { PinState } from '../types';

const enc = new TextEncoder();

const toHex = (buf: ArrayBuffer) => Array.from(new Uint8Array(buf), b => b.toString(16).padStart(2, '0')).join('');

async function digest(text: string): Promise<string> {
  if (globalThis.crypto?.subtle) return toHex(await crypto.subtle.digest('SHA-256', enc.encode(text)));
  let h = 2166136261;
  for (const ch of text) {
    h ^= ch.charCodeAt(0);
    h = Math.imul(h, 16777619);
  }
  return `fnv${(h >>> 0).toString(16)}`;
}

export function randomSalt(): string {
  const bytes = new Uint8Array(16);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') crypto.getRandomValues(bytes);
  else for (let i = 0; i < bytes.length; i++) bytes[i] = Math.floor(Math.random() * 256);
  return toHex(bytes.buffer);
}

export async function makePin(pin: string): Promise<PinState> {
  const salt = randomSalt();
  return { salt, hash: await digest(`${salt}:${pin}`), len: pin.length };
}

export async function checkPin(pin: string, s: PinState): Promise<boolean> {
  return (await digest(`${s.salt}:${pin}`)) === s.hash;
}
