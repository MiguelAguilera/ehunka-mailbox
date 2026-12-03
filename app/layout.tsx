import type { Metadata, Viewport } from "next";
import { Work_Sans, Noto_Kufi_Arabic } from "next/font/google";
import "./globals.css";

const workSans = Work_Sans({ variable: "--font-sans", subsets: ["latin"], weight: ["300", "400", "500"] });
const kufi = Noto_Kufi_Arabic({ variable: "--font-arabic", subsets: ["arabic"], weight: ["300", "400", "500"] });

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
