"use client";

import { useEffect, useRef, useState } from "react";
import { LANGS, LANG_LABEL, T, pickLang, type Lang } from "./i18n";

const MAX_MS = 10 * 60 * 1000;
// Voice quality (Telegram/WhatsApp use similar). Browser defaults are ~128 kbps, which
// would pass Vercel's 4.5 MB body limit after ~4.5 min. Safety net: stop near MAX_BYTES.
const BITRATE = 32000; // Opus
const BITRATE_AAC = 48000; // Safari/iPhone (AAC needs a bit more for the same clarity)
const MAX_BYTES = 4_000_000;

// First supported wins: Firefox → ogg/opus, Chrome → webm/opus, Safari/iPhone → mp4/aac.
const FORMATS = [
  { mime: "audio/ogg;codecs=opus", ext: "ogg" },
  { mime: "audio/webm;codecs=opus", ext: "webm" },
  { mime: "audio/webm", ext: "webm" },
  { mime: "audio/mp4", ext: "m4a" },
];

type Phase = "idle" | "recording" | "ready" | "sending" | "sent" | "error";

function fmt(ms: number) {
  const s = Math.floor(ms / 1000);
  return `${String(Math.floor(s / 60)).padStart(2, "0")}:${String(s % 60).padStart(2, "0")}`;
}

