export const bodyRefs = new Map<string, HTMLElement>();

export function snapshotHtml(el: HTMLElement): string {
  const clone = el.cloneNode(true) as HTMLElement;
  const live = el.querySelectorAll('canvas');
  const copies = clone.querySelectorAll('canvas');
  live.forEach((c, i) => {
    const copy = copies[i];
    if (!copy) return;
    try {
      const img = document.createElement('img');
      img.src = c.toDataURL('image/png');
      img.setAttribute('style', copy.getAttribute('style') ?? '');
      copy.replaceWith(img);
    } catch {}
  });
  return clone.outerHTML;
}
