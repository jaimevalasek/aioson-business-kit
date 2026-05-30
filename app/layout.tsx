import type { Metadata } from "next";
import { Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";

// Fontes do aioson-design-system via next/font (self-hosted, sem layout shift).
// Expostas com os NOMES EXATOS de variável do skill: --font-body e --font-mono
// (principio 9 do skill). O slice 1.2 (tokens.css copiado) NÃO redefine essas vars.
const fontBody = Inter({
  subsets: ["latin"],
  variable: "--font-body",
  display: "swap",
});

const fontMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Aioson Business Kit",
  description:
    "Seller Kit for AIOSON Apps — venda seus apps do ecossistema AIOSON no próprio domínio.",
};

// Tema escuro por padrão (alma do skill); toggle claro é wired no slice 1.2.
export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html
      lang="pt-BR"
      data-theme="dark"
      className={`${fontBody.variable} ${fontMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
