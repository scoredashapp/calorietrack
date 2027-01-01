const { chromium } = require("playwright"),
  assert = require("node:assert");
(async () => {
  const browser = await chromium.launch({
    channel: "chrome",
    args: [
      "--use-fake-device-for-media-stream",
      "--use-fake-ui-for-media-stream",
      "--use-file-for-fake-audio-capture=/tmp/ctvoice.wav",
    ],
  });
  try {
    const p = await browser.newPage({ viewport: { width: 375, height: 812 } });
    p.on("pageerror", console.error);
    let requests = 0;
    p.on("request", (r) => {
      if (r.url().endsWith("/transcribe")) requests++;
    });
    await p.goto("http://localhost:4174");
    await p.evaluate(async () =>
      openAccount(
        await api("signup", {
          email: "mic@example.org",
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
    await p.fill("textarea", "Breakfast:");
    await click("voice");
    await p.waitForSelector(".recording");
    await click("cancelVoice");
    assert.equal(requests, 0);
    await click("voice");
    await p.waitForSelector(".recording");
    await p.waitForTimeout(3700);
    await click("voice");
    await p.waitForSelector("[data-a=voice]:enabled", { timeout: 45000 });
    let text = await p.inputValue("textarea");
    console.log(text, await p.textContent("output"));
    assert.match(text, /^Breakfast: .*banana/i);
    assert.equal(requests, 1);
  } finally {
    await browser.close();
  }
})();
