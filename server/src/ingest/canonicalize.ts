const TRACKING_PARAMETERS = ["fbclid", "gclid", "ref"];

function isTrackingParameter(key: string): boolean {
  return key.startsWith("utm_") || TRACKING_PARAMETERS.includes(key);
}

// URL lowercases the host when it parses, so there's no step for that here.
export function canonicalizeUrl(url: string): string {
  const parsed = new URL(url);

  for (const key of [...parsed.searchParams.keys()]) {
    if (isTrackingParameter(key)) {
      parsed.searchParams.delete(key);
    }
  }

  if (parsed.pathname.endsWith("/")) {
    parsed.pathname = parsed.pathname.slice(0, -1);
  }

  return parsed.toString();
}
