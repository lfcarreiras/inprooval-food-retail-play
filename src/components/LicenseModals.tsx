"use client";

import React, { useEffect, useState } from "react";
import { Lock, X, Clock, ShieldCheck, Users, Plus, Trash2 } from "lucide-react";
import { AccessRegistry, EventLicenseRecord, LeanLabState } from "@/types/lean-lab";

interface LicenseModalProps {
  open: boolean;
  state: LeanLabState;
  onClose: () => void;
  onUpdateRegistry: (updater: (prev: AccessRegistry) => AccessRegistry) => void;
  onUpdateSession: (patch: Partial<LeanLabState["session"]>) => void;
}

function toLocalDatetimeInput(ts: number): string {
  const d = new Date(ts);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function LicenseModals({
  open,
  state,
  onClose,
  onUpdateRegistry,
  onUpdateSession,
}: LicenseModalProps) {
  const [mounted, setMounted] = useState(false);
  const [tab, setTab] = useState<"events" | "access">("events");

  const currentEvt =
    state.registry.events.find((e) => e.eventCode === state.session.eventCode) ||
    state.registry.events[0];

  const [clientName, setClientName] = useState(currentEvt?.clientName || "");
  const [eventCode, setEventCode] = useState(currentEvt?.eventCode || "INP-2026-X1");
  const [validFromStr, setValidFromStr] = useState(() =>
    toLocalDatetimeInput(currentEvt?.validFrom || Date.now())
  );
  const [validUntilStr, setValidUntilStr] = useState(() =>
    toLocalDatetimeInput(currentEvt?.validUntil || Date.now() + 4 * 3600000)
  );
  const [dateError, setDateError] = useState("");
  const [trainerPin, setTrainerPin] = useState(currentEvt?.trainerPin || "2026");
  const [activeObserversCount, setActiveObserversCount] = useState(currentEvt?.activeObserversCount ?? 5);
  const [partPinReq, setPartPinReq] = useState(currentEvt?.participantPinRequired ?? false);
  const [partPin, setPartPin] = useState(currentEvt?.participantPin || "");

  const [adminPin, setAdminPin] = useState(state.registry.adminPin);
  const [newTrainerName, setNewTrainerName] = useState("");
  const [newTrainerPin, setNewTrainerPin] = useState("");

  useEffect(() => setMounted(true), []);

  const isExpired =
    mounted &&
    state.session.isAuthenticated &&
    (state.session.isLocked || Date.now() > state.session.validUntil);

  const generateCode = () => {
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let rnd = "";
    for (let i = 0; i < 4; i++) rnd += chars[Math.floor(Math.random() * chars.length)];
    setEventCode(`INP-${new Date().getFullYear()}-${rnd}`);
  };

  const parseRange = (): { from: number; until: number } | null => {
    const from = new Date(validFromStr).getTime();
    const until = new Date(validUntilStr).getTime();
    if (Number.isNaN(from) || Number.isNaN(until) || until <= from) {
      setDateError("A data/hora de fim deve ser posterior à de início.");
      return null;
    }
    setDateError("");
    return { from, until };
  };

  const handleSaveEvent = () => {
    const range = parseRange();
    if (!range) return;
    const code = eventCode.trim().toUpperCase() || "INP-2026-X1";
    const newEvt: EventLicenseRecord = {
      id: currentEvt?.id || `evt-${Date.now()}`,
      eventCode: code,
      clientName: clientName.trim() || "Cliente Inprooval",
      validFrom: range.from,
      validUntil: range.until,
      isLocked: false,
      trainerPin: trainerPin.trim() || "2026",
      participantPinRequired: partPinReq,
      participantPin: partPin.trim(),
      activeObserversCount: Math.max(1, Math.min(5, activeObserversCount)),
    };
    onUpdateRegistry((reg) => {
      const idx = reg.events.findIndex((e) => e.id === newEvt.id);
      if (idx >= 0) reg.events[idx] = newEvt;
      else reg.events.unshift(newEvt);
      return reg;
    });
    onClose();
  };

  const handleCreateNewEvent = () => {
    const range = parseRange();
    if (!range) return;
    const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
    let rnd = "";
    for (let i = 0; i < 4; i++) rnd += chars[Math.floor(Math.random() * chars.length)];
    const code = `INP-${new Date().getFullYear()}-${rnd}`;
    const newEvt: EventLicenseRecord = {
      id: `evt-${Date.now()}`,
      eventCode: code,
      clientName: clientName.trim() || "Novo Cliente Workshop",
      validFrom: range.from,
      validUntil: range.until,
      isLocked: false,
      trainerPin: trainerPin.trim() || "2026",
      participantPinRequired: partPinReq,
      participantPin: partPin.trim(),
      activeObserversCount: Math.max(1, Math.min(5, activeObserversCount)),
    };
    setEventCode(code);
    onUpdateRegistry((reg) => {
      reg.events.unshift(newEvt);
      return reg;
    });
  };

  const handleLockNow = () => {
    onUpdateRegistry((reg) => {
      reg.events = reg.events.map((e) =>
        e.eventCode === eventCode.trim().toUpperCase() ? { ...e, isLocked: true } : e
      );
      return reg;
    });
    onUpdateSession({ isLocked: true });
    onClose();
  };

  const handleSaveAdminPin = () => {
    if (!adminPin.trim()) return;
    onUpdateRegistry((reg) => ({ ...reg, adminPin: adminPin.trim() }));
  };

  const handleAddTrainer = () => {
    if (!newTrainerName.trim() || !newTrainerPin.trim()) return;
    onUpdateRegistry((reg) => ({
      ...reg,
      trainers: [
        ...reg.trainers,
        {
          id: `trn-${Date.now()}`,
          name: newTrainerName.trim(),
          pin: newTrainerPin.trim(),
          active: true,
        },
      ],
    }));
    setNewTrainerName("");
    setNewTrainerPin("");
  };

  const handleRemoveTrainer = (id: string) => {
    onUpdateRegistry((reg) => ({
      ...reg,
      trainers: reg.trainers.filter((t) => t.id !== id),
    }));
  };

  const unlockExpired = async () => {
    const pin = prompt("Introduza o PIN de Administrador para desbloquear:");
    if (!pin) return;
    try {
      const res = await fetch("/api/admin/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pin.trim() }),
      });
      if (!res.ok) return;
      onUpdateRegistry((reg) => {
        reg.events = reg.events.map((e) =>
          e.eventCode === state.session.eventCode
            ? { ...e, isLocked: false, validUntil: Date.now() + 4 * 3600000 }
            : e
        );
        return reg;
      });
      onUpdateSession({ isLocked: false, validUntil: Date.now() + 4 * 3600000 });
    } catch {
      // ignore
    }
  };

  return (
    <>
      {open && state.session.role === "admin" && (
        <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full p-6 shadow-2xl border border-slate-200 space-y-5 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-sky-50 border border-sky-200 flex items-center justify-center text-sky-700">
                  <ShieldCheck className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-base font-bold text-slate-900">Administração: Acessos, Licenças &amp; Eventos</h3>
                  <p className="text-xs text-slate-500 font-mono">Exclusivo do Administrador · Controlo de Perfis e Duração</p>
                </div>
              </div>
              <button onClick={onClose} className="text-slate-400 hover:text-slate-700 p-1">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-2 border-b border-slate-200 pb-2 text-xs font-mono font-bold">
              <button
                onClick={() => setTab("events")}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${
                  tab === "events" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                <Lock className="w-3.5 h-3.5" />
                <span>Eventos &amp; Licenças</span>
              </button>
              <button
                onClick={() => setTab("access")}
                className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 ${
                  tab === "access" ? "bg-slate-900 text-white" : "bg-slate-100 text-slate-700"
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Acessos &amp; Formadores ({state.registry.trainers.length})</span>
              </button>
            </div>

            {tab === "events" ? (
              <div className="space-y-4 text-xs font-mono">
                <div>
                  <label className="block font-bold text-slate-700 mb-1 uppercase text-[11px]">Cliente / Ação de Formação</label>
                  <input
                    value={clientName}
                    onChange={(e) => setClientName(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900 font-sans"
                  />
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1 uppercase text-[11px]">Código do Evento</label>
                  <div className="flex gap-2">
                    <input
                      value={eventCode}
                      onChange={(e) => setEventCode(e.target.value.toUpperCase())}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 font-bold uppercase"
                    />
                    <button onClick={generateCode} type="button" className="px-2.5 py-1.5 bg-slate-200 hover:bg-slate-300 rounded-lg font-bold">
                      Gerar
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const url = typeof window !== "undefined" ? window.location.href : "";
                        if (url) navigator.clipboard?.writeText(url).catch(() => {});
                      }}
                      className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-bold whitespace-nowrap"
                    >
                      Copiar URL Seguro
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 uppercase text-[11px]">
                      Início da Licença (Dia &amp; Hora)
                    </label>
                    <input
                      type="datetime-local"
                      value={validFromStr}
                      onChange={(e) => {
                        setValidFromStr(e.target.value);
                        setDateError("");
                      }}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 uppercase text-[11px]">
                      Fim da Licença (Dia &amp; Hora)
                    </label>
                    <input
                      type="datetime-local"
                      value={validUntilStr}
                      onChange={(e) => {
                        setValidUntilStr(e.target.value);
                        setDateError("");
                      }}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-slate-900"
                    />
                  </div>
                </div>
                {dateError && (
                  <p className="text-[11px] text-red-600 font-bold">{dateError}</p>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 uppercase text-[11px]">
                      N.º de Cockpits Observadores Ativos (1 a 5)
                    </label>
                    <select
                      value={activeObserversCount}
                      onChange={(e) => setActiveObserversCount(Number(e.target.value))}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
                    >
                      {[1, 2, 3, 4, 5].map((n) => (
                        <option key={n} value={n}>
                          {n} {n === 1 ? "Observador" : "Observadores"}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1 uppercase text-[11px]">PIN do Formador neste Evento</label>
                    <input
                      value={trainerPin}
                      onChange={(e) => setTrainerPin(e.target.value)}
                      className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2"
                    />
                  </div>
                </div>

                <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
                  <label className="flex items-center gap-2 font-bold text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={partPinReq}
                      onChange={(e) => setPartPinReq(e.target.checked)}
                    />
                    <span>Exigir PIN adicional aos Participantes</span>
                  </label>
                  {partPinReq && (
                    <input
                      value={partPin}
                      onChange={(e) => setPartPin(e.target.value)}
                      placeholder="PIN para Participantes"
                      className="w-full bg-white border border-slate-300 rounded-lg px-3 py-1.5"
                    />
                  )}
                </div>

                <div className="flex flex-wrap justify-between gap-2 pt-2 border-t border-slate-200">
                  <button onClick={handleLockNow} className="px-3 py-2 bg-red-100 hover:bg-red-200 text-red-700 rounded-lg font-bold">
                    Encerrar Evento
                  </button>
                  <div className="flex gap-2">
                    <button onClick={handleCreateNewEvent} className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg font-bold">
                      + Criar Novo Evento
                    </button>
                    <button onClick={handleSaveEvent} className="px-4 py-2 bg-sky-600 hover:bg-sky-500 text-white rounded-lg font-bold">
                      Guardar &amp; Aplicar
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-4 text-xs font-mono">
                <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl space-y-2">
                  <div className="font-bold text-emerald-900 uppercase text-[11px]">PIN Mestre do Administrador</div>
                  <div className="flex gap-2">
                    <input
                      type="password"
                      value={adminPin}
                      onChange={(e) => setAdminPin(e.target.value)}
                      className="flex-1 bg-white border border-emerald-300 rounded-lg px-3 py-1.5"
                    />
                    <button onClick={handleSaveAdminPin} className="px-3 py-1.5 bg-emerald-700 text-white rounded-lg font-bold">
                      Atualizar PIN
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <div className="font-bold text-slate-700 uppercase text-[11px]">Acessos de Formadores</div>
                  <div className="flex gap-2">
                    <input
                      value={newTrainerName}
                      onChange={(e) => setNewTrainerName(e.target.value)}
                      placeholder="Nome do Formador"
                      className="flex-1 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5 font-sans"
                    />
                    <input
                      value={newTrainerPin}
                      onChange={(e) => setNewTrainerPin(e.target.value)}
                      placeholder="PIN"
                      className="w-24 bg-slate-50 border border-slate-300 rounded-lg px-3 py-1.5"
                    />
                    <button onClick={handleAddTrainer} className="px-3 py-1.5 bg-slate-900 text-white rounded-lg font-bold flex items-center gap-1">
                      <Plus className="w-3.5 h-3.5" />
                      <span>Criar</span>
                    </button>
                  </div>

                  <div className="space-y-1.5 pt-1">
                    {state.registry.trainers.map((t) => (
                      <div key={t.id} className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg flex justify-between items-center">
                        <div>
                          <span className="font-bold text-slate-900 font-sans">{t.name}</span>
                          <span className="ml-2 text-slate-500">PIN: {t.pin}</span>
                        </div>
                        <button onClick={() => handleRemoveTrainer(t.id)} className="text-slate-400 hover:text-red-600 p-1">
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {isExpired && (
        <div className="fixed inset-0 bg-slate-950/95 backdrop-blur-lg z-[60] flex items-center justify-center p-6 text-center text-white">
          <div className="max-w-md w-full space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400 mx-auto">
              <Clock className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-2xl font-bold">Sessão de Formação Concluída</h2>
              <p className="text-sm text-slate-400 mt-2">
                A licença temporal deste workshop terminou ou o evento foi encerrado pelo Administrador.
              </p>
            </div>
            <button onClick={unlockExpired} className="text-xs text-slate-400 hover:text-white underline font-mono">
              Desbloquear com PIN de Administrador
            </button>
          </div>
        </div>
      )}
    </>
  );
}
