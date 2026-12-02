// Renders cover.html to social-preview.png (1280×640) for GitHub:
// Settings → General → Social preview. Needs Playwright: node docs/social/render.js
const path = require("path");
const { chromium } = require("playwright");

(async () => {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 1280, height: 640 } });
  await page.goto("file://" + path.join(__dirname, "cover.html"));
  await page.evaluate(() => document.fonts.ready);
  await page.screenshot({ path: path.join(__dirname, "social-preview.png") });
  await browser.close();
})();
