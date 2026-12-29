import test from "node:test";
import assert from "node:assert/strict";
import { createCorsHeaders, isAllowedOrigin } from "../cloud.js";

const allowed = new Set(["https://voloda06346.github.io", "http://localhost:8080"]);

test("allows the configured GitHub Pages origin", () => {
  assert.equal(isAllowedOrigin("https://voloda06346.github.io", allowed), true);
  assert.deepEqual(createCorsHeaders("https://voloda06346.github.io", allowed), {
    "access-control-allow-origin": "https://voloda06346.github.io",
    "access-control-allow-methods": "GET, POST, OPTIONS",
    "access-control-allow-headers": "content-type",
    "vary": "Origin"
  });
});

test("rejects unknown origins without reflecting them", () => {
  assert.equal(isAllowedOrigin("https://untrusted.example", allowed), false);
  assert.deepEqual(createCorsHeaders("https://untrusted.example", allowed), {});
});

test("does not add browser CORS headers for requests without an Origin header", () => {
  assert.equal(isAllowedOrigin(undefined, allowed), false);
  assert.deepEqual(createCorsHeaders(undefined, allowed), {});
});

test("supports explicitly configured extra origins", () => {
  const configured = new Set([...allowed, "https://preview.example"]);
  assert.equal(isAllowedOrigin("https://preview.example", configured), true);
});
