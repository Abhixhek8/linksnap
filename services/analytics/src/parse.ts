// Small hand-written parsers. They cover the common browsers, not every one.

export function parseUserAgent(userAgent: string): { browser: string; device: string } {
  // Order matters: Edge and Opera also contain "Chrome", and Chrome contains "Safari"
  let browser = "Other";
  if (/Edg(e|A|iOS)?\//.test(userAgent)) browser = "Edge";
  else if (/OPR\/|Opera/.test(userAgent)) browser = "Opera";
  else if (/Firefox\/|FxiOS\//.test(userAgent)) browser = "Firefox";
  else if (/Chrome\/|CriOS\//.test(userAgent)) browser = "Chrome";
  else if (/Safari\//.test(userAgent)) browser = "Safari";

  let device = "desktop";
  if (!userAgent) device = "unknown";
  else if (/bot|crawler|spider|curl|wget/i.test(userAgent)) device = "bot";
  // Android tablets say "Android" without "Mobile"
  else if (/iPad|Tablet|Android(?!.*Mobile)/i.test(userAgent)) device = "tablet";
  else if (/Mobi|iPhone/i.test(userAgent)) device = "mobile";

  return { browser, device };
}

// Stores only the host name, for example "google.com"
export function parseReferrer(referrer: string): string {
  try {
    return new URL(referrer).hostname || "direct";
  } catch {
    return "direct"; // empty or not a URL
  }
}
