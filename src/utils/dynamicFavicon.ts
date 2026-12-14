/**
 * Dynamic Favicon and SEO Head Synchronizer
 * Updates the browser tab favicon and document title dynamically
 * based on CMS settings (Profile Favicon, SEO Logo, Website Logo),
 * and caches the active favicon URL in localStorage so page refreshes
 * render the custom tab icon synchronously at 0ms with zero default flash.
 */

export const CACHED_FAVICON_STORAGE_KEY = 'portfolio_cached_favicon_v1';

function detectFaviconMimeType(iconUrl: string): string {
  const lower = iconUrl.toLowerCase();
  if (lower.startsWith('data:image/svg') || /\.svg(\?|$)/.test(lower)) return 'image/svg+xml';
  if (lower.startsWith('data:image/png') || /\.png(\?|$)/.test(lower)) return 'image/png';
  if (lower.startsWith('data:image/webp') || /\.webp(\?|$)/.test(lower)) return 'image/webp';
  if (lower.startsWith('data:image/jpeg') || /\.jpe?g(\?|$)/.test(lower)) return 'image/jpeg';
  if (/\.ico(\?|$)/.test(lower)) return 'image/x-icon';
  return '';
}

export function updateFavicon(iconUrl?: string) {
  const cleanUrl = (iconUrl || '').trim();
  if (!cleanUrl) return;

  try {
    if (cleanUrl === '/favicon.svg') {
      localStorage.removeItem(CACHED_FAVICON_STORAGE_KEY);
    } else {
      localStorage.setItem(CACHED_FAVICON_STORAGE_KEY, cleanUrl);
    }
  } catch {
    // ignore private browsing storage quota errors
  }

  const head = document.head || document.getElementsByTagName('head')[0];
  if (!head) return;

  const mimeType = detectFaviconMimeType(cleanUrl);

  // Update or create primary icon link
  let link =
    document.getElementById('app-favicon') as HTMLLinkElement | null ||
    document.querySelector<HTMLLinkElement>("link[rel='icon']") ||
    document.querySelector<HTMLLinkElement>("link[rel~='icon']");
  if (!link) {
    link = document.createElement('link');
    link.id = 'app-favicon';
    link.rel = 'icon';
    head.appendChild(link);
  }
  if (mimeType) {
    link.type = mimeType;
  } else {
    link.removeAttribute('type');
  }
  if (link.getAttribute('href') !== cleanUrl) {
    link.href = cleanUrl;
  }

  // Update shortcut icon
  let shortcut =
    document.getElementById('app-favicon-shortcut') as HTMLLinkElement | null ||
    document.querySelector<HTMLLinkElement>("link[rel='shortcut icon']");
  if (!shortcut) {
    shortcut = document.createElement('link');
    shortcut.id = 'app-favicon-shortcut';
    shortcut.rel = 'shortcut icon';
    head.appendChild(shortcut);
  }
  if (mimeType) {
    shortcut.type = mimeType;
  } else {
    shortcut.removeAttribute('type');
  }
  if (shortcut.getAttribute('href') !== cleanUrl) {
    shortcut.href = cleanUrl;
  }

  // Update apple-touch-icon
  let appleIcon =
    document.getElementById('app-apple-touch-icon') as HTMLLinkElement | null ||
    document.querySelector<HTMLLinkElement>("link[rel='apple-touch-icon']");
  if (!appleIcon) {
    appleIcon = document.createElement('link');
    appleIcon.id = 'app-apple-touch-icon';
    appleIcon.rel = 'apple-touch-icon';
    head.appendChild(appleIcon);
  }
  if (appleIcon.getAttribute('href') !== cleanUrl) {
    appleIcon.href = cleanUrl;
  }
}

export function updateMetaTags(seoData?: {
  metaTitle?: string;
  metaDescription?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  faviconUrl?: string;
}) {
  if (!seoData) return;

  if (seoData.metaTitle) {
    document.title = seoData.metaTitle;
  }

  if (seoData.metaDescription) {
    let descMeta = document.querySelector<HTMLMetaElement>("meta[name='description']");
    if (!descMeta) {
      descMeta = document.createElement('meta');
      descMeta.name = 'description';
      document.head.appendChild(descMeta);
    }
    descMeta.content = seoData.metaDescription;
  }

  if (seoData.ogTitle) {
    let ogTitleMeta = document.querySelector<HTMLMetaElement>("meta[property='og:title']");
    if (ogTitleMeta) ogTitleMeta.content = seoData.ogTitle;
  }

  if (seoData.ogDescription) {
    let ogDescMeta = document.querySelector<HTMLMetaElement>("meta[property='og:description']");
    if (ogDescMeta) ogDescMeta.content = seoData.ogDescription;
  }

  if (seoData.ogImage) {
    let ogImgMeta = document.querySelector<HTMLMetaElement>("meta[property='og:image']");
    if (ogImgMeta) ogImgMeta.content = seoData.ogImage;
  }

  if (seoData.faviconUrl) {
    updateFavicon(seoData.faviconUrl);
  }
}
