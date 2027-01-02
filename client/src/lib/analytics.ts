const GA4_MEASUREMENT_ID = import.meta.env.VITE_GA4_MEASUREMENT_ID as string | undefined;
const VISITOR_KEY_STORAGE = "ayanplay-visitor-key";

type Gtag = (...args: unknown[]) => void;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: Gtag;
  }
}

export function getVisitorKey(): string {
  try {
    const existing = window.localStorage.getItem(VISITOR_KEY_STORAGE);
    if (existing && /^[A-Za-z0-9_-]{16,64}$/.test(existing)) return existing;
    const next = crypto.randomUUID().replaceAll("-", "");
    window.localStorage.setItem(VISITOR_KEY_STORAGE, next);
    return next;
  } catch {
    return crypto.randomUUID().replaceAll("-", "");
  }
}

export function initializeGA4() {
  if (!GA4_MEASUREMENT_ID || document.querySelector("script[data-ayan-ga4]") || typeof window === "undefined") return;

  window.dataLayer = window.dataLayer ?? [];
  window.gtag = (...args: unknown[]) => window.dataLayer?.push(args);
  window.gtag("js", new Date());
  window.gtag("config", GA4_MEASUREMENT_ID, { send_page_view: true });

  const script = document.createElement("script");
  script.async = true;
  script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA4_MEASUREMENT_ID)}`;
  script.dataset.ayanGa4 = "true";
  document.head.appendChild(script);
}

export function getGA4MeasurementId() {
  return GA4_MEASUREMENT_ID ?? null;
}
