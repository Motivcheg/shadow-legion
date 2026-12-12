export function show(id: string): void {
  if (id !== 'screen-world') document.dispatchEvent(new Event('world-stop'));
  const world = el('screen-world');
  const panel = id !== 'screen-title' && id !== 'screen-world';
  const next = el(id);
  if (!next.classList.contains('active')) next.scrollTop = 0;
  document.querySelectorAll('.screen').forEach(e => e.classList.toggle('active',e === next));
  world.classList.toggle('behind',panel);
  world.inert = panel;
  el('map-return').hidden = !panel;
  if (panel) document.dispatchEvent(new Event('panel-open'));
}

export function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error('Нет элемента #' + id);
  return node as T;
}
