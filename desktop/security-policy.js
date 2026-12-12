const TRUSTED_PERMISSIONS = new Set([
  "media",
  "mediaKeySystem",
  "display-capture",
  "audioCapture",
  "fullscreen",
  "clipboard-read",
  "clipboard-sanitized-write"
]);

function parsedUrl(value) {
  try {
    const url = new URL(value);
    if (url.protocol !== "http:" && url.protocol !== "https:") return null;
    if (url.username || url.password) return null;
    return url;
  } catch {
    return null;
  }
}

function isTrustedAppUrl(candidate, targetUrl) {
  const candidateUrl = parsedUrl(candidate);
  const trustedUrl = parsedUrl(targetUrl);
  return !!candidateUrl && !!trustedUrl && candidateUrl.origin === trustedUrl.origin;
}

function isAllowedAuthUrl(candidate, supabaseUrl) {
  const url = parsedUrl(candidate);
  if (!url || url.protocol !== "https:") return false;
  const supabase = parsedUrl(supabaseUrl || "");
  const exactSupabaseHost = !!supabase && url.hostname === supabase.hostname;
  return exactSupabaseHost ||
    url.hostname === "accounts.google.com" ||
    url.hostname === "login.microsoftonline.com";
}

function isAllowedAppNavigation(candidate, targetUrl, supabaseUrl) {
  return isTrustedAppUrl(candidate, targetUrl) || isAllowedAuthUrl(candidate, supabaseUrl);
}

function isSafeExternalUrl(candidate) {
  return !!parsedUrl(candidate);
}

function isTrustedIpcFrame(frameUrl, isMainFrame, targetUrl) {
  return isMainFrame === true && isTrustedAppUrl(frameUrl, targetUrl);
}

function isAllowedMediaPermission(permission, requestingUrl, targetUrl) {
  return TRUSTED_PERMISSIONS.has(permission) && isTrustedAppUrl(requestingUrl, targetUrl);
}

module.exports = {
  isTrustedAppUrl,
  isAllowedAuthUrl,
  isAllowedAppNavigation,
  isAllowedMediaPermission,
  isSafeExternalUrl,
  isTrustedIpcFrame
};