export default function Home() {
  const [lang, setLangState] = useState<Lang>("es");
  const [phase, setPhase] = useState<Phase>("idle");
  const [error, setError] = useState<string | null>(null);
  const [ms, setMs] = useState(0);
  const [url, setUrl] = useState<string | null>(null);
  const [embedded, setEmbedded] = useState(false);

  const blobRef = useRef<{ blob: Blob; ext: string } | null>(null);
  const recRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const timerRef = useRef<number | null>(null);
  const startRef = useRef(0);

  const t = T[lang];

  useEffect(() => {
    setLangState(pickLang());
    setEmbedded(window.self !== window.top);
  }, []);

  // Embedded in the Ehunka website: follow its language switch and report our height.
  useEffect(() => {
    if (!embedded) return;
    const allowed = (o: string) => /^https:\/\/(www\.)?ehunkasarea\.eus$/.test(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o);
    const onMsg = (e: MessageEvent) => {
      if (!allowed(e.origin)) return;
      const l = e.data?.type === "ehunka-lang" ? e.data.lang : null;
      if (l && (LANGS as readonly string[]).includes(l)) setLangState(l as Lang);
    };
    window.addEventListener("message", onMsg);
    const card = document.querySelector(".mb-card");
    const post = () => window.parent.postMessage({ type: "ehunka-mailbox-height", h: Math.ceil(card?.getBoundingClientRect().height || 0) + 2 }, "*");
    const ro = new ResizeObserver(post);
    if (card) ro.observe(card);
    post();
    return () => { window.removeEventListener("message", onMsg); ro.disconnect(); };
  }, [embedded]);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ar" ? "rtl" : "ltr";
  }, [lang]);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  function setLang(l: Lang) {
    setLangState(l);
    try { localStorage.setItem("ehunka-lang", l); } catch {}
  }

  function stopTimer() {
    if (timerRef.current) { clearInterval(timerRef.current); timerRef.current = null; }
  }

  function releaseMic() {
    streamRef.current?.getTracks().forEach((tr) => tr.stop());
    streamRef.current = null;
  }

  async function start() {
    setError(null);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;
      const fmtChoice =
        FORMATS.find((f) => typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported?.(f.mime)) ||
        { mime: "", ext: "webm" };
      const opts: MediaRecorderOptions = { audioBitsPerSecond: fmtChoice.ext === "m4a" ? BITRATE_AAC : BITRATE };
      if (fmtChoice.mime) opts.mimeType = fmtChoice.mime;
      const rec = new MediaRecorder(stream, opts);
      const chunks: Blob[] = [];
      let bytes = 0;
      rec.ondataavailable = (e) => {
        if (!e.data?.size) return;
        chunks.push(e.data);
        bytes += e.data.size;
        if (bytes >= MAX_BYTES) stop();
      };
      rec.onstop = () => {
        const type = rec.mimeType || fmtChoice.mime || "audio/webm";
        const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
        const blob = new Blob(chunks, { type: type.split(";")[0] });
        blobRef.current = { blob, ext };
        setUrl((prev) => { if (prev) URL.revokeObjectURL(prev); return URL.createObjectURL(blob); });
        releaseMic();
        setPhase("ready");
      };
      recRef.current = rec;
      rec.start(1000);
      startRef.current = Date.now();
      setMs(0);
      setPhase("recording");
      navigator.vibrate?.(10);
      timerRef.current = window.setInterval(() => {
        const el = Date.now() - startRef.current;
        setMs(el);
        if (el >= MAX_MS) stop();
      }, 250);
    } catch {
      releaseMic();
      setError(T[lang].micError);
      setPhase("idle");
    }
  }

  function stop() {
    stopTimer();
    if (recRef.current?.state === "recording") recRef.current.stop();
  }

  async function send() {
    if (!blobRef.current) return;
    setPhase("sending");
    setError(null);
    const fd = new FormData();
    fd.append("file", blobRef.current.blob, `mensaje.${blobRef.current.ext}`);
    fd.append("lang", lang);
    fd.append("seconds", String(Math.round(ms / 1000)));
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      if (!res.ok) throw new Error(String(res.status));
      setPhase("sent");
      blobRef.current = null;
      setUrl(null);
    } catch {
      setError(t.sendError);
      setPhase("ready");
    }
  }

  function reset() {
    blobRef.current = null;
    setUrl(null);
    setMs(0);
    setError(null);
    setPhase("idle");
  }

  const recording = phase === "recording";

  return (
    <main className={`mb ${embedded ? "embedded" : ""}`}>
      <div className="mb-card">
        {!embedded && <header className="mb-head">
          <a href="https://ehunkasarea.eus" target="_top" className="mb-logo" aria-label="Ehunka">
            <img src="/logo-white.png" alt="Ehunka · Sare Komunitarioa · Red Comunitaria" />
          </a>
          <div className="mb-langs" role="group" aria-label="Hizkuntza / Idioma / Langue / اللغة">
            {LANGS.map((l) => (
              <button key={l} className={l === lang ? "on" : ""} onClick={() => setLang(l)}
                style={l === "ar" ? { fontFamily: "var(--font-arabic)" } : undefined}>
                {LANG_LABEL[l]}
              </button>
            ))}
          </div>
        </header>}

        <section className="mb-body">
          <h1>{t.title}</h1>
          <ol className="mb-qs">
            {t.questions.map((q, i) => <li key={i}><span className="mb-n">{i + 1}</span><span>{q}</span></li>)}
          </ol>
          <p className="mb-lead">{t.lead}</p>

          {phase === "sent" ? (
            <div className="mb-done" aria-live="polite">
              <div className="mb-check">✓</div>
              <p>{t.thanks}</p>
              <button className="mb-btn ghost" onClick={reset}>{t.another}</button>
            </div>
          ) : (
            <>
              {(phase === "idle" || phase === "recording") && (
                <div className="mb-rec">
                  <button
                    className={`mb-mic ${recording ? "on" : ""}`}
                    onClick={recording ? stop : start}
                    aria-label={recording ? t.recording : t.tapToRecord}
                  >
                    {recording ? <span className="mb-stop" /> : (
                      <svg viewBox="0 0 24 24" width="44" height="44" aria-hidden>
                        <path fill="currentColor" d="M12 14a3 3 0 0 0 3-3V5a3 3 0 1 0-6 0v6a3 3 0 0 0 3 3Zm5-3a5 5 0 0 1-10 0H5a7 7 0 0 0 6 6.92V21h2v-3.08A7 7 0 0 0 19 11h-2Z" />
                      </svg>
                    )}
                  </button>
                  <div className="mb-status" aria-live="polite">
                    {recording ? <><b dir="ltr">{fmt(ms)}</b> · {t.recording}</> : t.tapToRecord}
                  </div>
                  <div className="mb-max">{t.max}</div>
                </div>
              )}

              {(phase === "ready" || phase === "sending") && url && (
                <div className="mb-ready">
                  <p className="mb-status">{t.listen}</p>
                  <audio src={url} controls />
                  <button className="mb-btn" onClick={send} disabled={phase === "sending"}>
                    {phase === "sending" ? t.sending : t.send}
                  </button>
                  <button className="mb-link" onClick={reset} disabled={phase === "sending"}>{t.again}</button>
                </div>
              )}

              {error && <p className="mb-error" role="alert">{error}</p>}
            </>
          )}
        </section>

        <footer className="mb-foot">{t.privacy}</footer>
      </div>
    </main>
  );
}
