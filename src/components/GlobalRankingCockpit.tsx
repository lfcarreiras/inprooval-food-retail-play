"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Trophy,
  Medal,
  TrendingUp,
  RefreshCw,
  Shield,
  Sparkles,
  Award,
  CheckCircle2,
} from "lucide-react";
import { getSupabaseClient } from "@/lib/supabaseClient";
import { LeanLabState } from "@/types/lean-lab";

interface RawLeaderboardRound {
  session_key: string;
  company_name: string;
  round_number: number;
  scenario: string;
  listas_concluidas: number;
  vendas_reais: number;
  vendas_perdidas: number;
  voc?: { verde?: number; amarelo?: number; vermelho?: number };
  mudas?: Record<string, number>;
  cockpitStats?: { cli1?: { ruturas?: number }; cli2?: { ruturas?: number } };
  updated_at: string;
}

interface CompanyRankingEntry {
  sessionKey: string;
  companyName: string;
  r1?: {
    vendasReais: number;
    vendasPerdidas: number;
    listas: number;
    verdePct: number;
    mudas: number;
    ruturas: number;
  };
  r2?: {
    vendasReais: number;
    vendasPerdidas: number;
    listas: number;
    verdePct: number;
    mudas: number;
    ruturas: number;
  };
  bestVendas: number;
  bestVerdePct: number;
  deltaVendasPct: number;
  score: number;
  isCurrentSession: boolean;
  updatedAt: string;
}

function calcVerdePct(voc?: { verde?: number; amarelo?: number; vermelho?: number }): number {
  if (!voc) return 100;
  const g = voc.verde || 0;
  const a = voc.amarelo || 0;
  const r = voc.vermelho || 0;
  const tot = g + a + r;
  return tot > 0 ? Math.round((g / tot) * 100) : 100;
}

function calcMudas(mudas?: Record<string, number>): number {
  if (!mudas) return 0;
  return Object.values(mudas).reduce((acc, v) => acc + (Number(v) || 0), 0);
}

function computeLeanScore(
  r2?: CompanyRankingEntry["r2"],
  r1?: CompanyRankingEntry["r1"]
): number {
  const ref = r2 || r1;
  if (!ref) return 0;
  // Max potential ~308,000 EUR across 20 lists
  const salesScore = Math.min(450, Math.round((ref.vendasReais / 308000) * 450));
  const listScore = Math.min(200, Math.round((ref.listas / 20) * 200));
  const vocScore = Math.round((ref.verdePct / 100) * 250);
  const wastePenalty = Math.min(100, ref.ruturas * 5 + ref.mudas * 2);
  const improvementBonus = r1 && r2 && r2.vendasReais > r1.vendasReais ? 100 : 0;
  return Math.max(0, salesScore + listScore + vocScore + improvementBonus - wastePenalty);
}

