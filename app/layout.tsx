import type { Metadata, Viewport } from "next";
import localFont from "next/font/local";
import "./globals.css";

// Fonts are bundled (variable woff2 from Google Fonts, OFL) so builds never depend on fetching them.
const workSans = localFont({ src: "./fonts/WorkSans-latin-var.woff2", variable: "--font-sans", weight: "300 500", display: "swap" });
const kufi = localFont({ src: "./fonts/NotoKufiArabic-arabic-var.woff2", variable: "--font-arabic", weight: "300 500", display: "swap" });

export const metadata: Metadata = {
  title: "Auzoko postontzia · Buzón del barrio · Ehunka",
  description: "Zure iritziak balio du · Tu opinión cuenta · Ton avis compte · رأيك يهمّنا",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1, themeColor: "#e6361e" };

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="es">
      <body className={`${workSans.variable} ${kufi.variable}`}>{children}</body>
    </html>
  );
}
