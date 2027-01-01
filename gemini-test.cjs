const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const { spawn } = require("node:child_process");
const dir = fs.mkdtempSync(path.join(os.tmpdir(), "ct-gemini-"));
const preload = path.join(dir, "mock.cjs");
fs.writeFileSync(
  preload,
  `global.fetch = async (url, options) => {
  if (!url.startsWith('https://generativelanguage.googleapis.com/')) throw Error('Unexpected provider');
  const key = options.headers['x-goog-api-key'];
  if (key === 'invalid') return new Response('{}', {status: 403});
  if (key === 'quota') return new Response('{}', {status: 429});
  const b = JSON.parse(options.body);
  const text = b.generationConfig.responseMimeType ? JSON.stringify({items:[{name:'Apple',quantity:'1 medium',kcal:95,protein:0.5,carbs:25,fat:0.3,fiber:4,sugar:19,sodium:2,calcium:11,iron:0.2}]}) : b.contents[0].parts.some(p=>p.inlineData) ? 'one apple' : 'OK';
  return Response.json({candidates:[{finishReason:'STOP',content:{parts:[{text}]}}]});
};`,
);
const port = 4187;
const child = spawn(process.execPath, ["--require", preload, "server.cjs"], {
  env: {
    ...process.env,
    PORT: String(port),
    DB: path.join(dir, "track.db"),
    GEMINI_ENCRYPTION_KEY_FILE: path.join(dir, "wrapping-key"),
  },
  stdio: "ignore",
});
async function request(action, body = {}, cookie = "") {
  const response = await fetch(`http://127.0.0.1:${port}/api/${action}`, {
    method: "POST",
    headers: { "content-type": "application/json", cookie },
    body: JSON.stringify(body),
  });
  return {
    status: response.status,
    body: await response.json(),
    cookie: response.headers.get("set-cookie")?.split(";")[0],
  };
}
test("Gemini validation, persistence, isolation, encryption and both AI flows", async () => {
  try {
    let ready = false;
    for (let n = 0; n < 60; n++) {
      try {
        await request("state");
        ready = true;
        break;
      } catch {
        await new Promise((r) => setTimeout(r, 100));
      }
    }
    assert(ready, "test server started");
    assert.equal((await request("gemini-status")).status, 401);
    const a = (
      await request("signup", {
        email: "first@example.org",
        password: "testpass1",
      })
    ).cookie;
    const b = (
      await request("signup", {
        email: "second@example.org",
        password: "testpass2",
      })
    ).cookie;
    assert.equal((await request("estimate", { food: "apple" }, a)).status, 400);
    assert.equal(
      (await request("gemini-save", { key: "invalid" }, a)).status,
      400,
    );
    assert.equal(
      (await request("gemini-status", {}, a)).body.configured,
      false,
    );
    assert.equal(
      (await request("gemini-save", { key: "quota" }, a)).status,
      400,
    );
    const saved = await request(
      "gemini-save",
      { key: "user-one-secret-key" },
      a,
    );
    assert.equal(saved.body.configured, true);
    assert(!JSON.stringify(saved.body).includes("user-one-secret-key"));
    assert.equal(
      (await request("gemini-reveal", {}, a)).body.key,
      "user-one-secret-key",
    );
    assert.equal((await request("gemini-reveal", {}, b)).body.key, "");
    assert.equal(
      (await request("gemini-status", {}, b)).body.configured,
      false,
    );
    assert.equal(
      (await request("gemini-save", { key: "invalid" }, a)).status,
      400,
    );
    assert.equal(
      (await request("gemini-reveal", {}, a)).body.key,
      "user-one-secret-key",
    );
    assert.equal(
      (await request("estimate", { food: "apple" }, a)).body.items[0].kcal,
      95,
    );
    assert.equal(
      (await request("transcribe", { audio: "UklGRfakeaudio" }, a)).body.text,
      "one apple",
    );
    assert.equal((await request("gemini-check", {}, a)).body.configured, true);
    const login = (
      await request("login", {
        email: "first@example.org",
        password: "testpass1",
      })
    ).cookie;
    assert.equal(
      (await request("gemini-status", {}, login)).body.configured,
      true,
    );
    const { DatabaseSync } = require("node:sqlite");
    const db = new DatabaseSync(path.join(dir, "track.db"));
    const record = db.prepare("SELECT secret FROM gemini_keys").get();
    assert(!record.secret.includes("user-one-secret-key"));
    const data = db
      .prepare("SELECT data FROM users WHERE email=?")
      .get("first@example.org").data;
    assert(!data.includes("user-one-secret-key"));
    db.close();
    assert.equal(
      (await request("gemini-delete", {}, a)).body.configured,
      false,
    );
    assert.equal((await request("estimate", { food: "apple" }, a)).status, 400);
  } finally {
    child.kill();
    await new Promise((r) => child.once("exit", r));
    fs.rmSync(dir, { recursive: true, force: true });
  }
});
