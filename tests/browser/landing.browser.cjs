const assert = require("node:assert/strict");
const { before, after, test } = require("node:test");
const { resolve } = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");

const pageUrl = pathToFileURL(resolve(__dirname, "../../index.html")).href;

let browser;
before(async () => {
  browser = await chromium.launch();
});
after(async () => {
  await browser?.close();
});

async function withPage(options, run) {
  const page = await browser.newPage(options);
  page.setDefaultTimeout(5_000);
  page.setDefaultNavigationTimeout(10_000);
  let timeout;
  try {
    await Promise.race([
      (async () => {
        // The page must work with its system font fallback, even offline.
        await page.route("https://fonts.googleapis.com/**", (route) => route.abort());
        await page.goto(pageUrl);
        await run(page);
      })(),
      new Promise((_, reject) => {
        timeout = setTimeout(
          () => reject(new Error("Browser page check exceeded 15 seconds")),
          15_000,
        );
      }),
    ]);
  } finally {
    clearTimeout(timeout);
    await page.close();
  }
}

test("semantic landmarks, headings, image alternatives and unavailable downloads", async () => {
  await withPage({}, async (page) => {
    assert.equal(await page.getByRole("banner").count(), 1);
    assert.equal(await page.getByRole("main").count(), 1);
    assert.equal(await page.getByRole("contentinfo").count(), 1);
    assert.equal(await page.getByRole("heading", { level: 1 }).innerText(), "Group Chat\nfor Everyone");
    assert.equal(await page.getByRole("heading", { level: 2 }).count(), 2);
    assert.equal(await page.getByRole("img", { name: "Meet" }).count(), 1);
    assert.equal(await page.locator('img:not([alt])').count(), 0);

    const buttons = page.getByRole("button", { name: "Download v1.3" });
    assert.equal(await buttons.count(), 2);
    for (const button of await buttons.all()) {
      assert.equal(await button.isDisabled(), true);
      const noteId = await button.getAttribute("aria-describedby");
      assert.equal(await page.locator(`#${noteId}`).innerText(), "Not available in this demo");
      assert.equal(await page.locator(`#${noteId}`).isVisible(), true);
    }
  });
});

test("keyboard users can skip, navigate to features and reach the author link", async () => {
  await withPage({}, async (page) => {
    await page.keyboard.press("Tab");
    assert.equal(await page.locator(":focus").innerText(), "Skip to main content");
    const focusOutline = await page.locator(":focus").evaluate((element) =>
      getComputedStyle(element).outlineStyle);
    assert.notEqual(focusOutline, "none");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator(":focus").getAttribute("id"), "main-content");

    await page.keyboard.press("Tab");
    assert.equal(await page.locator(":focus").innerText(), "What is it?");
    await page.keyboard.press("Enter");
    assert.equal(await page.locator(":focus").getAttribute("id"), "features-title");
    assert.ok(page.url().endsWith("#features-title"));

    await page.keyboard.press("Tab");
    const author = page.getByRole("link", { name: /Yehuda Hason/ });
    assert.equal(await author.evaluate((element) => element === document.activeElement), true);
  });
});

test("layout reflows with loaded artwork at mobile, tablet and desktop widths", async () => {
  for (const width of [320, 375, 768, 1024, 1279, 1280, 1440, 1920]) {
    await withPage({ viewport: { width, height: 900 } }, async (page) => {
      const result = await page.evaluate(() => ({
        viewport: document.documentElement.clientWidth,
        content: document.documentElement.scrollWidth,
        images: [...document.images].every((img) => img.complete && img.naturalWidth > 0),
        columns: getComputedStyle(document.querySelector(".gallery")).gridTemplateColumns.split(" ").length,
        centerHero: getComputedStyle(document.querySelector(".hero-image--center")).display,
        sideHero: getComputedStyle(document.querySelector(".hero-image--left")).display,
        clipped: [...document.querySelectorAll("h1, h2, p, .cta")].filter((el) =>
          el.scrollWidth > el.clientWidth + 1
        ).map((el) => el.textContent.trim()),
      }));
      assert.ok(result.content <= result.viewport, `Horizontal overflow at ${width}px`);
      assert.equal(result.images, true, `Missing image at ${width}px`);
      assert.equal(result.columns, width >= 768 ? 4 : 2);
      assert.equal(result.centerHero === "none", width >= 1280);
      assert.equal(result.sideHero === "none", width < 1280);
      assert.deepEqual(result.clipped, [], `Clipped text at ${width}px`);
      for (const link of await page.locator("a:not(.skip-link)").all()) {
        const box = await link.boundingBox();
        assert.ok(box.width >= 24 && box.height >= 24, `Small link target at ${width}px`);
      }
    });
  }
});

