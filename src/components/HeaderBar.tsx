"use client";

import React, { useEffect, useState } from "react";
import { Compass, HelpCircle, Lock, LogOut, Star, Trophy, Volume2, VolumeX } from "lucide-react";
import { POSTOS_OPTIONS } from "@/data/catalog";
import { AudioEngine } from "@/lib/audioEngine";
import { LeanLabState, PostoId } from "@/types/lean-lab";

function getPostoIconUrl(p: PostoId): string | null {
  if (p === "cliente_1" || p === "cliente_2") return "/onboarding/icons/clientes.jpg";
  if (p === "loja") return "/onboarding/icons/loja.jpg";
  if (p === "cafetaria") return "/onboarding/icons/cafetaria.jpg";
  if (p === "pizzaria") return "/onboarding/icons/pizzaria.jpg";
  if (p === "armazem") return "/onboarding/icons/armazem.jpg";
  if (p === "entreposto") return "/onboarding/icons/entreposto.jpg";
  if (p === "administrativo") return "/onboarding/icons/administrativo.jpg";
  if (p === "fabrica") return "/onboarding/icons/fabrica.jpg";
  if (
    p === "observador_1" ||
    p === "observador_2" ||
    p === "observador_3" ||
    p === "observador_4" ||
    p === "observador_5"
  ) {
    return "/onboarding/icons/observadores.jpg";
  }
  if (p === "facilitador") return "/onboarding/icons/facilitador.jpg";
  if (p === "onboarding") return "/onboarding/icons/onboarding.jpg";
  if (p === "avaliacao") return "/onboarding/icons/avaliacao.jpg";
  if (p === "gestao_licencas") return "/onboarding/icons/gestao_licencas.jpg";
  if (p === "ranking_global") return "/onboarding/icons/ranking_global.jpg";
  return null;
}

interface HeaderBarProps {
  state: LeanLabState;
  onSwitchPosto: (p: PostoId) => void;
  onOpenLicense: () => void;
  onToggleOnboarding: () => void;
  onToggleRanking: () => void;
  onToggleEvaluation: () => void;
  onStartTour: () => void;
  onboardingOpen: boolean;
  rankingOpen: boolean;
  evaluationOpen: boolean;
  onLogout: () => void;
}

