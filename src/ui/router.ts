export function show(id: string): void {
  document.querySelectorAll('.screen').forEach((e) => e.classList.remove('active'));
  document.getElementById(id)?.classList.add('active');
}

export function el<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id);
  if (!node) throw new Error('Нет элемента #' + id);
  return node as T;
}
