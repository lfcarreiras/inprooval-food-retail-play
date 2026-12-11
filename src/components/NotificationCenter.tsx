"use client";

import React, { useEffect, useState } from "react";
import { AlertTriangle, Bell, CheckCircle2, Info, X } from "lucide-react";
import { PostoId, StationNotification } from "@/types/lean-lab";

interface NotificationCenterProps {
  activePosto: PostoId;
  notifications: StationNotification[];
  onDismiss: (id: string) => void;
}

export function ToastOverlay({ activePosto, notifications, onDismiss }: NotificationCenterProps) {
  const [now, setNow] = useState(0);
  const [pausedId, setPausedId] = useState<string | null>(null);

  useEffect(() => {
    setNow(Date.now());
    const t = setInterval(() => setNow(Date.now()), 500);
    return () => clearInterval(t);
  }, []);

  const visibleToasts = notifications
    .filter(
      (n) =>
        !n.dismissed &&
        (n.posto === "all" || n.posto === activePosto || activePosto === "facilitador") &&
        (pausedId === n.id || now - n.createdAt < 5500)
    )
    .slice(0, 4);

  if (visibleToasts.length === 0) return null;

  return (
    <div className="fixed top-16 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none no-print">
      {visibleToasts.map((n) => {
        const borderCls =
          n.tipo === "alerta"
            ? "border-red-300 bg-red-50/95"
            : n.tipo === "aviso"
            ? "border-amber-300 bg-amber-50/95"
            : n.tipo === "sucesso"
            ? "border-emerald-300 bg-emerald-50/95"
            : "border-sky-300 bg-white/95";
        const dotCls =
          n.tipo === "alerta"
            ? "bg-red-500 animate-pulse"
            : n.tipo === "aviso"
            ? "bg-amber-500"
            : n.tipo === "sucesso"
            ? "bg-emerald-500"
            : "bg-sky-500";

        return (
          <div
            key={n.id}
            onMouseEnter={() => setPausedId(n.id)}
            onMouseLeave={() => setPausedId(null)}
            className={`p-3.5 border shadow-xl rounded-xl pointer-events-auto flex flex-col gap-1.5 backdrop-blur transition-all ${borderCls}`}
          >
            <div className="flex items-center justify-between border-b border-black/5 pb-1.5">
              <div className="flex items-center gap-2">
                <span className={`w-2 h-2 rounded-full ${dotCls}`} />
                <span className="text-[11px] font-mono font-bold text-slate-900 uppercase">{n.titulo}</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="text-[10px] font-mono px-1.5 py-0.5 rounded bg-white/80 text-slate-700 border border-black/10">
                  {n.postoLabel}
                </span>
                <button
                  onClick={() => onDismiss(n.id)}
                  className="text-slate-400 hover:text-slate-700"
                  aria-label="Fechar notificação"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
            <p className="text-xs text-slate-700 leading-snug">{n.mensagem}</p>
            <div className="text-[10px] font-mono text-slate-400">{n.hora}</div>
          </div>
        );
      })}
    </div>
  );
}

export function StationAlertsBanner({ activePosto, notifications, onDismiss }: NotificationCenterProps) {
  if (activePosto === "facilitador") return null;

  const stationAlerts = notifications
    .filter((n) => !n.dismissed && (n.posto === activePosto || n.posto === "all"))
    .slice(0, 3);

  if (stationAlerts.length === 0) return null;

  return (
    <div className="space-y-2 mb-4 no-print">
      {stationAlerts.map((n) => {
        const cls =
          n.tipo === "alerta"
            ? "bg-red-50 border-red-300 text-red-900"
            : n.tipo === "aviso"
            ? "bg-amber-50 border-amber-300 text-amber-900"
            : n.tipo === "sucesso"
            ? "bg-emerald-50 border-emerald-300 text-emerald-900"
            : "bg-sky-50 border-sky-300 text-sky-900";

        const Icon =
          n.tipo === "alerta"
            ? Bell
            : n.tipo === "aviso"
            ? AlertTriangle
            : n.tipo === "sucesso"
            ? CheckCircle2
            : Info;

        return (
          <div key={n.id} className={`px-4 py-2.5 rounded-xl border flex items-center justify-between gap-3 text-xs ${cls}`}>
            <div className="flex items-center gap-2.5">
              <Icon className="w-4 h-4 shrink-0" />
              <div>
                <span className="font-mono font-bold uppercase mr-2">[{n.hora}] {n.titulo}:</span>
                <span>{n.mensagem}</span>
              </div>
            </div>
            <button onClick={() => onDismiss(n.id)} className="text-xs opacity-60 hover:opacity-100 p-1">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}