export function HeaderBar({
  state,
  onSwitchPosto,
  onOpenLicense,
  onToggleOnboarding,
  onToggleRanking,
  onToggleEvaluation,
  onStartTour,
  onboardingOpen,
  rankingOpen,
  evaluationOpen,
  onLogout,
}: HeaderBarProps) {
  const [mounted, setMounted] = useState(false);
  const [muted, setMuted] = useState(false);
  useEffect(() => setMounted(true), []);

  const handleToggleSound = () => {
    const nextMuted = !muted;
    AudioEngine.muted = nextMuted;
    setMuted(nextMuted);
    if (!nextMuted) {
      AudioEngine.unlock();
      AudioEngine.playTimerBeep();
    }
  };

  const mins = String(Math.floor(state.timerSeconds / 60)).padStart(2, "0");
  const secs = String(state.timerSeconds % 60).padStart(2, "0");

  const diffMs = mounted ? Math.max(0, state.session.validUntil - Date.now()) : 4 * 3600000;
  const hrs = Math.floor(diffMs / 3600000);
  const lMins = Math.floor((diffMs % 3600000) / 60000);
  const licenseText =
    mounted && (state.session.isLocked || diffMs <= 0)
      ? "Expirada"
      : hrs > 24
      ? `${Math.floor(hrs / 24)}d ${hrs % 24}h`
      : `${String(hrs).padStart(2, "0")}h ${String(lMins).padStart(2, "0")}m`;

  const currentShort =
    POSTOS_OPTIONS.find((o) => o.value === state.session.assignedPosto)?.short ||
    state.session.assignedPosto;

  const isAdmin = state.session.role === "admin";
  const canSwitchStations = state.session.role === "admin" || state.session.role === "trainer";
  const activeEvt = state.registry.events.find(
    (e) => e.eventCode.toUpperCase() === state.session.eventCode.toUpperCase()
  );
  const maxObs = activeEvt?.activeObserversCount ?? 5;

  const visiblePostos = POSTOS_OPTIONS.filter((opt) => {
    if (opt.value === "gestao_licencas" && !isAdmin) return false;
    if (opt.value.startsWith("observador_")) {
      const n = Number(opt.value.replace("observador_", ""));
      return n <= maxObs;
    }
    return true;
  });

  const activeCockpitForIcon: PostoId = onboardingOpen
    ? "onboarding"
    : rankingOpen
    ? "ranking_global"
    : evaluationOpen
    ? "avaliacao"
    : state.session.assignedPosto;
  const activeIconUrl = getPostoIconUrl(activeCockpitForIcon);

  return (
    <header
      data-component="Cabeçalho Global"
      className="bg-white/95 backdrop-blur-md border-b border-slate-200/80 sticky top-0 z-40 pl-4 md:pl-8 pr-2 md:pr-3 pt-1.5 pb-2 flex items-start justify-between gap-3"
    >
      <div className="flex-1 min-w-0 flex flex-wrap items-center justify-between gap-x-4 gap-y-2.5 pt-1">
      <div className="flex items-center gap-3 md:gap-4 flex-wrap">
        {/* Logótipo Oficial Inprooval® */}
        <div className="flex items-center gap-2.5">
          <svg viewBox="14 26 262 46" className="h-6 sm:h-7 w-auto" aria-label="Inprooval">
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
          <span className="text-xs sm:text-sm font-sans font-semibold text-sky-600 tracking-tight pl-2.5 border-l border-slate-200">
            Supermarket Play
          </span>
        </div>

        <div className="h-5 w-px bg-slate-200 hidden sm:block" />

        {canSwitchStations ? (
          <div className="flex items-center gap-2">
            <label htmlFor="postoSelector" className="text-xs font-mono font-bold text-slate-500 uppercase">
              Posto:
            </label>
            <select
              id="postoSelector"
              value={state.session.assignedPosto}
              onChange={(e) => onSwitchPosto(e.target.value as PostoId)}
              className="bg-slate-100 border border-slate-200 text-slate-900 text-xs font-mono font-bold rounded-lg px-3 py-1.5 focus:outline-none focus:ring-2 focus:ring-sky-500"
            >
              {visiblePostos.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>
        ) : (
          <div className="flex items-center gap-2 bg-sky-50 border border-sky-200 text-sky-900 text-xs font-mono font-bold rounded-lg px-3 py-1.5 shadow-sm">
            <Lock className="w-3.5 h-3.5 text-sky-600" />
            <span>{currentShort}</span>
            <span className="px-2 py-0.5 rounded bg-sky-600 text-white text-[10px]">{state.session.userName}</span>
          </div>
        )}

        {isAdmin ? (
          <button
            onClick={onOpenLicense}
            className="flex items-center gap-2 bg-slate-100 hover:bg-slate-200/80 border border-slate-300 rounded-lg px-2.5 py-1 text-xs font-mono transition-colors"
            title="Gerir Acessos, Licenças e Eventos (Administrador)"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                state.session.isLocked || diffMs <= 0 ? "bg-red-500" : "bg-emerald-500 animate-pulse"
              }`}
            />
            <span className="font-bold text-slate-800">{state.session.eventCode}</span>
            <span className="text-[11px] text-slate-500 hidden md:inline">{licenseText}</span>
          </button>
        ) : (
          <div className="flex items-center gap-2 bg-slate-100 border border-slate-200 rounded-lg px-2.5 py-1 text-xs font-mono">
            <span
              className={`w-2 h-2 rounded-full ${
                state.session.isLocked || diffMs <= 0 ? "bg-red-500" : "bg-emerald-500"
              }`}
            />
            <span className="font-bold text-slate-800">{state.session.eventCode}</span>
            <span className="text-[11px] text-slate-500 hidden md:inline">{licenseText}</span>
          </div>
        )}
      </div>

      {/* Direita: Estado, Ronda, Cronómetro, Som & Terminar Sessão */}
      <div className="flex items-center gap-2.5 text-xs font-mono">
        <div className="hidden lg:flex items-center gap-2 px-3 py-1 bg-slate-100 rounded-full text-slate-600 border border-slate-200">
          <span
            className={`w-2 h-2 rounded-full ${
              state.swarmRunning ? "bg-emerald-500 animate-pulse" : "bg-slate-400"
            }`}
          />
          <span>
            {state.swarmRunning
              ? `Simulação Ativa (${state.simulationSpeed}x)`
              : "Simulação Parada"}
          </span>
        </div>

        <span
          className={`px-2.5 py-1 rounded text-[11px] font-bold ${
            state.round === 1 ? "bg-slate-900 text-white" : "bg-emerald-600 text-white animate-pulse"
          }`}
        >
          RONDA {state.round}
        </span>

        <span className="text-sm font-bold text-black bg-amber-50 px-2.5 py-1 rounded border border-amber-200">
          {mins}:{secs}
        </span>

        {state.session.assignedPosto !== "gestao_licencas" &&
          state.session.assignedPosto !== "facilitador" &&
          state.session.assignedPosto !== "onboarding" &&
          state.session.assignedPosto !== "ranking_global" &&
          state.session.assignedPosto !== "avaliacao" &&
          !onboardingOpen &&
          !rankingOpen &&
          !evaluationOpen && (
            <button
              onClick={onStartTour}
              className="no-print px-2.5 py-1.5 rounded-lg bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 font-bold flex items-center gap-1.5 transition"
              title="Repetir Tour Guiado passo a passo deste cockpit"
            >
              <HelpCircle className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Tour</span>
            </button>
          )}

        <button
          onClick={onToggleEvaluation}
          className={`no-print px-2.5 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition ${
            evaluationOpen || state.session.assignedPosto === "avaliacao"
              ? "bg-violet-600 text-white border-violet-600 shadow-sm"
              : "bg-violet-50 hover:bg-violet-100 text-violet-800 border-violet-200"
          }`}
          title="Avaliar a Formação (1 a 10) ou abrir QR Code"
        >
          <Star className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Avaliar</span>
        </button>

        <button
          onClick={onToggleRanking}
          className={`no-print px-2.5 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition ${
            rankingOpen || state.session.assignedPosto === "ranking_global"
              ? "bg-amber-500 text-white border-amber-500 shadow-sm"
              : "bg-amber-50 hover:bg-amber-100 text-amber-800 border-amber-200"
          }`}
          title="Ver Ranking Global de Empresas Fictícias (Hall of Fame)"
        >
          <Trophy className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Ranking</span>
        </button>

        <button
          onClick={onToggleOnboarding}
          className={`no-print px-2.5 py-1.5 rounded-lg border font-bold flex items-center gap-1.5 transition ${
            onboardingOpen || state.session.assignedPosto === "onboarding"
              ? "bg-sky-600 text-white border-sky-600 shadow-sm"
              : "bg-sky-50 hover:bg-sky-100 text-sky-700 border-sky-200"
          }`}
          title="Abrir Guia Visual Animado dos Postos (Onboarding)"
        >
          <Compass className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Guia Visual</span>
        </button>

        <button
          onClick={handleToggleSound}
          className={`no-print p-1.5 rounded-lg border transition ${
            muted
              ? "bg-slate-100 text-slate-400 border-slate-200"
              : "bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border-emerald-200"
          }`}
          title={muted ? "Ativar Som" : "Som Ativo (Clique para silenciar)"}
        >
          {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
        </button>

        <button
          onClick={onLogout}
          className="no-print px-2.5 py-1.5 rounded-lg bg-slate-100 hover:bg-red-50 text-slate-700 hover:text-red-700 border border-slate-200 hover:border-red-200 font-bold flex items-center gap-1.5 transition"
          title={`Terminar Sessão (${state.session.userName})`}
        >
          <LogOut className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Sair</span>
        </button>
      </div>
      </div>

      {activeIconUrl && (
        <div
          className="w-[68px] h-[68px] sm:w-24 sm:h-24 -mt-0.5 rounded-full overflow-hidden border border-slate-200 bg-white shrink-0 shadow-sm"
          title={currentShort}
        >
          <img
            src={activeIconUrl}
            alt={currentShort}
            className="w-full h-full object-cover scale-[1.45]"
          />
        </div>
      )}
    </header>
  );
}