test("content and native navigation work with JavaScript disabled", async () => {
  await withPage({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } }, async (page) => {
    // Inspect the rendered DOM through Chromium rather than injecting/evaluating
    // JavaScript into a page where script execution is explicitly disabled.
    const session = await page.context().newCDPSession(page);
    try {
      const { root } = await session.send("DOM.getDocument");
      for (const selector of ["h1", 'a[href="#features-title"]', ".attribution a"]) {
        const { nodeId } = await session.send("DOM.querySelector", {
          nodeId: root.nodeId,
          selector,
        });
        assert.ok(nodeId, `Missing content: ${selector}`);
        const { model } = await session.send("DOM.getBoxModel", { nodeId });
        assert.ok(model.width > 0 && model.height > 0, `Hidden content: ${selector}`);
      }

      const { cssContentSize, cssLayoutViewport } = await session.send("Page.getLayoutMetrics");
      assert.ok(cssContentSize.width <= cssLayoutViewport.clientWidth);

      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await page.waitForURL(/#main-content$/, { timeout: 5_000 });
      await page.keyboard.press("Tab");
      await page.keyboard.press("Enter");
      await page.waitForURL(/#features-title$/, { timeout: 5_000 });
    } finally {
      await session.detach();
    }
  });
});

test("content reflows when text is enlarged to 200%", async () => {
  await withPage({ viewport: { width: 320, height: 800 } }, async (page) => {
    await page.addStyleTag({ content: "html { font-size: 200%; }" });
    assert.equal(await page.locator("html").evaluate((element) => getComputedStyle(element).fontSize), "32px");
    assert.equal(await page.getByRole("heading", { level: 1 }).isVisible(), true);
    assert.equal(await page.getByRole("link", { name: "What is it?" }).isVisible(), true);
    assert.equal(await page.getByRole("link", { name: /Yehuda Hason/ }).isVisible(), true);
    const result = await page.evaluate(() => ({
      viewport: document.documentElement.clientWidth,
      content: document.documentElement.scrollWidth,
      clipped: [...document.querySelectorAll("h1, h2, p, .cta")].filter((element) =>
        element.scrollWidth > element.clientWidth + 1
      ).map((element) => element.textContent.trim()),
    }));
    assert.ok(result.content <= result.viewport, "Horizontal overflow at 200% text size");
    assert.deepEqual(result.clipped, [], "Clipped text at 200% text size");
  });
});

test("forced colors preserve controls and focus", async () => {
  await withPage({ forcedColors: "active" }, async (page) => {
    const link = page.getByRole("link", { name: "What is it?" });
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    assert.equal(await link.evaluate((element) => element === document.activeElement), true);
    const style = await link.evaluate((element) => {
      const style = getComputedStyle(element);
      return { outline: style.outlineStyle, border: style.borderTopStyle };
    });
    assert.notEqual(style.outline, "none");
    assert.notEqual(style.border, "none");
  });
});

test("no automated WCAG A/AA violations on desktop and mobile", async () => {
  for (const width of [375, 1440]) {
    await withPage({ viewport: { width, height: 900 } }, async (page) => {
      await page.addScriptTag({ path: require.resolve("axe-core/axe.min.js") });
      const results = await page.evaluate(() =>
        axe.run({ runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"] } })
      );
      assert.deepEqual(
        results.violations.map(({ id, nodes }) => ({ id, targets: nodes.map(({ target }) => target) })),
        [],
        `Accessibility violations at ${width}px`
      );
    });
  }
});
