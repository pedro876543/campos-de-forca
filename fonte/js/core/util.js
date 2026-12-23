export const THREE = window.THREE;

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export const lerp = (a, b, t) => a + (b - a) * t;
export const damp = (a, b, k, dt) => lerp(a, b, 1 - Math.exp(-k * dt));
export const dist2D = (ax, az, bx, bz) => Math.hypot(ax - bx, az - bz);
export const rand = (a = 0, b = 1) => a + Math.random() * (b - a);

export function angleLerp(a, b, t) {
  let d = ((b - a + Math.PI) % (Math.PI * 2));
  if (d < 0) d += Math.PI * 2;
  return a + (d - Math.PI) * t;
}

// Gerador determinístico para cenário (mesmo bairro em todo carregamento).
export function seeded(seed = 1) {
  let s = seed % 2147483647; if (s <= 0) s += 2147483646;
  return () => (s = s * 16807 % 2147483647) / 2147483647;
}

export class Emitter {
  constructor() { this.h = {}; }
  on(ev, fn) { (this.h[ev] ||= []).push(fn); return () => this.off(ev, fn); }
  off(ev, fn) { this.h[ev] = (this.h[ev] || []).filter(f => f !== fn); }
  emit(ev, data) { (this.h[ev] || []).slice().forEach(f => f(data)); }
}

export const storage = {
  get(k) { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem(k); } catch { /* sem armazenamento */ } },
};
