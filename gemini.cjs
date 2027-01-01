const fs = require("node:fs");
const crypto = require("node:crypto");
const path = require("node:path");
const model = "gemini-3.5-flash-lite";
// Keep the wrapping key separate from SQLite and preserve it across restarts/backups.
const keyPath = path.resolve(
  process.env.GEMINI_ENCRYPTION_KEY_FILE || ".gemini-encryption-key",
);
let wrappingKey;
function encryptionKey() {
  if (!wrappingKey) {
    try {
      fs.writeFileSync(keyPath, crypto.randomBytes(32), {
        flag: "wx",
        mode: 0o600,
      });
    } catch (err) {
      if (err.code !== "EEXIST") throw err;
    }
    fs.chmodSync(keyPath, 0o600);
    wrappingKey = fs.readFileSync(keyPath);
    if (wrappingKey.length !== 32)
      throw Error("Invalid Gemini encryption key file.");
  }
  return wrappingKey;
}
function encrypt(value, email) {
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", encryptionKey(), iv);
  cipher.setAAD(Buffer.from(email));
  const ciphertext = Buffer.concat([
    cipher.update(value, "utf8"),
    cipher.final(),
  ]);
  return Buffer.concat([iv, cipher.getAuthTag(), ciphertext]).toString(
    "base64",
  );
}
function decrypt(value, email) {
  const bytes = Buffer.from(value, "base64");
  const cipher = crypto.createDecipheriv(
    "aes-256-gcm",
    encryptionKey(),
    bytes.subarray(0, 12),
  );
  cipher.setAAD(Buffer.from(email));
  cipher.setAuthTag(bytes.subarray(12, 28));
  return Buffer.concat([
    cipher.update(bytes.subarray(28)),
    cipher.final(),
  ]).toString("utf8");
}
async function generate(key, parts, generationConfig = {}, instruction) {
  let response;
  try {
    response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
      {
        method: "POST",
        signal: AbortSignal.timeout(45000),
        headers: { "Content-Type": "application/json", "x-goog-api-key": key },
        body: JSON.stringify({
          contents: [{ role: "user", parts }],
          generationConfig,
          ...(instruction
            ? { systemInstruction: { parts: [{ text: instruction }] } }
            : {}),
        }),
      },
    );
  } catch {
    throw Error("Cannot reach Gemini. Check your connection and try again.");
  }
  // Never return provider errors: these can echo credentials or submitted content.
  if (
    response.status === 400 ||
    response.status === 401 ||
    response.status === 403
  )
    throw Error(
      "Gemini rejected this key or its permissions. Check the key in Google AI Studio; a new key may take a minute to activate.",
    );
  if (response.status === 429)
    throw Error(
      "Gemini quota reached or free-tier access is unavailable for this project. Check usage in Google AI Studio and retry later.",
    );
  if (response.status === 404)
    throw Error("The configured Gemini model is unavailable for this project.");
  if (!response.ok)
    throw Error("Gemini is temporarily unavailable. Please retry later.");
  let result;
  try {
    result = await response.json();
  } catch {
    throw Error("Gemini returned an unreadable response. Please retry.");
  }
  const candidate = result.candidates?.[0];
  const text = candidate?.content?.parts
    ?.filter((p) => !p.thought)
    .map((p) => p.text || "")
    .join("")
    .trim();
  if (!text || (candidate.finishReason && candidate.finishReason !== "STOP"))
    throw Error(
      "Gemini could not complete the response. Retry or enter your meal manually.",
    );
  return text;
}
module.exports = { model, encrypt, decrypt, generate };
