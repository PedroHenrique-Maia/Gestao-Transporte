import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "GTEP - Gestão de Transporte",
  description: "Sistema de Cérebro Matemático para gestão e eliminação de vagas fantasmas.",
};

/**
 * O QUE FAZ: Define a estrutura HTML raiz de toda a aplicação.
 * POR QUE: O Next.js App Router exige um RootLayout. Tudo que for renderizado aqui
 * (como o lang="pt-BR") será herdado por todas as outras páginas do sistema.
 */
export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
