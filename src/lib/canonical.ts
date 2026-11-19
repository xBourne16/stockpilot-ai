import { keccak256, toHex } from 'viem';
// Canonical v1: recursively sort object keys; retain array order; JSON encode UTF-8.
export function canonical(value: unknown): string {
  if (value === null || typeof value === 'boolean' || typeof value === 'string') return JSON.stringify(value);
  if (typeof value === 'number' && Number.isFinite(value)) return JSON.stringify(value);
  if (Array.isArray(value)) return '[' + value.map(canonical).join(',') + ']';
  if (typeof value === 'object' && value !== null) return '{' + Object.keys(value).sort().map(k => JSON.stringify(k) + ':' + canonical((value as Record<string, unknown>)[k])).join(',') + '}';
  throw new Error('Unsupported canonical value');
}
export function reportHash(value: unknown) { return keccak256(toHex(canonical(value))); }
