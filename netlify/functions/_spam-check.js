/**
 * BurnsBuilt — Contact form spam check (shared, pure)
 * ==================================================================
 * Invisible checks, no third-party captcha. Returns null when the
 * submission looks human, or a short reason string when it looks like
 * spam. The caller decides what to do (contact-submit drops it quietly).
 *
 * Signals:
 *   1. JS token  — js/main.js stamps a hidden `ts` (page-load ms) and,
 *                  on submit, `form-token` = formToken(ts). Bots that POST
 *                  straight to the function without running JS fail here.
 *   2. Timing    — under 4 seconds from page load to submit is a bot.
 *                  Older than 24 hours is a replayed/stale page.
 *   3. Service   — must be one of the <select> values.
 *   4. Content   — links in the name, 2+ links in the message,
 *                  Cyrillic/CJK text, and a short list of spam phrases.
 *                  "SEO" on its own is NOT blocked: real clients ask for it.
 *
 * Keep formToken() in sync with the copy in js/main.js.
 * ==================================================================
 */

export const MIN_FILL_MS = 4000;
export const MAX_AGE_MS = 24 * 60 * 60 * 1000;
export const SERVICES = ["website", "automation", "both", "not-sure"];

export function formToken(ts) {
  return ((Number(ts) * 31) % 1000003).toString(36);
}

const URL_RE = /(https?:\/\/|www\.)\S+/gi;
const FOREIGN_SCRIPT_RE = /[Ѐ-ӿ぀-ヿ一-鿿가-힯]/;
const SPAM_PHRASES = [
  "backlink",
  "link building",
  "guest post",
  "first page of google",
  "page 1 of google",
  "casino",
  "crypto",
  "bitcoin",
  "viagra",
  "cialis",
  "loan offer",
  "business loan",
  "unsubscribe",
  "domain authority",
];

export function spamReason(fields = {}, nowMs = Date.now()) {
  const ts = Number(fields.ts);
  if (!fields.ts || !Number.isFinite(ts)) return "missing ts";
  if (fields["form-token"] !== formToken(ts)) return "bad token";

  const elapsed = nowMs - ts;
  if (elapsed < MIN_FILL_MS) return `too fast (${elapsed}ms)`;
  if (elapsed > MAX_AGE_MS) return "stale page";

  if (!SERVICES.includes((fields.service || "").trim())) return "bad service";

  const name = String(fields.name || "");
  const message = String(fields.message || "");

  if (/(https?:\/\/|www\.)/i.test(name)) return "link in name";
  if ((message.match(URL_RE) || []).length > 1) return "multiple links";
  if (FOREIGN_SCRIPT_RE.test(name + message)) return "foreign script";

  const lower = message.toLowerCase();
  const hit = SPAM_PHRASES.find((p) => lower.includes(p));
  if (hit) return `phrase: ${hit}`;

  return null;
}
