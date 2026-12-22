// SDK timestamps are microseconds. Use signal time, even if a batch arrives late.
export function detector(windowMs = 900) {
  let last = -1, held = false, first = null, lockedUntil = 0;
  return (sample) => {
    const t = Number(sample.timestamp) / 1000;
    if (!Number.isFinite(t) || t <= last || t < 0) return;
    last = t;
    if (sample.stable === false && Object.hasOwn(sample,'stable')) {
      first = null;
      held = true;
      return;
    }
    if (!sample.detected) { held = false; return; }
    if (held) return;
    held = true;
    if (t < lockedUntil) return;
    if (first === null || t - first > windowMs) {
      first = t;
      return 'blink';
    }
    if (t - first < 140) return;
    first = null;
    lockedUntil = t + 1500;
    return 'turn';
  };
}
