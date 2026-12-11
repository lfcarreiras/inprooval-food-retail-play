import type { Metadata } from "next";
import { Inter, JetBrains_Mono, Plus_Jakarta_Sans } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter" });
const jetbrains = JetBrains_Mono({ subsets: ["latin"], variable: "--font-jetbrains" });
const jakarta = Plus_Jakarta_Sans({ subsets: ["latin"], variable: "--font-jakarta" });

export const metadata: Metadata = {
  title: "Inprooval® Retail Play — Cockpits Operacionais & Simulação",
  description: "Simulador Operacional End-to-End com Torre de Controlo, 10 Agentes Autónomos e Cockpits Digitais.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="pt" className={`${inter.variable} ${jetbrains.variable} ${jakarta.variable}`}>
      <body className="bg-[#F8FAFC] text-[#0F172A] antialiased min-h-screen flex flex-col">
        {children}
      </body>
    </html>
  );
}
