/** Opens a window under a field, or above it when there is more room there. On a phone the stylesheet puts it at the bottom. */
export function openAt(d: HTMLDialogElement, field: HTMLElement) {
  d.showModal();
  if (innerWidth <= 760) return d.removeAttribute('style');
  const r = field.getBoundingClientRect(), h = d.offsetHeight, below = innerHeight - r.bottom >= h + 16 || innerHeight - r.bottom >= r.top;
  d.style.left = `${Math.max(16, Math.min(r.left, document.documentElement.clientWidth - d.offsetWidth - 16))}px`;
  d.style.top = `${Math.max(16, Math.min(below ? r.bottom + 8 : r.top - h - 8, innerHeight - h - 16))}px`;
}
