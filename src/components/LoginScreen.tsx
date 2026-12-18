"use client";

import React, { useState } from "react";
import { ShieldCheck, Users, UserCheck, Lock, ArrowRight, AlertCircle, Eye, EyeOff } from "lucide-react";
import { POSTOS_OPTIONS } from "@/data/catalog";
import { ThreeCockpitArtifact } from "@/components/ThreeCockpitArtifact";
import { LeanLabState, PostoId, UserRole } from "@/types/lean-lab";

interface LoginScreenProps {
  state: LeanLabState;
  onLoginAdmin: (pin: string) => Promise<{ ok: boolean; error?: string }>;
  onLoginTrainer: (eventCode: string, pin: string) => Promise<{ ok: boolean; error?: string }>;
  onLoginParticipant: (
    eventCode: string,
    posto: PostoId,
    name: string,
    pin?: string
  ) => Promise<{ ok: boolean; error?: string }>;
}

export function LoginScreen({
  state,
  onLoginAdmin,
  onLoginTrainer,
  onLoginParticipant,
}: LoginScreenProps) {
  const [roleTab, setRoleTab] = useState<UserRole>("participant");
  const [eventCode, setEventCode] = useState("");
  const [pin, setPin] = useState("");
  const [showPin, setShowPin] = useState(false);
  const [selectedPosto, setSelectedPosto] = useState<PostoId>("cliente_1");
  const [participantName, setParticipantName] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const activeEvt = state.registry.events.find(
    (e) => e.eventCode.toUpperCase() === eventCode.trim().toUpperCase()
  );
  const maxObs = activeEvt?.activeObserversCount ?? 5;

  const participantPostos = POSTOS_OPTIONS.filter((o) => {
    if (o.value === "facilitador") return false;
    if (o.value.startsWith("observador_")) {
      const n = Number(o.value.replace("observador_", ""));
      return n <= maxObs;
    }
    return true;
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (roleTab === "admin") {
        const res = await onLoginAdmin(pin);
        if (!res.ok) setError(res.error || "Credenciais inválidas.");
      } else if (roleTab === "trainer") {
        const res = await onLoginTrainer(eventCode, pin);
        if (!res.ok) setError(res.error || "Credenciais inválidas.");
      } else {
        const res = await onLoginParticipant(eventCode, selectedPosto, participantName, pin);
        if (!res.ok) setError(res.error || "Não foi possível entrar no evento.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-white relative flex flex-col justify-center items-center px-4 py-8 overflow-y-auto">
      <div
        className="fixed inset-0 opacity-35 pointer-events-none"
        style={{
          backgroundImage:
            "radial-gradient(#cbd5e1 1px, transparent 1px)",
          backgroundSize: "28px 28px",
        }}
      />

      {/* Artefacto 3D Three.js em marca de água no fundo */}
      <ThreeCockpitArtifact
        variant="control"
        activity={0.35}
        watermark
        className="fixed inset-0 w-screen h-screen opacity-55 z-0"
      />

      <div className="relative z-10 w-full max-w-md bg-white/90 backdrop-blur-md rounded-3xl shadow-xl border border-slate-200/90 overflow-hidden">
        {/* Cabeçalho Claro Editorial (Identidade inprooval.pt) */}
        <div className="bg-[#fafafb]/90 text-slate-900 py-5 px-6 border-b border-slate-200">
          <div className="inline-flex items-center gap-2 mb-2">
            <svg viewBox="14 26 262 46" className="h-5 w-auto" aria-label="Inprooval">
              <rect x="20" y="32" width="5.5" height="34" fill="#0F172A" />
              <path d="M 31.5 66 L 31.5 32 L 37 32 L 52 56.5 L 52 32 L 57.5 32 L 57.5 66 L 52 66 L 37 41.5 L 37 66 Z" fill="#0F172A" />
              <path d="M 63.5 66 L 63.5 32 L 77.5 32 C 84 32, 87.5 35.5, 87.5 42.5 C 87.5 49.5, 84 53, 77.5 53 L 69 53 L 69 66 Z M 69 47.5 L 77 47.5 C 80.5 47.5, 82 45.5, 82 42.5 C 82 39.5, 80.5 37.5, 77 37.5 L 69 37.5 Z" fill="#0F172A" />
              <path d="M 93.5 66 L 93.5 32 L 107.5 32 C 114 32, 118 35.5, 118 42.5 C 118 47, 115 50.5, 110 51.5 L 119.5 66 L 113 66 L 104.5 53.5 L 99 53.5 L 99 66 Z M 99 48 L 107 48 C 110.5 48, 112.5 46, 112.5 42.5 C 112.5 39, 110.5 37.5, 107 37.5 L 99 37.5 Z" fill="#0F172A" />
              <g transform="translate(150.5, 49)">
                <circle cx="-8" cy="0" r="17" fill="none" stroke="#0F172A" strokeWidth="3.8" />
                <circle cx="8" cy="0" r="17" fill="none" stroke="#0EA5E9" strokeWidth="3.8" />
                <circle cx="0" cy="0" r="3.2" fill="#10B981" />
              </g>
              <path d="M 181.5 32 L 187.5 32 L 195 66 L 202.5 32 L 208.5 32 L 198 66 L 192 66 Z" fill="#0F172A" />
              <path d="M 214.5 66 L 225 32 L 231 32 L 241.5 66 L 235.5 66 L 233 58 L 223 58 L 220.5 66 Z M 224.5 53 L 231.5 53 L 228 41.5 Z" fill="#0F172A" />
              <path d="M 247.5 32 L 253 32 L 253 60.5 L 269.5 60.5 L 269.5 66 L 247.5 66 Z" fill="#0F172A" />
            </svg>
            <span className="text-xs font-mono font-bold text-sky-600 pl-2 border-l border-slate-300">
              Supermarket Play
            </span>
          </div>
          <h1 className="text-2xl title-editorial text-slate-900">Portal de Acesso</h1>
          <p className="text-xs text-slate-500 font-mono mt-0.5">
            Selecione o seu perfil
          </p>
        </div>

        {/* Seletor de Perfil (Participante / Formador / Administrador) */}
        <div className="grid grid-cols-3 border-b border-slate-200 bg-slate-50 text-xs font-mono font-bold">
          <button
            type="button"
            onClick={() => {
              setRoleTab("participant");
              setError("");
              setPin("");
            }}
            className={`py-3 flex flex-col items-center gap-1 border-b-2 transition ${
              roleTab === "participant"
                ? "border-sky-600 text-sky-700 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <Users className="w-4 h-4" />
            <span>Participante</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRoleTab("trainer");
              setError("");
              setPin("");
            }}
            className={`py-3 flex flex-col items-center gap-1 border-b-2 transition ${
              roleTab === "trainer"
                ? "border-sky-600 text-sky-700 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <UserCheck className="w-4 h-4" />
            <span>Formador</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setRoleTab("admin");
              setError("");
              setPin("");
            }}
            className={`py-3 flex flex-col items-center gap-1 border-b-2 transition ${
              roleTab === "admin"
                ? "border-sky-600 text-sky-700 bg-white"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <ShieldCheck className="w-4 h-4" />
            <span>Administrador</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-4">
          {roleTab !== "admin" && (
            <div>
              <label className="block text-[11px] font-mono font-bold text-slate-600 uppercase mb-1">
                Código do Evento
              </label>
              <input
                type="text"
                value={eventCode}
                onChange={(e) => setEventCode(e.target.value.toUpperCase())}
                className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono font-bold uppercase focus:ring-2 focus:ring-sky-500 focus:outline-none"
                required
              />
            </div>
          )}

          {roleTab === "participant" && (
            <>
              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-600 uppercase mb-1">
                  O Seu Posto / Papel no Jogo
                </label>
                <select
                  value={selectedPosto}
                  onChange={(e) => setSelectedPosto(e.target.value as PostoId)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-xs font-mono font-bold text-slate-900 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                >
                  {participantPostos.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-600 uppercase mb-1">
                  Nickname do Participante
                </label>
                <input
                  type="text"
                  value={participantName}
                  onChange={(e) => setParticipantName(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  required
                />
              </div>
              {activeEvt?.participantPinRequired && (
                <div>
                  <label className="block text-[11px] font-mono font-bold text-slate-600 uppercase mb-1">
                    PIN de Participante
                  </label>
                  <input
                    type="password"
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    placeholder="Introduza o PIN fornecido"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-3.5 py-2.5 text-sm font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    required
                  />
                </div>
              )}
              <div className="p-3 bg-sky-50 border border-sky-200 rounded-xl text-[11px] text-sky-900">
                Acesso estritamente confinado ao cockpit selecionado.
              </div>
            </>
          )}

          {roleTab === "trainer" && (
            <>
              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-600 uppercase mb-1">
                  PIN
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPin ? "text" : "password"}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-10 py-2.5 text-sm font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] text-slate-700">
                Acesso completo à <strong>Torre de Controlo</strong> e a todos os cockpits da sessão.
              </div>
            </>
          )}

          {roleTab === "admin" && (
            <>
              <div>
                <label className="block text-[11px] font-mono font-bold text-slate-600 uppercase mb-1">
                  PIN
                </label>
                <div className="relative">
                  <Lock className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type={showPin ? "text" : "password"}
                    value={pin}
                    onChange={(e) => setPin(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl pl-9 pr-10 py-2.5 text-sm font-mono focus:ring-2 focus:ring-sky-500 focus:outline-none"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPin((v) => !v)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                  >
                    {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>
              <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-[11px] text-emerald-900">
                Acesso exclusivo de Administrador: criação de eventos, licenças temporais, acessos de Formadores e supervisão total.
              </div>
            </>
          )}

          {error && (
            <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-bold flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <button
            type="submit"
            className="w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-mono font-bold uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition"
          >
            <span>Entrar no Cockpit</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </form>

        <div className="bg-slate-50 border-t border-slate-200 px-6 py-3 flex justify-between items-center text-[11px] font-mono text-slate-500">
          <span>Inprooval® Supermarket Play</span>
          <span className="text-sky-600 font-bold">inprooval.pt</span>
        </div>
      </div>
    </div>
  );
}
