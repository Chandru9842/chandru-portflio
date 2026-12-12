import {StrictMode} from 'react';
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import ErrorBoundary from './components/ErrorBoundary.tsx';
import './index.css';

// Global fetch interceptor to dynamically proxy internal /api requests in production
const originalFetch = window.fetch.bind(window);
const customFetch: typeof window.fetch = function (input: RequestInfo | URL, init?: RequestInit) {
  const rawUrl =
    typeof input === 'string'
      ? input
      : input instanceof URL
        ? input.toString()
        : input.url;

  const apiUrl = ((import.meta as any).env?.VITE_API_URL || '').trim().replace(/\/$/, '');
  const isRelativeApi = rawUrl.startsWith('/api');
  const isSameOriginApi =
    typeof window !== 'undefined' && rawUrl.startsWith(`${window.location.origin}/api`);
  const isConfiguredApi = Boolean(apiUrl && rawUrl.startsWith(`${apiUrl}/api`));
  const isInternalApi = isRelativeApi || isSameOriginApi || isConfiguredApi;

  // Never mutate third-party requests (Firebase Auth, Firestore, Google APIs, etc.).
  // Forcing credentials: 'include' on cross-origin Google APIs triggers CORS blocks (auth/network-request-failed).
  if (!isInternalApi) {
    return originalFetch(input as any, init);
  }

  let url = rawUrl;
  if (apiUrl && isRelativeApi) {
    url = `${apiUrl}${rawUrl}`;
  }

  // Ensure credentials is set to 'include' for internal backend API requests (e.g. inside iframes)
  const newInit: RequestInit = { ...init, credentials: init?.credentials ?? 'include' };

  if (typeof input === 'string') {
    return originalFetch(url, newInit);
  }
  if (input instanceof URL) {
    return originalFetch(new URL(url), newInit);
  }
  const newRequest = new Request(url, input);
  return originalFetch(newRequest, newInit);
};

try {
  Object.defineProperty(window, 'fetch', {
    value: customFetch,
    configurable: true,
    writable: true,
    enumerable: true
  });
} catch (err) {
  console.warn('Could not override window.fetch via Object.defineProperty. Falling back to direct assignment.', err);
  try {
    (window as any).fetch = customFetch;
  } catch (err2) {
    console.error('Failed to intercept fetch requests.', err2);
  }
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </StrictMode>,
);


