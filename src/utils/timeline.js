const HOLD = 600;
const TRAVEL = 1500;
export const phaseTime = index => index * (HOLD + TRAVEL);
export const durationFor = route => phaseTime(route.length - 1) + HOLD;

export function phaseAt(time, route) {
  const index = Math.min(route.length - 2, Math.floor(time / (HOLD + TRAVEL)));
  const progress = Math.min(1, Math.max(0, (time - phaseTime(index) - HOLD) / TRAVEL));
  return [route[index], route[index + 1], progress];
}

// GIF delays are in centiseconds. Encode a still once during each pause.
export function animationFrames(route, speed) {
  const frames = [];
  const count = 30;
  let elapsed = 0;
  function append(time, until) {
    const end = Math.round(until / (10 * speed)) * 10;
    frames.push({ time, delay: end - elapsed });
    elapsed = end;
  }
  route.forEach((_, index) => {
    const start = phaseTime(index);
    const step = TRAVEL / count;
    const final = index === route.length - 1;
    append(start, start + HOLD + (final ? 0 : step));
    if (final) return;
    for (let n = 1; n < count; n++) {
      const time = start + HOLD + step*n;
      append(time, time+step);
    }
  });
  return frames;
}
