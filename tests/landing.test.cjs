const assert = require("node:assert/strict");
const { readFileSync, existsSync } = require("node:fs");
const { resolve, dirname } = require("node:path");
const { test } = require("node:test");

const htmlPath = resolve(__dirname, "../index.html");
const cssPath = resolve(__dirname, "../assets/css/style.css");
const html = readFileSync(htmlPath, "utf8");
const css = readFileSync(cssPath, "utf8");

function luminance(color) {
  const normalized = color.length === 3
    ? [...color].map((digit) => digit.repeat(2)).join("")
    : color;
  const channels = normalized.match(/../g).map((pair) => {
    const channel = parseInt(pair, 16) / 255;
    return channel <= 0.04045
      ? channel / 12.92
      : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return channels[0] * 0.2126 + channels[1] * 0.7152 + channels[2] * 0.0722;
}

function contrast(first, second) {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function token(name) {
  const match = css.match(new RegExp(`--${name}: #([\\da-f]+);`, "i"));
  assert.ok(match, `Missing color token: ${name}`);
  return match[1];
}

test("all local image, stylesheet and footer background paths exist", () => {
  const htmlPaths = [...html.matchAll(/(?:src|href)="(\.\/[^"]+)"/g)];
  const cssPaths = [...css.matchAll(/url\("(\.\.\/[^"]+)"\)/g)];
  assert.ok(htmlPaths.length > 0);
  assert.equal(cssPaths.length, 3);

  for (const [, path] of htmlPaths) {
    assert.ok(existsSync(resolve(dirname(htmlPath), path)), path);
  }
  for (const [, path] of cssPaths) {
    assert.ok(existsSync(resolve(dirname(cssPath), path)), path);
  }
});

test("text, version labels and link states meet WCAG AA contrast", () => {
  const white = token("white");
  const pairs = [
    ["slate-900", "white"],
    ["slate-600", "white"],
    ["cyan-600", "white"],
    ["white", "cyan-600"],
    ["cyan-300", "cyan-600"],
    ["white", "purple-600"],
    ["white", "purple-700"],
    ["purple-300", "purple-600"],
  ];
  for (const [foreground, background] of pairs) {
    const ratio = contrast(token(foreground), token(background));
    assert.ok(ratio >= 4.5, `${foreground} on ${background}: ${ratio.toFixed(2)}:1`);
  }
  assert.ok(contrast(white, token("slate-900")) >= 4.5);
});

test("footer text stays readable even over the brightest image pixels", () => {
  const overlay = css.match(/--footer-overlay:\s*rgb\((\d+) (\d+) (\d+) \/ (\d+)%\)/);
  assert.ok(overlay);
  const opacity = Number(overlay[4]) / 100;
  const lightestBackground = overlay.slice(1, 4).map((channel) =>
    Math.ceil(Number(channel) * opacity + 255 * (1 - opacity))
      .toString(16).padStart(2, "0")
  ).join("");
  const attribution = css.match(/\.attribution\s*\{[^}]*color:\s*#([\da-f]+)/i);
  assert.ok(attribution);
  assert.ok(contrast(token("white"), lightestBackground) >= 4.5);
  assert.ok(contrast(attribution[1], lightestBackground) >= 4.5);
});
