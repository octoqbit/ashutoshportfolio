export const clamp = (x, min = 0, max = 1) => Math.min(max, Math.max(min, Number.isFinite(x) ? x : 0));
export const ease = value => { const t = clamp(value); return t * t * (3 - 2 * t); };

// Exponential damping uses elapsed time so touch, mouse and high-refresh displays agree.
export function damp(current, target, seconds, rate = 16) {
  const next = current + (target - current) * (1 - Math.exp(-Math.max(0, seconds) * rate));
  return Math.abs(target - next) < .0001 ? target : next;
}

export function normalizePath(path) {
  return path === '/' ? '/' : `/${path.split('/').filter(Boolean).join('/')}/`;
}
