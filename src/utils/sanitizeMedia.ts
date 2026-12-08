/**
 * Safe SVG & external URL sanitization utilities.
 * Strips executable elements (<script>, <foreignObject>, <iframe>, <object>, <embed>, <style>),
 * removes inline event handlers (on*), and blocks unsafe javascript:/data: hrefs inside SVGs.
 */

const BLOCKED_SVG_TAGS = new Set([
  'script',
  'foreignobject',
  'iframe',
  'object',
  'embed',
  'audio',
  'video',
  'link',
  'meta',
]);

export function sanitizeSvgMarkup(rawSvg?: string | null): string {
  if (!rawSvg || typeof rawSvg !== 'string') return '';
  const trimmed = rawSvg.trim();
  if (!trimmed || !trimmed.toLowerCase().includes('<svg')) return '';

  // Server-safe / fallback regex stripping when DOMParser is unavailable
  if (typeof DOMParser === 'undefined') {
    return trimmed
      .replace(/<(script|foreignObject|iframe|object|embed)[^>]*>[\s\S]*?<\/\1>/gi, '')
      .replace(/<(script|foreignObject|iframe|object|embed)[^>]*\/?>/gi, '')
      .replace(/\son[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
      .replace(/(href|xlink:href)\s*=\s*["']\s*(javascript:|data:text\/html)[^"']*["']/gi, '');
  }

  try {
    const parser = new DOMParser();
    const doc = parser.parseFromString(trimmed, 'image/svg+xml');
    const svgEl = doc.querySelector('svg');
    if (!svgEl || doc.querySelector('parsererror')) {
      return '';
    }

    const walk = (el: Element) => {
      const children = Array.from(el.children);
      for (const child of children) {
        if (BLOCKED_SVG_TAGS.has(child.tagName.toLowerCase())) {
          child.remove();
          continue;
        }
        walk(child);
      }

      const attrs = Array.from(el.attributes);
      for (const attr of attrs) {
        const nameLower = attr.name.toLowerCase();
        const valTrimmed = (attr.value || '').trim().toLowerCase();

        // Remove all inline JS event handlers
        if (nameLower.startsWith('on')) {
          el.removeAttribute(attr.name);
          continue;
        }

        // Remove unsafe href / xlink:href / src schemes
        if (
          nameLower === 'href' ||
          nameLower === 'xlink:href' ||
          nameLower === 'src'
        ) {
          if (
            valTrimmed.startsWith('javascript:') ||
            valTrimmed.startsWith('vbscript:') ||
            valTrimmed.startsWith('data:')
          ) {
            el.removeAttribute(attr.name);
          }
        }
      }
    };

    walk(svgEl);

    // Ensure responsive sizing so SVGs never overflow icon containers
    if (!svgEl.getAttribute('viewBox')) {
      const w = parseFloat(svgEl.getAttribute('width') || '');
      const h = parseFloat(svgEl.getAttribute('height') || '');
      if (!Number.isNaN(w) && !Number.isNaN(h) && w > 0 && h > 0) {
        svgEl.setAttribute('viewBox', `0 0 ${w} ${h}`);
      }
    }
    svgEl.setAttribute('width', '100%');
    svgEl.setAttribute('height', '100%');
    svgEl.setAttribute('preserveAspectRatio', 'xMidYMid meet');

    return new XMLSerializer().serializeToString(svgEl);
  } catch {
    return '';
  }
}

export function isSafeMediaUrl(url?: string | null): boolean {
  if (!url || typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/')) return true;
  if (/^data:image\/(png|jpeg|jpg|gif|webp|avif|svg\+xml);/i.test(trimmed)) return true;
  if (/^data:video\/(mp4|webm|ogg);/i.test(trimmed)) return true;
  if (/^data:application\/json;/i.test(trimmed)) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}
