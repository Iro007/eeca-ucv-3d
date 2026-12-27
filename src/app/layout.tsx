import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "EECA · UCV — Residencia Estudiantil III en 3D",
  description:
    "Recorre la sede de la Escuela de Estadística y Ciencias Actuariales en la Ciudad Universitaria de Caracas. Reconstrucción 3D aproximada a partir de fotografías y del estudio estructural de la UCV.",
};

export const viewport: Viewport = {
  themeColor: "#090b10",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="es"
      className={`${geistSans.variable} ${geistMono.variable} h-full dark antialiased`}
    >
      <body className="h-full w-full overflow-hidden bg-[#090b10] text-zinc-100 font-sans selection:bg-sky-500/30 selection:text-white">
        {children}
      </body>
    </html>
  );
}
