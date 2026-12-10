import assert from "node:assert/strict";
import { test } from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import {
  ConsentifyRevokeButton,
  ConsentifyScript,
  consentifyScriptTag,
  normalizeToken,
  resolveConsentifyToken,
} from "../dist/react.js";

test("normalizeToken picks the token out of a pasted script tag or URL", () => {
  assert.equal(normalizeToken("  abc123  "), "abc123");
  assert.equal(
    normalizeToken('<script async src="https://www.consentify.app/api/gateway?token=abc123"></script>'),
    "abc123",
  );
  assert.equal(normalizeToken("https://www.consentify.app/api/gateway?token=abc123&x=1"), "abc123");
  assert.equal(normalizeToken(null), "");
});

test("consentifyScriptTag is the tag the dashboard hands out, and cannot be broken out of", () => {
  assert.equal(
    consentifyScriptTag("abc123"),
    '<script async src="https://www.consentify.app/api/gateway?token=abc123"></script>',
  );
  assert.ok(!consentifyScriptTag('a"><img src=x>').includes('"><img'));
});

test("resolveConsentifyToken prefers the hostname's own token", () => {
  const settings = {
    publicToken: "shared",
    domains: [
      { hostname: "example.no", token: "norway" },
      { hostname: "https://www.Example.se/", token: "sweden" },
      { hostname: "empty.com", token: "" },
    ],
  };
  assert.equal(resolveConsentifyToken(settings), "shared");
  assert.equal(resolveConsentifyToken(settings, "www.example.no"), "norway");
  assert.equal(resolveConsentifyToken(settings, "example.se:3000"), "sweden");
  assert.equal(resolveConsentifyToken(settings, "empty.com"), "shared");
  assert.equal(resolveConsentifyToken(settings, "other.com"), "shared");
  assert.equal(resolveConsentifyToken({ publicToken: " " }), null);
  assert.equal(resolveConsentifyToken(null), null);
});

test("ConsentifyScript renders the tag, and nothing without a token or when switched off", () => {
  const html = renderToStaticMarkup(createElement(ConsentifyScript, { token: "abc123" }));
  assert.match(html, /src="https:\/\/www\.consentify\.app\/api\/gateway\?token=abc123"/);
  assert.match(html, /async/);
  assert.equal(renderToStaticMarkup(createElement(ConsentifyScript, { token: "" })), "");
  assert.equal(
    renderToStaticMarkup(createElement(ConsentifyScript, { token: "abc123", enabled: false })),
    "",
  );
});

test("ConsentifyRevokeButton keeps the id Consentify looks for", () => {
  const html = renderToStaticMarkup(
    createElement(ConsentifyRevokeButton, { className: "link", id: "other" }, "Cookies"),
  );
  assert.match(html, /id="revoke-consent-btn"/);
  assert.doesNotMatch(html, /id="other"/);
  assert.match(html, /type="button"/);
  assert.match(html, />Cookies</);
});
