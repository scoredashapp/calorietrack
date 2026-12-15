const { chromium } = require("playwright");
(async () => {
  const browser = await chromium.launch({ channel: "chrome" }),
    p = await browser.newPage({ viewport: { width: 1100, height: 810 } });
  p.setDefaultTimeout(3500);
  p.on("pageerror", console.error);
  const click = (a) => p.click('[data-a="' + a + '"]'),
    fill = (n, v) => p.fill('[name="' + n + '"]', v),
    submit = () => p.click(".primary"),
    shot = async (n) => {
      await p.waitForTimeout(450);
      await p.locator("main").screenshot({ path: "/tmp/ct" + n + ".png" });
    };
  try {
    await p.goto("http://localhost:4174");
    await shot(1);
    await click("Signup");
    let email = Date.now() + "@example.org";
    await fill("name", "Emma Carter");
    await fill("email", email);
    await fill("password", "testpass");
    await fill("confirm", "testpass");
    await submit();
    await click("Add");
    const assert = require("node:assert");
    for (const width of [320, 375]) {
      await p.setViewportSize({ width, height: 760 });
      const [date, time] = await p.locator(".mealDate input").all();
      const a = await date.boundingBox(),
        b = await time.boundingBox();
      assert(b.x - a.x - a.width >= 14 || b.y - a.y - a.height >= 10);
      assert(b.x + b.width <= width);
    }
    assert.equal(await p.evaluate(() => foodIcon("Chicken biryani")), "🍛");
    assert.equal(await p.evaluate(() => foodIcon("Orange juice")), "🍊🧃");
    await p.click("#manual summary");
    await fill("food", "Dal roti");
    for (let k of ["kcal", "protein", "fat", "carbs"])
      await fill(k, k === "kcal" ? "430" : "10");
    await submit();
    await p.waitForSelector(".summary");
    await p.waitForTimeout(300);
    await p.reload();
    await shot(2);
    await p.setViewportSize({ width: 375, height: 812 });
    await click("Goals");
    await fill("kcal", "3000");
    await submit();
    await p.waitForSelector(".summary");
    await click("Progress");
    await click("period/Year");
    await shot(3);
    await click("Weight");
    await fill("kg", "71");
    await submit();
    await p.waitForSelector('[data-a^="remove/"]');
    await click("Settings");
    await p.click("[name=dark]");
    await p.waitForSelector("main.dark");
    await shot(4);
    await click("Profile");
    await click("Edit");
    await p.setInputFiles("[name=photo]", "public/bowl.png");
    await p.waitForSelector("#preview img");
    await fill("name", "Emma Test");
    await submit();
    await p.waitForSelector("button.avatar img");
    await p.setViewportSize({ width: 320, height: 690 });
    await click("Home");
    await shot(5);
    await click("Settings");
    await click("Security");
    await fill("current", "testpass");
    await fill("password", "newtestpass");
    await fill("confirm", "newtestpass");
    await submit();
    await click("logout");
    await fill("email", email);
    await fill("password", "newtestpass");
    await submit();
    await p.waitForSelector(".summary");
    require("node:assert").match(await p.innerText(".summary"), /2,570/);
    console.log("Passed");
  } finally {
    await browser.close();
  }
})();
