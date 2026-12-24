export const DEFAULT_SITE_URL = "https://www.drixstudio.drixelsa.co.za";

export function getSiteUrl(): string {
  const raw = (process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE_URL).trim();
  return raw.replace(/\/+$/, "") || DEFAULT_SITE_URL;
}
