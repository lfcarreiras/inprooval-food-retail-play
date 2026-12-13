"use client";

import React, { useEffect, useState } from "react";
import { MessageSquare, X, Copy, Check } from "lucide-react";

interface MockupReviewOverlayProps {
  activeStationLabel: string;
}

export function MockupReviewOverlay({ activeStationLabel }: MockupReviewOverlayProps) {
  const [enabled, setEnabled] = useState(false);
  const [selectMode, setSelectMode] = useState(false);
  const [pending, setPending] = useState<{ target: string; px: number; py: number } | null>(null);
  const [category, setCategory] = useState("Layout");
  const [desc, setDesc] = useState("");
  const [copiedToast, setCopiedToast] = useState(false);

  // Only enable mockup review commenting in local Antigravity/dev preview (never on Vercel/production)
  useEffect(() => {
    if (typeof window === "undefined") return;
    const host = window.location.hostname;
    const isLocal = host === "localhost" || host === "127.0.0.1" || window.location.protocol === "file:";
    const isExplicit = process.env.NEXT_PUBLIC_ENABLE_MOCKUP_REVIEW === "true";
    setEnabled(isLocal || isExplicit);
  }, []);

  const detectComponentLabel = (el: HTMLElement | null): string => {
    if (!el) return activeStationLabel;
    const btn = el.closest("button, a") as HTMLElement | null;
    if (btn && btn.innerText?.trim()) {
      return `${activeStationLabel} › Botão "${btn.innerText.trim().slice(0, 45)}"`;
    }
    const labelEl = el.closest("label") as HTMLElement | null;
    if (labelEl && labelEl.innerText?.trim()) {
      return `${activeStationLabel} › Campo "${labelEl.innerText.trim().slice(0, 45)}"`;
    }
    const comp = el.closest("[data-component]") as HTMLElement | null;
    if (comp?.dataset?.component) return comp.dataset.component;
    const heading = el.closest("section, div")?.querySelector("h1, h2, h3, h4")?.textContent?.trim();
    if (heading) return `${activeStationLabel} › ${heading.slice(0, 45)}`;
    return activeStationLabel;
  };

  // Global Alt+Click listener for direct component selection without any header button
  useEffect(() => {
    if (!enabled) return;
    const handleAltClick = (e: MouseEvent) => {
      if (!e.altKey) return;
      e.preventDefault();
      e.stopPropagation();
      const targetLabel = detectComponentLabel(e.target as HTMLElement);
      setPending({ target: targetLabel, px: e.clientX, py: e.clientY });
      setDesc("");
    };
    window.addEventListener("click", handleAltClick, true);
    return () => window.removeEventListener("click", handleAltClick, true);
  }, [activeStationLabel, enabled]);

  // Direct selection overlay when user activates the discreet bottom-right trigger
  useEffect(() => {
    if (!selectMode) return;
    const handlePick = (e: MouseEvent) => {
      const targetEl = e.target as HTMLElement;
      if (targetEl.closest("[data-review-ui='true']")) return;
      e.preventDefault();
      e.stopPropagation();
      const targetLabel = detectComponentLabel(targetEl);
      setPending({ target: targetLabel, px: e.clientX, py: e.clientY });
      setDesc("");
      setSelectMode(false);
    };
    window.addEventListener("click", handlePick, true);
    return () => window.removeEventListener("click", handlePick, true);
  }, [selectMode, activeStationLabel]);

  const handleCopyToChat = () => {
    if (!desc.trim() || !pending) return;
    const promptText = `### Ajuste solicitado no Mockup Inprooval® Supermarket Play:\n1. **[${category}]** em \`${pending.target}\`: ${desc.trim()}`;
    navigator.clipboard?.writeText(promptText).catch(() => {});
    setPending(null);
    setCopiedToast(true);
    setTimeout(() => setCopiedToast(false), 3500);
  };

  if (!enabled) return null;

  return (
    <>
      {selectMode && (
        <div
          data-review-ui="true"
          className="fixed bottom-16 right-4 z-50 bg-sky-600 text-white px-4 py-2 rounded-xl shadow-xl text-xs font-mono font-bold flex items-center gap-2 no-print"
        >
          <span>Clique diretamente em qualquer componente para comentar</span>
          <button onClick={() => setSelectMode(false)} className="underline ml-2">Cancelar</button>
        </div>
      )}

      {/* Botão discreto flutuante no canto inferior direito (fora da Torre de Controlo) */}
      <button
        data-review-ui="true"
        onClick={() => setSelectMode((v) => !v)}
        className={`fixed bottom-4 right-4 z-40 px-3 py-2 rounded-full shadow-lg border text-xs font-mono font-bold flex items-center gap-1.5 transition no-print ${
          selectMode
            ? "bg-sky-600 text-white border-sky-500"
            : "bg-white/95 hover:bg-slate-900 text-slate-700 hover:text-white border-slate-300"
        }`}
        title="Selecionar componente para comentar no chat (Atalho: Alt+Clique)"
      >
        <MessageSquare className="w-3.5 h-3.5" />
        <span className="hidden sm:inline">{selectMode ? "A selecionar..." : "Comentar (Alt+Clique)"}</span>
      </button>

      {copiedToast && (
        <div
          data-review-ui="true"
          className="fixed bottom-16 right-4 z-50 bg-emerald-600 text-white px-4 py-2.5 rounded-xl shadow-xl text-xs font-mono font-bold flex items-center gap-2 no-print"
        >
          <Check className="w-4 h-4" />
          <span>Comentário copiado! Cole diretamente no chat.</span>
        </div>
      )}

      {pending && (
        <div
          data-review-ui="true"
          style={{
            left: `${Math.min(typeof window !== "undefined" ? window.innerWidth - 335 : 400, Math.max(12, pending.px))}px`,
            top: `${Math.min(typeof window !== "undefined" ? window.innerHeight - 280 : 300, Math.max(64, pending.py))}px`,
          }}
          className="fixed z-50 w-80 bg-white border border-slate-300 rounded-xl shadow-2xl p-4 space-y-3 no-print"
        >
          <div className="flex justify-between items-center border-b border-slate-100 pb-2">
            <span className="text-xs font-bold text-slate-900">Comentar Componente para o Chat</span>
            <button onClick={() => setPending(null)} className="text-slate-400 hover:text-slate-700">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="space-y-2 text-xs">
            <div>
              <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1">Componente Selecionado</label>
              <input
                value={pending.target}
                onChange={(e) => setPending({ ...pending, target: e.target.value })}
                className="w-full border border-slate-300 rounded-lg px-2.5 py-1.5 font-mono text-xs bg-slate-50"
              />
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1">Categoria</label>
              <select value={category} onChange={(e) => setCategory(e.target.value)} className="w-full border border-slate-300 rounded-lg px-2 py-1.5">
                <option value="Layout">Layout</option>
                <option value="Fluxo / Lógica">Fluxo / Lógica</option>
                <option value="Conteúdo">Conteúdo</option>
                <option value="Cor / Estilo">Cor / Estilo</option>
                <option value="Tipografia">Tipografia</option>
              </select>
            </div>
            <div>
              <label className="block text-[10px] font-mono font-bold text-slate-500 uppercase mb-1">Comentário / Ajuste</label>
              <textarea
                rows={3}
                autoFocus
                value={desc}
                onChange={(e) => setDesc(e.target.value)}
                className="w-full border border-slate-300 rounded-lg p-2 text-xs resize-none"
                placeholder="Descreva o ajuste pretendido..."
              />
            </div>
          </div>
          <div className="flex justify-end gap-2">
            <button onClick={() => setPending(null)} className="px-3 py-1.5 text-xs text-slate-600">Cancelar</button>
            <button
              onClick={handleCopyToChat}
              className="px-3.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white text-xs font-mono font-bold rounded-lg flex items-center gap-1.5"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Gerar &amp; Copiar para Chat</span>
            </button>
          </div>
        </div>
      )}
    </>
  );
}
