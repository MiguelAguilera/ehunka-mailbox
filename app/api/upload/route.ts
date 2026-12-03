export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Vercel rejects request bodies above ~4.5 MB; 5 min of opus/aac fits well below this.
const MAX_BYTES = 4_400_000;
const LANGS = new Set(["eu", "es", "fr", "ar"]);
const LANG_NAME: Record<string, string> = { eu: "euskera", es: "castellano", fr: "francés", ar: "árabe" };

function json(status: number, data: unknown) {
  return new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json" } });
}

export async function POST(req: Request) {
  try {
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) return json(400, { error: "no file" });
    if (file.size === 0 || file.size > MAX_BYTES) return json(413, { error: "bad size" });

    const filename = file.name || "mensaje.bin";
    const mime = (file.type || "").toLowerCase();
    const ext = filename.toLowerCase().split(".").pop() || "";
    if (!mime.startsWith("audio/") && !["ogg", "webm", "m4a", "mp4"].includes(ext)) {
      return json(415, { error: "not audio" });
    }

    const BOT = process.env.TELEGRAM_BOT_TOKEN;
    const CHAT = process.env.TARGET_CHAT_ID;
    if (!BOT || !CHAT) return json(500, { error: "missing env vars" });

    const lang = String(form.get("lang") || "");
    const secs = Number(form.get("seconds") || 0);

    // ogg/opus → voice note; mp4/m4a (iPhone) → audio; anything else (webm) → document.
    const isOgg = mime.includes("ogg") || ext === "ogg";
    const isMp4 = mime.includes("mp4") || mime.includes("aac") || ext === "m4a" || ext === "mp4";
    const [endpoint, field] = isOgg ? ["sendVoice", "voice"] : isMp4 ? ["sendAudio", "audio"] : ["sendDocument", "document"];

    const when = new Date().toLocaleString("es-ES", { timeZone: "Europe/Madrid" });
    const caption = [
      "📥 Buzón del barrio",
      when,
      LANGS.has(lang) ? `Idioma de la página: ${LANG_NAME[lang]}` : null,
      secs > 0 ? `Duración: ${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, "0")}` : null,
    ].filter(Boolean).join("\n");

    const tgForm = new FormData();
    tgForm.append("chat_id", CHAT);
    tgForm.append("caption", caption);
    tgForm.append(field, file, filename);

    const controller = new AbortController();
    const to = setTimeout(() => controller.abort(), 25000);
    const tgRes = await fetch(`https://api.telegram.org/bot${BOT}/${endpoint}`, {
      method: "POST", body: tgForm, signal: controller.signal,
    });
    clearTimeout(to);

    const parsed = await tgRes.json().catch(() => ({}));
    if (!tgRes.ok || parsed?.ok === false) {
      console.error("telegram_failed", tgRes.status, parsed?.description);
      return json(502, { error: "telegram_failed" });
    }
    return json(200, { status: "ok" });
  } catch (e: unknown) {
    console.error("upload_error", e);
    return json(400, { error: "bad request" });
  }
}
