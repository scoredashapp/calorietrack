// Decode the browser's native container and send mono 16 kHz PCM.
async function voiceWav(blob) {
  const ctx = new OfflineAudioContext(1, 1, 16000);
  const buffer = await ctx.decodeAudioData(await blob.arrayBuffer());
  const samples = buffer.getChannelData(0).subarray(0, 960000);
  const bytes = new Uint8Array(44 + samples.length * 2),
    view = new DataView(bytes.buffer);
  function write(i, s) {
    bytes.set(new TextEncoder().encode(s), i);
  }
  write(0, "RIFF");
  write(8, "WAVEfmt ");
  write(36, "data");
  for (const [offset, value] of [
    [4, bytes.length - 8],
    [16, 16],
    [24, 16000],
    [28, 32000],
    [40, bytes.length - 44],
  ])
    view.setUint32(offset, value, true);
  for (const [offset, value] of [
    [20, 1],
    [22, 1],
    [32, 2],
    [34, 16],
  ])
    view.setUint16(offset, value, true);
  samples.forEach((n, i) =>
    view.setInt16(44 + 2 * i, Math.max(-1, Math.min(1, n)) * 32767, true),
  );
  let s = "";
  for (let i = 0; i < bytes.length; i += 16384)
    s += String.fromCharCode(...bytes.subarray(i, i + 16384));
  return btoa(s);
}
let cancelVoice, stopVoice;
window.addEventListener("pagehide", () => cancelVoice?.());
async function dictate(b) {
  if (stopVoice) return stopVoice();
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder)
    return toast("Use a supported browser on localhost or HTTPS.");
  let stream,
    rec,
    timer,
    cancelled = false;
  const f = b.form,
    field = f.food,
    chunks = [],
    label = b.innerHTML;
  const lock = (v) => {
    f.querySelector(".primary").disabled = f.querySelector(
      "[data-a=estimate]",
    ).disabled = v;
  };
  function release() {
    clearInterval(timer);
    stream?.getTracks().forEach((t) => t.stop());
  }
  function reset() {
    release();
    if (cancelVoice !== cancel) return;
    stopVoice = cancelVoice = null;
    lock(false);
    b.disabled = false;
    b.classList.remove("recording");
    b.innerHTML = label;
    f.querySelector("[data-a=cancelVoice]").hidden = true;
  }
  function cancel() {
    cancelled = true;
    if (rec?.state === "recording") rec.stop();
    reset();
  }
  cancelVoice = cancel;
  lock(true);
  b.disabled = true;
  b.textContent = "Allow microphone…";
  f.querySelector("[data-a=cancelVoice]").hidden = false;
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    if (cancelled) return release();
    rec = new MediaRecorder(stream);
    rec.ondataavailable = (e) => chunks.push(e.data);
    rec.onerror = () => {
      cancel();
      toast("Recording failed. Try again.");
    };
    rec.onstop = async () => {
      release();
      if (cancelled) return;
      try {
        const audio = await voiceWav(new Blob(chunks, { type: rec.mimeType }));
        if (cancelled) return;
        const { text } = await api("transcribe", { audio });
        if (cancelled) return;
        const result = [field.value.trimEnd(), text].filter(Boolean).join(" ");
        if (result.length > field.maxLength)
          return toast("Meal exceeds 800 characters. Shorten it and retry.");
        field.value = result;
        field.scrollTop = field.scrollHeight;
        field.dispatchEvent(new Event("input", { bubbles: true }));
        reset();
        f.querySelector("[data-a=estimate]").click();
      } catch (e) {
        if (!cancelled)
          toast(
            e.name === "EncodingError"
              ? "Recording too short. Try again."
              : e.message,
          );
      } finally {
        reset();
      }
    };
    rec.start();
    b.disabled = false;
    b.classList.add("recording");
    const started = Date.now();
    stopVoice = () => {
      stopVoice = null;
      clearInterval(timer);
      b.disabled = true;
      b.textContent = "Transcribing…";
      if (rec.state === "recording") rec.stop();
    };
    function tick() {
      let left = 60 - Math.floor((Date.now() - started) / 1000);
      if (left <= 0) return stopVoice?.();
      b.textContent = "■ Stop · " + left + "s";
    }
    tick();
    timer = setInterval(tick, 250);
  } catch (e) {
    reset();
    if (!cancelled)
      toast(
        e.name === "NotAllowedError"
          ? "Allow microphone access in browser settings and try again."
          : "Microphone unavailable. Check your device.",
      );
  }
}
