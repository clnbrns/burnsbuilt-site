// Run: node netlify/functions/_spam-check.test.js
import assert from "node:assert/strict";
import { spamReason, formToken } from "./_spam-check.js";

const now = 1_800_000_000_000;
const ts = now - 30_000; // loaded 30s ago
const good = {
  ts: String(ts),
  "form-token": formToken(ts),
  name: "Dana Ortiz",
  email: "dana@example.com",
  service: "website",
  message: "We run a pest control shop in Aledo. Our site is slow and needs SEO help. Old site: https://example.com",
};

const cases = [
  ["real lead passes (mentions SEO, one link)", {}, null],
  ["no JS: missing ts", { ts: undefined, "form-token": undefined }, "missing ts"],
  ["wrong token", { "form-token": "abc" }, "bad token"],
  ["too fast", { ts: String(now - 1500), "form-token": formToken(now - 1500) }, /^too fast/],
  ["stale page", { ts: String(now - 2 * 86400000), "form-token": formToken(now - 2 * 86400000) }, "stale page"],
  ["bad service", { service: "free-money" }, "bad service"],
  ["link in name", { name: "http://spam.biz" }, "link in name"],
  ["two links", { message: "see https://a.com and www.b.com now" }, "multiple links"],
  ["cyrillic", { message: "Привет, хотите продвижение сайта?" }, "foreign script"],
  ["spam phrase", { message: "We can get you on the first page of Google with backlinks." }, /^phrase:/],
];

let failed = 0;
for (const [label, patch, expected] of cases) {
  const got = spamReason({ ...good, ...patch }, now);
  const ok = expected instanceof RegExp ? expected.test(got || "") : got === expected;
  console.log(`${ok ? "PASS" : "FAIL"}  ${label}  -> ${got}`);
  if (!ok) failed++;
}
assert.equal(failed, 0, `${failed} case(s) failed`);
console.log(`\nAll ${cases.length} cases passed.`);
