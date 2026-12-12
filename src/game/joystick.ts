const radius = 44;
const dead = 7;

export function stickVector(dx: number, dy: number) {
  const d = Math.hypot(dx, dy);
  const speed = Math.min(1, Math.max(0, (d - dead) / (radius - dead)));
  const x = dx / (d || 1), y = dy / (d || 1);
  return { vx: x * speed, vy: y * speed, left: x * Math.min(radius,d), top: y * Math.min(radius,d) };
}

export function mountStick(canvas: HTMLCanvasElement, pad: HTMLElement, allowed: (event: PointerEvent) => boolean) {
  const knob = pad.querySelector('i')!;
  const signal = new AbortController();
  const options = { signal: signal.signal };
  const motion = { vx: 0, vy: 0 };
  let pointer: number | null = null, x = 0, y = 0;

  function reset() {
    const id = pointer;
    pointer = null;
    motion.vx = motion.vy = 0;
    pad.classList.remove('held');
    if (id !== null && canvas.hasPointerCapture(id)) canvas.releasePointerCapture(id);
  }

  canvas.addEventListener('pointerdown', e => {
    if (pointer !== null || e.button !== 0 || !allowed(e)) return;
    pointer = e.pointerId;
    canvas.setPointerCapture(pointer);
    x = e.clientX;
    y = e.clientY;
    pad.style.left = x + 'px';
    pad.style.top = y + 'px';
    knob.style.transform = 'none';
  }, options);

  canvas.addEventListener('pointermove', e => {
    if (e.pointerId !== pointer) return;
    const v = stickVector(e.clientX - x, e.clientY - y);
    if (v.vx || v.vy) pad.classList.add('held');
    motion.vx = v.vx;
    motion.vy = v.vy;
    knob.style.transform = `translate(${v.left}px,${v.top}px)`;
  }, options);

  for (const event of ['pointerup', 'pointercancel', 'lostpointercapture'] as const) {
    canvas.addEventListener(event, e => { if (pointer === e.pointerId) reset(); }, options);
  }
  window.addEventListener('blur', reset, options);
  window.addEventListener('resize', reset, options);
  document.addEventListener('visibilitychange', reset, options);
  document.addEventListener('world-stop', reset, options);
  return { motion, reset, destroy() { signal.abort(); reset(); } };
}
