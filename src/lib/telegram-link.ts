/**
 * Validation for the admin-editable `settings.site.telegramLink`.
 *
 * This value is CMS content that ends up in an `href`, so it is untrusted
 * input. Parsing with `URL` and allow-listing protocol + host rejects
 * `javascript:`, `data:`, protocol-relative URLs and lookalike domains by
 * construction, rather than by trying to enumerate what to forbid.
 *
 * Deliberately free of React and Next imports so it can be unit-tested
 * directly in Node without a DOM.
 */

const ALLOWED_HOSTS = new Set([
  "t.me",
  "www.t.me",
  "telegram.me",
  "www.telegram.me",
]);

/**
 * Returns a safe absolute Telegram URL, or `null` if the input is anything
 * else. `null` means "render nothing" — never a popup with a dead button.
 *
 * `www.` variants are accepted: they are the same Telegram-owned hosts, and
 * silently killing the popup because an admin pasted a www URL is a worse
 * failure than the marginal strictness gained by rejecting them.
 *
 * `tg://` is intentionally NOT accepted. It dead-ends when the app is not
 * installed, whereas https://t.me/… opens the app when present and falls back
 * to the web client when not.
 */
export function resolveTelegramUrl(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let url: URL;
  try {
    url = new URL(trimmed);
  } catch {
    return null; // relative, protocol-relative, or unparseable
  }

  if (url.protocol !== "https:") return null;
  if (!ALLOWED_HOSTS.has(url.hostname.toLowerCase())) return null;
  // A bare https://t.me/ has nothing to open.
  if (url.pathname.replace(/\/+$/, "") === "") return null;

  return url.toString();
}

export default resolveTelegramUrl;