export function GlobalRankingCockpit({ state }: { state: LeanLabState }) {
  const [entries, setEntries] = useState<CompanyRankingEntry[]>([]);
  const [loading, setLoading] = useState(false);
  const [sortBy, setSortBy] = useState<"score" | "vendas" | "evolucao">("score");

  const loadLeaderboard = useCallback(async () => {
    setLoading(true);
    let rawRows: RawLeaderboardRound[] = [];

    const supabase = getSupabaseClient();
    if (supabase) {
      try {
        const { data, error } = await supabase.rpc("rp_get_global_leaderboard");
        if (!error && data && Array.isArray((data as { entries?: unknown }).entries)) {
          rawRows = (data as { entries: RawLeaderboardRound[] }).entries;
        }
      } catch {
        // fallback to current session
      }
    }

    // Group by session_key + company_name (never exposing real client_name)
    const grouped = new Map<string, CompanyRankingEntry>();

    rawRows.forEach((row) => {
      const key = row.session_key || row.company_name;
      const existing = grouped.get(key) || {
        sessionKey: key,
        companyName: row.company_name || "Equipa Anónima",
        bestVendas: 0,
        bestVerdePct: 0,
        deltaVendasPct: 0,
        score: 0,
        isCurrentSession:
          Boolean(state.companyName) &&
          row.company_name.trim().toLowerCase() === state.companyName.trim().toLowerCase(),
        updatedAt: row.updated_at,
      };

      const roundData = {
        vendasReais: Number(row.vendas_reais) || 0,
        vendasPerdidas: Number(row.vendas_perdidas) || 0,
        listas: Number(row.listas_concluidas) || 0,
        verdePct: calcVerdePct(row.voc),
        mudas: calcMudas(row.mudas),
        ruturas:
          (row.cockpitStats?.cli1?.ruturas || 0) + (row.cockpitStats?.cli2?.ruturas || 0),
      };

      if (row.round_number === 1) existing.r1 = roundData;
      if (row.round_number === 2) existing.r2 = roundData;
      if (new Date(row.updated_at).getTime() > new Date(existing.updatedAt).getTime()) {
        existing.updatedAt = row.updated_at;
      }
      grouped.set(key, existing);
    });

    // Ensure current live session appears if it has progress and wasn't returned yet
    const currentName = state.companyName?.trim();
    if (
      currentName &&
      (state.listasConcluidas > 0 || state.vendasReais > 0) &&
      ![...grouped.values()].some((e) => e.isCurrentSession)
    ) {
      const liveEntry: CompanyRankingEntry = {
        sessionKey: "current-live",
        companyName: currentName,
        bestVendas: state.vendasReais,
        bestVerdePct: calcVerdePct(state.voc),
        deltaVendasPct: 0,
        score: 0,
        isCurrentSession: true,
        updatedAt: new Date().toISOString(),
      };
      const liveRound = {
        vendasReais: state.vendasReais,
        vendasPerdidas: state.vendasPerdidas,
        listas: state.listasConcluidas,
        verdePct: calcVerdePct(state.voc),
        mudas: Object.values(state.mudas).reduce((a, b) => a + b, 0),
        ruturas: state.cockpitStats.cli1.ruturas + state.cockpitStats.cli2.ruturas,
      };
      if (state.round === 1) liveEntry.r1 = liveRound;
      else liveEntry.r2 = liveRound;
      grouped.set("current-live", liveEntry);
    }

    const computed = [...grouped.values()].map((item) => {
      const bestVendas = Math.max(item.r1?.vendasReais || 0, item.r2?.vendasReais || 0);
      const bestVerdePct = item.r2 ? item.r2.verdePct : item.r1?.verdePct || 0;
      const deltaVendasPct =
        item.r1 && item.r1.vendasReais > 0 && item.r2
          ? Math.round(((item.r2.vendasReais - item.r1.vendasReais) / item.r1.vendasReais) * 100)
          : 0;
      return {
        ...item,
        bestVendas,
        bestVerdePct,
        deltaVendasPct,
        score: computeLeanScore(item.r2, item.r1),
      };
    });

    setEntries(computed);
    setLoading(false);
  }, [state.companyName, state.listasConcluidas, state.vendasReais, state.vendasPerdidas, state.voc, state.mudas, state.cockpitStats, state.round]);

  useEffect(() => {
    loadLeaderboard();
  }, [loadLeaderboard]);

  const sorted = useMemo(() => {
    const arr = [...entries];
    if (sortBy === "vendas") arr.sort((a, b) => b.bestVendas - a.bestVendas);
    else if (sortBy === "evolucao") arr.sort((a, b) => b.deltaVendasPct - a.deltaVendasPct);
    else arr.sort((a, b) => b.score - a.score || b.bestVendas - a.bestVendas);
    return arr;
  }, [entries, sortBy]);

  const top3 = sorted.slice(0, 3);

  return (
    <section data-component="Ranking Global Empresas Fictícias" className="space-y-4">
      {/* Header */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold text-amber-600 uppercase tracking-wider">
            <Trophy className="w-3.5 h-3.5" />
            <span>Hall of Fame · Gamificação Inter-Workshops</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-heading font-bold text-slate-900 tracking-tight">
            Ranking Global de Empresas Fictícias
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
            <span>
              Resultados comparados apenas pelo nome fictício escolhido em cada workshop — a empresa real nunca é divulgada.
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-mono">
            <button
              type="button"
              onClick={() => setSortBy("score")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                sortBy === "score" ? "bg-white text-slate-900 font-bold shadow-sm" : "text-slate-500"
              }`}
            >
              Score Lean
            </button>
            <button
              type="button"
              onClick={() => setSortBy("vendas")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                sortBy === "vendas" ? "bg-white text-slate-900 font-bold shadow-sm" : "text-slate-500"
              }`}
            >
              Vendas (€)
            </button>
            <button
              type="button"
              onClick={() => setSortBy("evolucao")}
              className={`px-3 py-1.5 rounded-lg transition-colors ${
                sortBy === "evolucao" ? "bg-white text-slate-900 font-bold shadow-sm" : "text-slate-500"
              }`}
            >
              Evolução R1→R2
            </button>
          </div>

          <button
            type="button"
            onClick={loadLeaderboard}
            disabled={loading}
            className="px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 text-xs font-mono font-bold inline-flex items-center gap-1.5"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? "animate-spin" : ""}`} />
            <span>Atualizar</span>
          </button>
        </div>
      </div>

      {/* Top 3 Podium */}
      {top3.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {top3.map((entry, idx) => {
            const medalColors = [
              "border-amber-300 bg-gradient-to-br from-amber-50 to-white",
              "border-slate-300 bg-gradient-to-br from-slate-50 to-white",
              "border-orange-200 bg-gradient-to-br from-orange-50/60 to-white",
            ];
            const badgeText = ["1.º Lugar", "2.º Lugar", "3.º Lugar"];
            return (
              <div
                key={entry.sessionKey}
                className={`rounded-2xl border p-4 shadow-sm space-y-2.5 ${medalColors[idx]}`}
              >
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-slate-800">
                    <Medal
                      className={`w-4 h-4 ${
                        idx === 0 ? "text-amber-500" : idx === 1 ? "text-slate-500" : "text-orange-500"
                      }`}
                    />
                    <span>{badgeText[idx]}</span>
                  </span>
                  {entry.isCurrentSession && (
                    <span className="px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-mono font-bold">
                      A Sua Equipa
                    </span>
                  )}
                </div>

                <div>
                  <div className="text-lg font-heading font-bold text-slate-900 truncate">
                    {entry.companyName}
                  </div>
                  <div className="text-xs font-mono text-slate-500">
                    Score Global: <strong className="text-slate-900">{entry.score} pts</strong>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-2 pt-2 border-t border-slate-200/70 font-mono text-[11px]">
                  <div>
                    <div className="text-[10px] text-slate-400">Vendas</div>
                    <div className="font-bold text-emerald-700">
                      {entry.bestVendas.toLocaleString("pt-PT")} €
                    </div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">VoC Verde</div>
                    <div className="font-bold text-sky-700">{entry.bestVerdePct}%</div>
                  </div>
                  <div>
                    <div className="text-[10px] text-slate-400">R1 → R2</div>
                    <div className="font-bold text-slate-900">
                      {entry.deltaVendasPct > 0 ? `+${entry.deltaVendasPct}%` : `${entry.deltaVendasPct}%`}
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Full Leaderboard Table */}
      <div className="kpi-card p-4 space-y-3 overflow-x-auto">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
            <Award className="w-4 h-4 text-sky-600" />
            <span>Tabela Classificativa Global ({sorted.length} equipas)</span>
          </h2>
          <span className="text-[11px] font-mono text-slate-400">
            Score máx.: 1.000 pts (Vendas + Listas + VoC + Evolução − Desperdícios)
          </span>
        </div>

        {sorted.length === 0 ? (
          <div className="py-10 text-center space-y-2 text-slate-500">
            <Sparkles className="w-6 h-6 mx-auto text-sky-500" />
            <p className="text-sm font-medium">
              Ainda não existem rondas concluídas no Ranking Global.
            </p>
            <p className="text-xs">
              Defina o nome fictício da empresa na Torre de Controlo e execute as Rondas 1 e 2 para entrar na tabela!
            </p>
          </div>
        ) : (
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                <th className="py-2 pr-3">#</th>
                <th className="py-2 pr-3">Empresa Fictícia</th>
                <th className="py-2 pr-3">Score</th>
                <th className="py-2 pr-3">Ronda 1 (Vendas / Listas)</th>
                <th className="py-2 pr-3">Ronda 2 (Vendas / Listas)</th>
                <th className="py-2 pr-3">Evolução</th>
                <th className="py-2 pr-3">VoC Verde</th>
                <th className="py-2 text-right">Desperdícios</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sorted.map((entry, idx) => {
                const mudasRef = entry.r2 ? entry.r2.mudas : entry.r1?.mudas || 0;
                const ruturasRef = entry.r2 ? entry.r2.ruturas : entry.r1?.ruturas || 0;
                return (
                  <tr
                    key={entry.sessionKey}
                    className={
                      entry.isCurrentSession
                        ? "bg-sky-50/80 font-medium"
                        : "hover:bg-slate-50/70"
                    }
                  >
                    <td className="py-2.5 pr-3 font-mono font-bold text-slate-700">
                      {idx + 1}º
                    </td>
                    <td className="py-2.5 pr-3">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">{entry.companyName}</span>
                        {entry.isCurrentSession && (
                          <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-sky-600 text-white text-[10px] font-mono">
                            <CheckCircle2 className="w-2.5 h-2.5" />
                            <span>Atual</span>
                          </span>
                        )}
                      </div>
                    </td>
                    <td className="py-2.5 pr-3 font-mono font-bold text-slate-900">
                      {entry.score} pts
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-slate-600">
                      {entry.r1
                        ? `${entry.r1.vendasReais.toLocaleString("pt-PT")} € · ${entry.r1.listas}/20`
                        : "—"}
                    </td>
                    <td className="py-2.5 pr-3 font-mono text-emerald-700 font-semibold">
                      {entry.r2
                        ? `${entry.r2.vendasReais.toLocaleString("pt-PT")} € · ${entry.r2.listas}/20`
                        : "—"}
                    </td>
                    <td className="py-2.5 pr-3 font-mono">
                      {entry.r1 && entry.r2 ? (
                        <span
                          className={`inline-flex items-center gap-1 font-bold ${
                            entry.deltaVendasPct >= 0 ? "text-emerald-600" : "text-red-600"
                          }`}
                        >
                          <TrendingUp className="w-3 h-3" />
                          <span>
                            {entry.deltaVendasPct >= 0
                              ? `+${entry.deltaVendasPct}%`
                              : `${entry.deltaVendasPct}%`}
                          </span>
                        </span>
                      ) : (
                        "—"
                      )}
                    </td>
                    <td className="py-2.5 pr-3 font-mono font-bold text-sky-700">
                      {entry.bestVerdePct}%
                    </td>
                    <td className="py-2.5 text-right font-mono text-amber-700">
                      {mudasRef} mudas · {ruturasRef} faltas
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}
