export const LANGS = ["eu", "es", "fr", "ar"] as const;
export type Lang = (typeof LANGS)[number];

export const LANG_LABEL: Record<Lang, string> = { eu: "EUS", es: "CAS", fr: "FR", ar: "عربي" };

type Texts = {
  title: string;
  questions: string[];
  lead: string;
  tapToRecord: string;
  recording: string;
  listen: string;
  send: string;
  again: string;
  sending: string;
  thanks: string;
  another: string;
  micError: string;
  sendError: string;
  max: string;
  privacy: string;
};

// FR/AR (and the EU written for this page) are pending review by native speakers.
export const T: Record<Lang, Texts> = {
  eu: {
    title: "Zure iritziak balio du",
    questions: [
      "Zer jarduera egin nahiko zenituzke beste pertsona batzuekin gure auzoak hobetzeko?",
      "Zer espazio behar ditugu gure auzoetan elkartu, elkar ezagutu eta elkarrekin jarduerak egiteko?",
    ],
    lead: "Erantzun ahots-mezu bakar batean, zure hizkuntzan.",
    tapToRecord: "Sakatu grabatzeko",
    recording: "Grabatzen… sakatu gelditzeko",
    listen: "Entzun zure mezua eta bidali",
    send: "Bidali",
    again: "Berriro grabatu",
    sending: "Bidaltzen…",
    thanks: "Eskerrik asko! Zure mezua jaso dugu.",
    another: "Beste mezu bat bidali",
    micError: "Ezin dugu mikrofonoa erabili. Begiratu nabigatzailearen baimenak, edo ireki orri hau nabigatzailean.",
    sendError: "Ezin izan da bidali. Saiatu berriro.",
    max: "Gehienez 5 minutu",
    privacy: "Ehunkako taldeak bakarrik entzungo du zure mezua. Ez dugu argitaratuko.",
  },
  es: {
    title: "Tu opinión cuenta",
    questions: [
      "¿Qué actividades te gustaría hacer con otras personas para mejorar nuestros barrios?",
      "¿Qué espacios necesitamos para reunirnos, conocernos y hacer cosas juntas?",
    ],
    lead: "Responde en un solo mensaje de voz, en tu idioma.",
    tapToRecord: "Pulsa para grabar",
    recording: "Grabando… pulsa para parar",
    listen: "Escucha tu mensaje y envíalo",
    send: "Enviar",
    again: "Volver a grabar",
    sending: "Enviando…",
    thanks: "¡Gracias! Hemos recibido tu mensaje.",
    another: "Enviar otro mensaje",
    micError: "No podemos acceder al micrófono. Revisa los permisos del navegador, o abre esta página en tu navegador.",
    sendError: "No se ha podido enviar. Inténtalo de nuevo.",
    max: "Máximo 5 minutos",
    privacy: "Tu mensaje solo lo escucha el equipo de Ehunka. No lo publicamos.",
  },
  fr: {
    title: "Ton avis compte",
    questions: [
      "Quelles activités aimerais-tu faire avec d'autres personnes pour améliorer nos quartiers ?",
      "De quels espaces avons-nous besoin pour nous réunir, nous connaître et faire des choses ensemble ?",
    ],
    lead: "Réponds dans un seul message vocal, dans ta langue.",
    tapToRecord: "Appuie pour enregistrer",
    recording: "Enregistrement… appuie pour arrêter",
    listen: "Écoute ton message et envoie-le",
    send: "Envoyer",
    again: "Recommencer",
    sending: "Envoi…",
    thanks: "Merci ! Nous avons bien reçu ton message.",
    another: "Envoyer un autre message",
    micError: "Impossible d'accéder au micro. Vérifie les autorisations du navigateur, ou ouvre cette page dans ton navigateur.",
    sendError: "L'envoi a échoué. Réessaie.",
    max: "5 minutes maximum",
    privacy: "Seule l'équipe d'Ehunka écoute ton message. Nous ne le publions pas.",
  },
  ar: {
    title: "رأيك يهمّنا",
    questions: [
      "ما هي الأنشطة التي تودّ القيام بها مع أشخاص آخرين من أجل تحسين أحيائنا؟",
      "ما هي الأماكن التي نحتاجها في أحيائنا لكي نلتقي ونتعارف وننظّم أنشطة معًا؟",
    ],
    lead: "أجب عن الأسئلة في رسالة صوتية واحدة، بلغتك.",
    tapToRecord: "اضغط للتسجيل",
    recording: "جارٍ التسجيل… اضغط للإيقاف",
    listen: "استمع إلى رسالتك ثم أرسلها",
    send: "إرسال",
    again: "إعادة التسجيل",
    sending: "جارٍ الإرسال…",
    thanks: "شكرًا! لقد وصلتنا رسالتك.",
    another: "إرسال رسالة أخرى",
    micError: "لا يمكننا الوصول إلى الميكروفون. تحقّق من أذونات المتصفّح، أو افتح هذه الصفحة في متصفّحك.",
    sendError: "تعذّر الإرسال. حاول مرة أخرى.",
    max: "الحد الأقصى 5 دقائق",
    privacy: "لا يستمع إلى رسالتك إلا فريق Ehunka. لن ننشرها.",
  },
};

export function pickLang(): Lang {
  if (typeof window === "undefined") return "es";
  const q = new URLSearchParams(window.location.search).get("lang");
  if (q && (LANGS as readonly string[]).includes(q)) return q as Lang;
  try {
    const s = localStorage.getItem("ehunka-lang");
    if (s && (LANGS as readonly string[]).includes(s)) return s as Lang;
  } catch {}
  const nav = (navigator.languages || [navigator.language || ""]).map((x) => x.slice(0, 2));
  return (nav.find((x) => (LANGS as readonly string[]).includes(x)) as Lang) || "es";
}
