import type { Metadata } from "next";
import { Inter_Tight, JetBrains_Mono } from "next/font/google";
import "./globals.css";

const interTight = Inter_Tight({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-inter-tight",
});

const jetbrains = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  title: "Inprooval® Supermarket Play — Cockpits Operacionais & Simulação",
  description: "Simulador Operacional End-to-End com Torre de Controlo, Telemetria em Tempo Real e Cockpits Digitais.",
  robots: {
    index: false,
    follow: false,
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt" className={`${interTight.variable} ${jetbrains.variable}`}>
      <body className="bg-white text-[#0F172A] font-sans antialiased min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}
