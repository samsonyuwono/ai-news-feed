import { describe, expect, it } from "vitest";
import { canonicalizeUrl } from "../../src/ingest/canonicalize.ts";

describe("canonicalizeUrl", () => {
  it("lowercases the host", () => {
    expect(canonicalizeUrl("https://Example.COM/post")).toBe(
      "https://example.com/post",
    );
  });

  it("keeps the case of the path", () => {
    expect(canonicalizeUrl("https://example.com/Some/Path")).toBe(
      "https://example.com/Some/Path",
    );
  });

  it("removes every utm_ parameter", () => {
    expect(
      canonicalizeUrl(
        "https://example.com/post?utm_source=hn&utm_medium=social&utm_campaign=launch",
      ),
    ).toBe("https://example.com/post");
  });

  it("removes other tracking parameters", () => {
    expect(
      canonicalizeUrl("https://example.com/post?fbclid=abc&gclid=def&ref=hn"),
    ).toBe("https://example.com/post");
  });

  it("keeps parameters that are not tracking", () => {
    expect(
      canonicalizeUrl("https://example.com/watch?v=123&utm_source=hn&page=2"),
    ).toBe("https://example.com/watch?v=123&page=2");
  });

  it("removes the trailing slash", () => {
    expect(canonicalizeUrl("https://example.com/post/")).toBe(
      "https://example.com/post",
    );
  });

  it("keeps the root path", () => {
    expect(canonicalizeUrl("https://example.com/")).toBe(
      "https://example.com/",
    );
  });

  it("gives the same result for variants of the same page", () => {
    const variants = [
      "https://example.com/post",
      "https://Example.com/post/",
      "https://example.com/post?utm_source=hn",
      "https://EXAMPLE.com/post/?utm_medium=email&fbclid=abc",
    ];
    const canonical = variants.map(canonicalizeUrl);
    expect(new Set(canonical).size).toBe(1);
  });

  it("throws on a string that is not a URL", () => {
    expect(() => canonicalizeUrl("not a url")).toThrow();
  });
});
