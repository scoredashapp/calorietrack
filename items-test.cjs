const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--use-file-for-fake-audio-capture=/tmp/ctfour.wav%noloop",
    ],
  });
  try {
    await Promise.all(
      ["typed", "voice"].map(async (mode) => {
        const p = await browser.newPage({
          viewport: { width: 375, height: 812 },
        });
        p.on("pageerror", console.error);
        await p.goto("http://localhost:4174");
        await p.evaluate(async () =>
          openAccount(
            await api("signup", {
              email: crypto.randomUUID() + "@example.org",
              password: "testpassword",
            }),
          ),
        );
        const click = (a) => p.click('[data-a="' + a + '"]');
        if (!process.env.GEMINI_TEST_API_KEY)
          throw Error("Set GEMINI_TEST_API_KEY for this live test");
        await p.evaluate(
          (key) => api("gemini-save", { key }),
          process.env.GEMINI_TEST_API_KEY,
        );
        await click("Add");
        if (mode === "voice") {
          await click("voice");
          await p.waitForSelector(".recording");
          await p.waitForTimeout(6900);
          await click("voice");
        } else {
          await p.fill(
            "textarea",
            "4 apple, 6 kela, 100 gram oats, 1/2 kilo biryani",
          );
          await click("estimate");
        }
        await p.waitForSelector("[data-a=voice]:enabled", { timeout: 85000 });
        console.log(
          mode,
          await p.inputValue("textarea"),
          await p.textContent("output"),
          await p.innerText("#foods"),
        );
        assert.equal(await p.locator("article").count(), 4);
        assert.equal(await p.locator("#manual").isVisible(), false);
        assert.match(
          await p.innerText("#foods"),
          /🍎[\s\S]*🍌[\s\S]*🥣[\s\S]*🍛/,
        );
        await p.locator("summary").first().click();
        await p.locator("[data-key=kcal]").first().fill("400");
        assert(
          await p.evaluate(() =>
            keys.every(
              (k) =>
                +document.querySelector("[name=" + k + "]").value ===
                +total(mealItems, k).toFixed(2),
            ),
          ),
        );
        await p.click(".primary");
        await p.waitForSelector(".summary");
        await p.reload();
        await p.click('[data-a^="edit/"]');
        assert.equal(await p.locator("article").count(), 4);
        assert.equal(await p.locator("#manual").isVisible(), false);
        assert.match(
          await p.innerText("#foods"),
          /🍎[\s\S]*🍌[\s\S]*🥣[\s\S]*🍛/,
        );
        assert.equal(
          await p.locator("[data-key=kcal]").first().inputValue(),
          "400",
        );
        console.log(mode, "PASS");
      }),
    );
  } finally {
    await browser.close();
  }
})();
