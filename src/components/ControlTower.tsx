"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  LayoutGrid,
  Lock,
  Maximize2,
  Minimize2,
  Play,
  Pause,
  Printer,
  RotateCcw,
  ArrowRight,
  Lightbulb,
  SlidersHorizontal,
} from "lucide-react";
import {
  ResponsiveContainer,
  ComposedChart,
  Line,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  LineChart,
} from "recharts";
import { QUESTOES_REFLEXAO } from "@/data/catalog";
import { EndToEndFlowDiagram } from "@/components/OnboardingCockpit";
import { LeanLabState, ScenarioType } from "@/types/lean-lab";

interface ControlTowerProps {
  state: LeanLabState;
  actions: {
    setScenario: (s: ScenarioType) => void;
    setCompanyName: (name: string) => void;
    setSimulationSpeed: (speed: number) => void;
    toggleAgentSwarm: () => void;
    toggleRoundMode: () => void;
    toggleTimer: () => void;
    resetSimulation: () => void;
    toggleSwarmPanel: () => void;
    clearLogs: () => void;
    setReflection: (k: "q1" | "q2" | "q3" | "q4", v: string) => void;
    openLicenseModal: () => void;
  };
}

type CTScreenId = "fluxo" | "kpis" | "graficos" | "postos" | "diario";

const CT_SCREENS: { id: CTScreenId; label: string; short: string }[] = [
  { id: "fluxo", label: "1. Fluxo Live & Gargalos", short: "Fluxo Live" },
  { id: "kpis", label: "2. KPIs & GQCDM", short: "KPIs & GQCDM" },
  { id: "graficos", label: "3. Evolução Minuto a Minuto", short: "Evolução" },
  { id: "postos", label: "4. Postos & Enxame", short: "Postos" },
  { id: "diario", label: "5. Fluxos Centrais, Logs & Reunião", short: "Logs & Reunião" },
];

export function ControlTower({ state, actions }: ControlTowerProps) {
  const [tableFilter, setTableFilter] = useState<"all" | "frente" | "logistica" | "fabrico">("all");
  const [openHints, setOpenHints] = useState<Record<string, boolean>>({});
  const [viewMode, setViewMode] = useState<"carousel" | "mosaic">("carousel");
  const [activeScreen, setActiveScreen] = useState<CTScreenId>("fluxo");
  const [isFrozen, setIsFrozen] = useState<boolean>(true);
  const [carouselSec, setCarouselSec] = useState<10 | 15 | 30>(15);
  const [isFullscreen, setIsFullscreen] = useState<boolean>(false);
  const [isProjected, setIsProjected] = useState<boolean>(false);
  const towerRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const s = params.get("ctScreen") as CTScreenId | null;
    const m = params.get("ctMode");
    if (s && CT_SCREENS.some((x) => x.id === s)) {
      setActiveScreen(s);
      setIsFrozen(true);
      setIsProjected(true);
    }
    if (m === "mosaic") {
      setViewMode("mosaic");
      setIsProjected(true);
    }
  }, []);

  useEffect(() => {
    if (viewMode !== "carousel" || isFrozen) return;
    const id = setInterval(() => {
      setActiveScreen((prev) => {
        const idx = CT_SCREENS.findIndex((s) => s.id === prev);
        return CT_SCREENS[(idx + 1) % CT_SCREENS.length].id;
      });
    }, carouselSec * 1000);
    return () => clearInterval(id);
  }, [viewMode, isFrozen, carouselSec]);

  useEffect(() => {
    const onFs = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener("fullscreenchange", onFs);
    return () => document.removeEventListener("fullscreenchange", onFs);
  }, []);

  const toggleFullscreen = () => {
    if (typeof document === "undefined") return;
    if (!document.fullscreenElement) {
      towerRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const openProjectedWindow = () => {
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    url.searchParams.set("ctScreen", activeScreen);
    url.searchParams.set("ctMode", viewMode);
    window.open(url.toString(), "_blank", "noopener,noreferrer");
  };

  const stepCarousel = (dir: -1 | 1) => {
    setIsFrozen(true);
    setActiveScreen((prev) => {
      const idx = CT_SCREENS.findIndex((s) => s.id === prev);
      const next = (idx + dir + CT_SCREENS.length) % CT_SCREENS.length;
      return CT_SCREENS[next].id;
    });
  };

  const showScreen = (id: CTScreenId) => viewMode === "mosaic" || activeScreen === id;

  const totVendas = state.vendasReais + state.vendasPerdidas;
  const nivelServico = totVendas > 0 ? ((state.vendasReais / totVendas) * 100).toFixed(1) : "100.0";
  const ruturasAtivas = Object.values(state.stocksLoja).filter((v) => v === 0).length;

  const vocTotal = state.voc.verde + state.voc.amarelo + state.voc.vermelho;
  const voeTotal = state.voe.verde + state.voe.amarelo + state.voe.vermelho;
  const voePct = voeTotal > 0 ? Math.round((state.voe.verde / voeTotal) * 100) : 100;

  const totalMudas = Object.values(state.mudas).reduce((a, b) => a + b, 0);
  const obsTotals = (["obs1", "obs2", "obs3", "obs4", "obs5"] as const).map((ok, i) => ({
    label: `Obs${i + 1}`,
    val: Object.values(state.mudasByObserver[ok]).reduce((a, b) => a + b, 0),
  }));
  const obsBreakdownStr = obsTotals.map((o) => `${o.label}: ${o.val}`).join(" · ");

  // Gargalos em tempo real
  const mapNodes = [
    {
      cat: "frente",
      title: "Posto 1: Clientes",
      stat: `${state.listasConcluidas}/20 listas`,
      sub: state.listasConcluidas >= 20 ? "Meta atingida" : "Compras em curso",
      level: state.voc.vermelho > 3 ? "red" : state.voc.amarelo > 3 ? "yellow" : "green",
    },
    {
      cat: "frente",
      title: "Posto 2: Loja",
      stat: `${ruturasAtivas} ruturas lineares`,
      sub: ruturasAtivas > 0 ? "Lineares em falta" : "Lineares cheios",
      level: ruturasAtivas >= 3 ? "red" : ruturasAtivas >= 1 ? "yellow" : "green",
    },
    {
      cat: "logistica",
      title: "Posto 5: Armazém",
      stat: `${state.reposicaoLoja.pedidosPendentes.length} pedidos pendentes`,
      sub: state.armazem.paletesCais.length > 0 ? "Cais com paletes" : "Cais desimpedido",
      level: state.reposicaoLoja.pedidosPendentes.length >= 4 ? "red" : state.reposicaoLoja.pedidosPendentes.length > 0 ? "yellow" : "green",
    },
    {
      cat: "logistica",
      title: "Posto 6: Entreposto",
      stat: `${state.cockpitStats.ent.viagensCarrinha} viagens carrinha`,
      sub: state.round === 1 ? "Espera lote 2 paletes" : "Fluxo ágil",
      level: state.entreposto.posPendentes.length >= 2 ? "red" : state.round === 1 ? "yellow" : "green",
    },
    {
      cat: "frente",
      title: "Posto 3: Cafetaria",
      stat: `${state.cockpitStats.caf.reclamacoes} reclamações`,
      sub: state.coffeeSlots.length >= 2 ? "Máquina cheia" : "Serviço fluido",
      level: state.cockpitStats.caf.reclamacoes >= 2 ? "red" : state.coffeeSlots.length >= 2 ? "yellow" : "green",
    },
    {
      cat: "fabrico",
      title: "Posto 4: Pizzaria",
      stat: `${state.pizzaria.bases} bases em stock`,
      sub: state.pizzaria.bases === 0 ? "Forno parado s/ bases" : "Confeção ativa",
      level: state.pizzaria.bases === 0 ? "red" : state.pizzaria.bases <= 1 ? "yellow" : "green",
    },
    {
      cat: "fabrico",
      title: "Posto 7: Administrativo",
      stat: `${state.cockpitStats.adm.tempoBurocraciaPerdido}s tempo burocrático`,
      sub: state.round === 1 ? "Estrangulamento visto (10s/PO)" : "Aprovação instantânea",
      level: state.admin.encomendasPendentes.length >= 2 ? "red" : state.admin.encomendasPendentes.length === 1 ? "yellow" : "green",
    },
    {
      cat: "fabrico",
      title: "Posto 8: Fábrica",
      stat: `${state.cockpitStats.fab.basesFabricadas} bases fabricadas`,
      sub: state.round === 1 ? "Montagem lenta de furos" : "Peça única ágil",
      level: state.fabrica.posPendentes.length >= 2 ? "red" : state.round === 1 ? "yellow" : "green",
    },
    {
      cat: "frente",
      title: "Posto 9: Observadores (1-5)",
      stat: `${totalMudas} desperdícios registados`,
      sub: obsBreakdownStr,
      level: totalMudas >= 10 ? "yellow" : "green",
    },
  ];

  const nicks = state.stationNicknames || {};
  const formatResp = (postoIds: string[], fallback: string) => {
    const names = postoIds.map((id) => nicks[id as keyof typeof nicks]).filter(Boolean);
    return names.length > 0 ? `${names.join(", ")} (${fallback})` : fallback;
  };

  const checkoutRows = [
    {
      cat: "frente",
      posto: "Posto 1A & 1B: Clientes",
      resp: formatResp(["cliente_1", "cliente_2"], "Clientes 1 e 2"),
      metrica: "Listas Concluídas & Nível de Serviço",
      resultado: `${state.listasConcluidas} listas · ${nivelServico}% N.S.`,
      meta: "20 listas · 100% N.S.",
      diag: "Ruturas nos lineares forçaram campainha e vendas perdidas.",
    },
    {
      cat: "frente",
      posto: "Posto 2: Loja",
      resp: formatResp(["loja"], "Operador de Loja"),
      metrica: "Ruturas de Linear & Reposição",
      resultado: `${ruturasAtivas} em rutura · ${state.cockpitStats.loja.caixasRepostas} un. repostas`,
      meta: "0 ruturas nos 36 SKUs",
      diag: "Lineares esgotados enquanto o armazém tinha caixas guardadas.",
    },
    {
      cat: "frente",
      posto: "Posto 3: Cafetaria",
      resp: formatResp(["cafetaria"], "Operador Cafetaria"),
      metrica: "Cafés Tirados & Reclamações",
      resultado: `${state.cockpitStats.caf.cafesServidos} cafés · ${state.cockpitStats.caf.reclamacoes} reclamações`,
      meta: "Zero reclamações de clientes",
      diag: "Esperas excessivas pela máquina de café e por pizzas da cozinha.",
    },
    {
      cat: "fabrico",
      posto: "Posto 4: Pizzaria",
      resp: formatResp(["pizzaria"], "Pizzaiolo"),
      metrica: "Pizzas Forno & Stock de Bases",
      resultado: `${state.cockpitStats.piz.pizzasConfeccionadas} pizzas · ${state.pizzaria.bases} bases stock`,
      meta: "Fluxo contínuo sem paragem de forno",
      diag: "Forno parado por falta de bases retidas na burocracia do Admin.",
    },
    {
      cat: "logistica",
      posto: "Posto 5: Armazém",
      resp: formatResp(["armazem"], "Operador Armazém"),
      metrica: "Caixas Despachadas & Paletes Cais",
      resultado: `${state.cockpitStats.arm.caixasDespachadas} caixas · ${state.cockpitStats.arm.paletesDescarregadas} paletes cais`,
      meta: "Atendimento imediato de Kanbans",
      diag: "Dificuldade de separação nas estantes e cais congestionado.",
    },
    {
      cat: "logistica",
      posto: "Posto 6: Entreposto",
      resp: formatResp(["entreposto"], "Operador Entreposto"),
      metrica: "Viagens da Carrinha & Paletes",
      resultado: `${state.cockpitStats.ent.viagensCarrinha} viagens · ${state.cockpitStats.ent.paletesExpedidas} paletes`,
      meta: "Entrega just-in-time sem esperas de lote",
      diag: "Regra rígida de esperar por 2 paletes atrasou abastecimento.",
    },
    {
      cat: "fabrico",
      posto: "Posto 7: Administrativo",
      resp: formatResp(["administrativo"], "Técnico Administrativo"),
      metrica: "Tempo Perdido no Visto & POs",
      resultado: `${state.cockpitStats.adm.tempoBurocraciaPerdido}s de espera · ${state.cockpitStats.adm.posEmitidas} POs`,
      meta: "Zero segundos de burocracia desnecessária",
      diag: "Aprovação burocrática forçada de 10s criou estrangulamento geral.",
    },
    {
      cat: "fabrico",
      posto: "Posto 8: Fábrica",
      resp: formatResp(["fabrica"], "Operador de Fabrico"),
      metrica: "Bases Fabricadas & Faturado c/ IVA",
      resultado: `${state.cockpitStats.fab.basesFabricadas} bases · ${state.cockpitStats.fab.valorFaturadoTotal.toLocaleString("pt-PT")} €`,
      meta: "Produção ao ritmo do Takt Time",
      diag: "Montagem manual complexa de dupla camada com furos.",
    },
    {
      cat: "frente",
      posto: "Posto 9: Observadores (1 a 5)",
      resp: formatResp(["observador_1", "observador_2", "observador_3", "observador_4", "observador_5"], "Auditores"),
      metrica: "Total Consolidado de Desperdícios",
      resultado: `${totalMudas} desperdícios (${obsBreakdownStr})`,
      meta: "Redução contínua de Desperdícios",
      diag: "Desperdício dominante: Espera (estrangulamentos de espera e excesso de transporte).",
    },
  ].filter((r) => tableFilter === "all" || r.cat === tableFilter);

  const chartData =
    state.telemetriaMinuto.length === 1
      ? [
          state.telemetriaMinuto[0],
          { ...state.telemetriaMinuto[0], minuto: 0.2 },
        ]
      : state.telemetriaMinuto;

  const isCompactView = isFullscreen || isProjected;

  return (
    <section
      ref={towerRef}
      className={`${
        isFullscreen
          ? "h-screen w-screen bg-slate-50 p-3 flex flex-col gap-2.5 overflow-hidden"
          : isProjected
          ? "space-y-3 overflow-x-hidden"
          : "space-y-4 overflow-x-hidden"
      }`}
    >
      {/* Cabeçalho da Torre de Controlo (oculto em Ecrã Inteiro / Projeção para caber 100% sem scroll) */}
      <div className={`no-print space-y-3 border-b border-black/10 pb-4 ${isCompactView ? "hidden" : ""}`}>
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div>
            <h1 className="text-3xl md:text-4xl title-editorial text-slate-900">Torre de Controlo</h1>
            <p className="text-sm text-slate-500 mt-0.5">Monitorização em tempo real</p>
          </div>

          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-1.5 bg-white px-3 py-1.5 rounded-lg border border-slate-300 shadow-sm">
              <label htmlFor="companyNameInput" className="text-[11px] font-mono font-bold text-slate-600 uppercase whitespace-nowrap">
                Empresa:
              </label>
              <input
                id="companyNameInput"
                type="text"
                value={state.companyName}
                onChange={(e) => actions.setCompanyName(e.target.value)}
                className="w-48 text-xs font-sans font-semibold text-slate-900 bg-transparent focus:outline-none"
              />
            </div>
            {state.session.role === "admin" && (
              <button
                onClick={actions.openLicenseModal}
                className="touch-btn px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-800 border border-slate-300 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 shadow-sm"
              >
                <Lock className="w-3.5 h-3.5 text-slate-600" />
                <span>Acessos &amp; Licenças</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 bg-slate-50/90 border border-slate-200 rounded-xl p-2.5">
          <div className="flex items-center gap-2.5 flex-wrap">
            <div className="flex items-center gap-2 bg-white px-3 h-9 rounded-lg border border-slate-200">
              <label htmlFor="scenarioSel" className="text-[11px] font-mono font-bold text-slate-600 uppercase leading-none shrink-0">
                Cenário:
              </label>
              <select
                id="scenarioSel"
                value={state.scenario}
                onChange={(e) => actions.setScenario(e.target.value as ScenarioType)}
                className="bg-transparent text-slate-900 text-xs font-mono font-bold leading-none py-0.5 focus:outline-none cursor-pointer"
              >
                <option value="tipico">Típico (Padrão)</option>
                <option value="worst">Worst Case (Alta Variabilidade &amp; Atrasos)</option>
                <option value="best">Best Case (Eficiência Máxima)</option>
              </select>
            </div>

            <div className="flex items-center gap-2 bg-white px-3 h-9 rounded-lg border border-slate-200">
              <label htmlFor="speedSlider" className="text-[11px] font-mono font-bold text-slate-600 uppercase whitespace-nowrap leading-none">
                Velocidade de simulação automática:
              </label>
              <input
                id="speedSlider"
                type="range"
                min={1}
                max={20}
                step={1}
                value={state.simulationSpeed}
                onChange={(e) => actions.setSimulationSpeed(Number(e.target.value))}
                className="w-24 accent-sky-600 cursor-pointer"
              />
              <span className="text-xs font-mono font-bold text-sky-700 w-8 text-right">
                {state.simulationSpeed}x
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              onClick={actions.toggleAgentSwarm}
              className={`touch-btn px-3.5 py-2 text-white rounded-lg text-xs font-mono font-bold shadow-sm flex items-center gap-2 ${
                state.swarmRunning ? "bg-purple-600 hover:bg-purple-500" : "bg-sky-600 hover:bg-sky-500"
              }`}
            >
              {state.swarmRunning ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4" />}
              <span>{state.swarmRunning ? "Pausar Simulação Automática" : "Ativar Simulação Automática"}</span>
            </button>

            <button
              onClick={actions.toggleRoundMode}
              className="touch-btn px-3.5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-mono font-bold"
            >
              Alternar Ronda 1 / Ronda 2
            </button>

            <button
              onClick={actions.toggleTimer}
              className={`touch-btn px-3.5 py-2 text-white rounded-lg text-xs font-mono font-bold ${
                state.timerRunning ? "bg-amber-600 hover:bg-amber-500" : "bg-emerald-600 hover:bg-emerald-500"
              }`}
            >
              {state.timerRunning ? "Pausar Ronda" : "Iniciar Ronda (15m)"}
            </button>

            <button
              onClick={actions.resetSimulation}
              className="touch-btn px-3.5 py-2 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reiniciar Dados</span>
            </button>
          </div>
        </div>
      </div>

      {/* Barra de Projeção: Carrossel / Freeze / Mosaico / Multi-Monitor */}
      <div className="no-print bg-slate-900 text-white rounded-xl p-2.5 sm:px-4 flex flex-wrap items-center justify-between gap-2 shadow-sm">
        <div className="flex items-center gap-1.5 flex-wrap">
          <div className="inline-flex rounded-lg bg-white/10 p-0.5 text-[11px] font-mono">
            <button
              type="button"
              onClick={() => setViewMode("carousel")}
              className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 transition-colors ${
                viewMode === "carousel" ? "bg-sky-500 text-white font-bold" : "text-slate-300 hover:text-white"
              }`}
            >
              <SlidersHorizontal className="w-3 h-3" />
              <span>Carrossel</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("mosaic")}
              className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 transition-colors ${
                viewMode === "mosaic" ? "bg-emerald-500 text-white font-bold" : "text-slate-300 hover:text-white"
              }`}
            >
              <LayoutGrid className="w-3 h-3" />
              <span>Mosaico (Ecrã Grande)</span>
            </button>
          </div>

          {viewMode === "carousel" && (
            <div className="flex items-center gap-1 flex-wrap ml-1">
              <button
                type="button"
                onClick={() => stepCarousel(-1)}
                className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-slate-200"
                title="Ecrã anterior"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
              {CT_SCREENS.map((scr) => (
                <button
                  key={scr.id}
                  type="button"
                  onClick={() => {
                    setActiveScreen(scr.id);
                    setIsFrozen(true);
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-mono transition-colors ${
                    activeScreen === scr.id
                      ? "bg-white text-slate-900 font-bold"
                      : "bg-white/5 text-slate-300 hover:bg-white/15"
                  }`}
                >
                  {scr.short}
                </button>
              ))}
              <button
                type="button"
                onClick={() => stepCarousel(1)}
                className="p-1.5 rounded-md bg-white/10 hover:bg-white/20 text-slate-200"
                title="Próximo ecrã"
              >
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            </div>
          )}
        </div>

        <div className="flex items-center gap-1.5 flex-wrap text-[11px] font-mono">
          {viewMode === "carousel" && (
            <>
              <button
                type="button"
                onClick={() => setIsFrozen((f) => !f)}
                className={`px-2.5 py-1 rounded-md inline-flex items-center gap-1 font-bold transition-colors ${
                  isFrozen
                    ? "bg-amber-500/20 border border-amber-400/50 text-amber-200"
                    : "bg-emerald-500/20 border border-emerald-400/50 text-emerald-200"
                }`}
                title={isFrozen ? "Retomar rotação automática" : "Congelar neste ecrã (Freeze)"}
              >
                {isFrozen ? <Lock className="w-3 h-3" /> : <Play className="w-3 h-3" />}
                <span>{isFrozen ? "Freeze Ativo" : `Auto (${carouselSec}s)`}</span>
              </button>
              <select
                value={carouselSec}
                onChange={(e) => setCarouselSec(Number(e.target.value) as 10 | 15 | 30)}
                className="bg-white/10 border border-white/15 rounded-md px-2 py-1 text-[11px] text-slate-200 focus:outline-none"
                title="Intervalo de rotação do carrossel"
              >
                <option value={10} className="text-slate-900">10s</option>
                <option value={15} className="text-slate-900">15s</option>
                <option value={30} className="text-slate-900">30s</option>
              </select>
            </>
          )}
          <button
            type="button"
            onClick={openProjectedWindow}
            className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-slate-100 inline-flex items-center gap-1"
            title="Abrir este ecrã numa nova janela para projetar noutro monitor"
          >
            <ExternalLink className="w-3 h-3" />
            <span>Projetar Monitor</span>
          </button>
          <button
            type="button"
            onClick={toggleFullscreen}
            className="px-2.5 py-1 rounded-md bg-white/10 hover:bg-white/20 text-slate-100 inline-flex items-center gap-1"
            title={isFullscreen ? "Sair de Ecrã Inteiro" : "Ecrã Inteiro"}
          >
            {isFullscreen ? <Minimize2 className="w-3 h-3" /> : <Maximize2 className="w-3 h-3" />}
            <span>{isFullscreen ? "Sair" : "Ecrã Inteiro"}</span>
          </button>
        </div>
      </div>

      {/* Painel de Telemetria dos 10 Agentes Autónomos (Ecrã 4: Postos & Enxame) */}
      <div className={`no-print bg-slate-900 text-white rounded-xl p-4 shadow-lg border border-slate-700 ${showScreen("postos") ? "block" : "hidden"}`}>
        <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-700 pb-2">
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                state.swarmRunning ? "bg-emerald-400 animate-pulse" : "bg-sky-400"
              }`}
            />
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-sky-300">
              Telemetria dos Postos Operacionais
            </h3>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={actions.toggleSwarmPanel}
              className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 border border-slate-600 rounded text-[11px] font-mono text-sky-300 flex items-center gap-1.5"
            >
              <span>{state.swarmPanelOpen ? "Ocultar Detalhes" : "Expandir Detalhes"}</span>
              {state.swarmPanelOpen ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {state.swarmPanelOpen && (
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 text-xs font-mono pt-3">
            {Object.values(state.agents).map((ag) => {
              const pct = ag.total > 0 ? Math.round(((ag.total - ag.timer) / ag.total) * 100) : 0;
              return (
                <div key={ag.id} className="bg-slate-800/80 p-2.5 rounded-lg border border-slate-700">
                  <div className="text-[10px] text-slate-400 uppercase font-bold mb-1 truncate">{ag.label}</div>
                  {ag.state === "busy" ? (
                    <>
                      <div className="flex items-center justify-between text-[11px] mb-1">
                        <span className="text-amber-300 font-bold truncate" title={ag.task}>
                          {ag.task}
                        </span>
                        <span className="text-[10px] text-amber-200 ml-1 whitespace-nowrap">{ag.timer}s</span>
                      </div>
                      <div className="w-full bg-slate-700 h-1.5 rounded-full overflow-hidden">
                        <div className="bg-amber-400 h-full transition-all duration-300" style={{ width: `${pct}%` }} />
                      </div>
                    </>
                  ) : (
                    <span className="text-slate-300 block text-[11px] truncate">{ag.task}</span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 5 Cartões KPI Principais (Ecrã 2: KPIs & GQCDM - Em impressão usa os GQCDM completos) */}
      <div className={`no-print grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 ${showScreen("kpis") ? "grid" : "hidden"}`}>
        <div className="kpi-card p-5 border-l-4 border-l-emerald-500">
          <div className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">Vendas Reais</div>
          <div className="text-3xl font-mono font-bold text-slate-900 mt-2">
            {state.vendasReais.toLocaleString("pt-PT")} €
          </div>
          <div className="text-xs text-slate-500 mt-1">Faturação total</div>
        </div>
        <div className="kpi-card p-5 border-l-4 border-l-red-500">
          <div className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">Vendas Perdidas</div>
          <div className="text-3xl font-mono font-bold text-red-600 mt-2">
            {state.vendasPerdidas.toLocaleString("pt-PT")} €
          </div>
          <div className="text-xs text-slate-500 mt-1">Perdas diretas por rutura</div>
        </div>
        <div className="kpi-card p-5 border-l-4 border-l-sky-500">
          <div className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">Nível de Serviço</div>
          <div className="text-3xl font-mono font-bold text-sky-600 mt-2">{nivelServico}%</div>
          <div className="text-xs text-slate-500 mt-1">Itens entregues vs pedidos</div>
        </div>
        <div className="kpi-card p-5 border-l-4 border-l-amber-500">
          <div className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">Listas Concluídas</div>
          <div className="text-3xl font-mono font-bold text-amber-600 mt-2">{state.listasConcluidas} / 20</div>
          <div className="text-xs text-slate-500 mt-1">Clientes servidos no total</div>
        </div>
        <div className="kpi-card p-5 border-l-4 border-l-purple-500">
          <div className="text-[11px] font-mono font-bold text-slate-400 uppercase tracking-wider">Ruturas Ativas</div>
          <div className="text-3xl font-mono font-bold text-purple-600 mt-2">{ruturasAtivas}</div>
          <div className="text-xs text-slate-500 mt-1">Produtos em rutura total na loja</div>
        </div>
      </div>

      {/* Telemetria de Fluxos & Stocks Centrais + Audit Trail (Ecrã 5: Logs & Reunião) */}
      <div className={`no-print grid-cols-1 lg:grid-cols-3 gap-6 ${showScreen("diario") ? "grid" : "hidden"}`}>
        <div className="kpi-card p-6 lg:col-span-2 space-y-4">
          <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2">
            Telemetria de Fluxos &amp; Stocks Centrais
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-sm">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <div className="text-xs text-slate-500">Cafés Servidos</div>
              <div className="text-xl font-mono font-bold mt-1">{state.stats.cafes}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <div className="text-xs text-slate-500">Pizzas Cozidas</div>
              <div className="text-xl font-mono font-bold mt-1">{state.stats.pizzas}</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <div className="text-xs text-slate-500">Bases Pizzaria</div>
              <div className="text-xl font-mono font-bold mt-1 text-amber-600">{state.pizzaria.bases} un.</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-100">
              <div className="text-xs text-slate-500">Faturas Emitidas</div>
              <div className="text-xl font-mono font-bold mt-1">{state.stats.faturas}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
              <div className="text-xs font-mono font-bold text-slate-600 uppercase mb-2">Voz do Cliente (VOC)</div>
              <div className="flex gap-3 text-xs font-mono">
                <span className="text-emerald-600 font-bold">Verde: {state.voc.verde}</span>
                <span className="text-amber-600 font-bold">Amarelo: {state.voc.amarelo}</span>
                <span className="text-red-600 font-bold">Vermelho: {state.voc.vermelho}</span>
              </div>
            </div>
            <div className="p-4 bg-slate-50 rounded-lg border border-slate-100">
              <div className="text-xs font-mono font-bold text-slate-600 uppercase mb-2">Voz do Colaborador (VOE)</div>
              <div className="flex gap-3 text-xs font-mono">
                <span className="text-emerald-600 font-bold">Verde: {state.voe.verde}</span>
                <span className="text-amber-600 font-bold">Amarelo: {state.voe.amarelo}</span>
                <span className="text-red-600 font-bold">Vermelho: {state.voe.vermelho}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="kpi-card p-6 flex flex-col">
          <h3 className="text-lg font-bold text-slate-900 border-b border-slate-100 pb-2 mb-3">
            Audit Trail do Jogo
          </h3>
          <div className="flex-1 bg-slate-50 rounded-lg p-3 overflow-y-auto max-h-48 text-xs font-mono space-y-1.5 text-slate-600 border border-slate-100">
            {state.auditLogs.length === 0 ? (
              <div className="text-slate-400 italic">Sem registos de auditoria.</div>
            ) : (
              state.auditLogs.map((log, i) => (
                <div key={i} className="border-l-2 border-sky-400 pl-2 text-[11px]">
                  {log}
                </div>
              ))
            )}
          </div>
          <button onClick={actions.clearLogs} className="mt-3 text-xs font-mono text-slate-400 hover:text-slate-700 text-left">
            Limpar registos de auditoria
          </button>
        </div>
      </div>

      {/* DASHBOARD DE RONDA & REUNIÃO DIÁRIA */}
      <div
        className={`kpi-card print:p-0 print:border-0 print:shadow-none border-2 border-sky-400 bg-gradient-to-br from-white to-sky-50/40 print:bg-none ${
          isFullscreen
            ? "flex-1 min-h-0 p-2.5 overflow-y-auto space-y-3"
            : isProjected
            ? "p-3 sm:p-4 space-y-4"
            : "p-6 space-y-6 print:space-y-4"
        }`}
      >
        {/* Cabeçalho Exclusivo de Impressão */}
        <div className="hidden print:flex justify-between items-center border-b-2 border-slate-900 pb-2 mb-3">
          <div>
            <div className="text-[10px] font-mono font-bold uppercase tracking-widest text-sky-700">
              Inprooval® Supermarket Play · Relatório Oficial de Auditoria &amp; Desempenho
            </div>
            <h1 className="text-xl font-bold text-slate-900">
              Dashboard de Ronda — Ronda {state.round} ({state.scenario.toUpperCase()})
            </h1>
            {state.companyName.trim() && (
              <div className="text-xs font-bold text-slate-700 mt-0.5">
                Empresa Simulada: <span className="text-sky-700">{state.companyName.trim()}</span>
              </div>
            )}
          </div>
          <div className="text-right font-mono text-[10px] text-slate-600">
            <div className="font-bold text-slate-900">{state.companyName.trim() || state.session.clientName}</div>
            <div>Evento: {state.session.eventCode} · Listas: {state.listasConcluidas}/20</div>
          </div>
        </div>

        <div className={`no-print flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-slate-200 pb-4 ${isCompactView ? "hidden" : "flex"}`}>
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-sky-100 text-sky-800 rounded-full text-[11px] font-mono font-bold uppercase mb-2">
              <span className="w-2 h-2 rounded-full bg-sky-600" />
              Reunião Diária de Postos
            </div>
            <h2 className="text-2xl font-bold text-slate-900 title-editorial">
              Dashboard de Ronda{state.companyName.trim() ? ` — ${state.companyName.trim()}` : ""}
            </h2>
            <p className="text-xs text-slate-500 mt-1">
              Compilação de desempenho e telemetria minuto a minuto do fluxo end-to-end e postos operacionais
            </p>
          </div>
          <div className="flex items-center gap-2 flex-wrap no-print">
            <span className="px-3 py-1.5 bg-slate-900 text-white rounded-lg text-xs font-mono font-bold">
              RONDA {state.round} CONCLUÍDA
            </span>
            <button
              onClick={() => window.print()}
              className="touch-btn px-3 py-1.5 bg-white hover:bg-slate-100 border border-slate-300 text-slate-700 rounded-lg text-xs font-mono font-bold flex items-center gap-1.5"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Imprimir Relatório (PDF)</span>
            </button>
            <button
              onClick={actions.toggleRoundMode}
              className="touch-btn px-4 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-mono font-bold shadow flex items-center gap-1.5"
            >
              <span>Avançar para a Ronda {state.round === 1 ? 2 : 1}</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* 1. Indicadores-Chave (GQCDM) (Ecrã 2: KPIs & GQCDM) */}
        <div className={`print-avoid-break ${showScreen("kpis") ? "block" : "hidden print:block"}`}>
          <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500 mb-3 print:mb-2">Indicadores-Chave</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="text-[10px] font-mono font-bold text-emerald-700 uppercase">G - GROWTH / VENDAS</div>
              <div className="text-2xl font-mono font-bold text-slate-900 mt-1">
                {state.vendasReais.toLocaleString("pt-PT")} €
              </div>
              <div className="text-[11px] font-mono text-red-600 mt-1">
                Perdidas: {state.vendasPerdidas.toLocaleString("pt-PT")} €
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Potencial: 308.000 € (20 listas)</div>
            </div>
            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="text-[10px] font-mono font-bold text-sky-700 uppercase">Q · QUALITY</div>
              <div className="text-2xl font-mono font-bold text-slate-900 mt-1">
                {state.cockpitStats.caf.reclamacoes} reclamações
              </div>
              <div className="text-[11px] font-mono text-red-600 mt-1">
                Ruturas Loja: {ruturasAtivas} un.
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Cafetaria &amp; Forno</div>
            </div>
            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="text-[10px] font-mono font-bold text-amber-700 uppercase">C · CUSTOS / BUROCRACIA</div>
              <div className="text-2xl font-mono font-bold text-slate-900 mt-1">
                {state.cockpitStats.adm.tempoBurocraciaPerdido} s
              </div>
              <div className="text-[11px] font-mono text-slate-600 mt-1">
                Faturação Fábrica: {state.cockpitStats.fab.valorFaturadoTotal.toLocaleString("pt-PT")} €
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Lead Time burocrático (10s/PO)</div>
            </div>
            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="text-[10px] font-mono font-bold text-purple-700 uppercase">D · DELIVERY / NÍVEL SERVIÇO</div>
              <div className="text-2xl font-mono font-bold text-slate-900 mt-1">{nivelServico}%</div>
              <div className="text-[11px] font-mono text-emerald-600 mt-1">
                Clientes Verdes: {state.voc.verde} / {vocTotal || 20}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Faltas totais: {state.cockpitStats.cli1.ruturas + state.cockpitStats.cli2.ruturas} un.</div>
            </div>
            <div className="p-4 bg-white rounded-xl border border-slate-200 shadow-sm">
              <div className="text-[10px] font-mono font-bold text-rose-700 uppercase">M · Motivação da Equipa</div>
              <div className="text-2xl font-mono font-bold text-slate-900 mt-1">{voePct}%</div>
              <div className="text-[11px] font-mono text-slate-600 mt-1">
                VOE Verde: {state.voe.verde} | Vermelho: {state.voe.vermelho}
              </div>
              <div className="text-[10px] text-slate-400 mt-0.5">Stress e sobrecarga</div>
            </div>
          </div>
        </div>

        {/* Mapa Visual de Fluxo & Deteção de Gargalos (Ecrã 1: Fluxo Live & Gargalos) */}
        <div
          className={`print-avoid-break bg-slate-50 border border-slate-200 rounded-xl ${
            isCompactView ? "p-2" : "p-4 print:p-3"
          } ${showScreen("fluxo") ? "block" : "hidden print:block"}`}
        >
          <div className={`flex flex-wrap justify-between items-center gap-2 ${isCompactView ? "mb-1.5" : "mb-3"}`}>
            <h4 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700">
              Mapa Visual de Fluxo &amp; Deteção de Gargalos
            </h4>
            <div className="flex items-center gap-3 text-[10px] font-mono text-slate-500">
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Fluido</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-amber-500" /> Sob Pressão</span>
              <span className="flex items-center gap-1"><span className="w-2 h-2 rounded-full bg-red-500" /> Gargalo Crítico</span>
            </div>
          </div>
          <div className={isCompactView ? "" : "mb-4 print:hidden"}>
            <EndToEndFlowDiagram liveState={state} fitViewport={isCompactView && viewMode === "carousel"} />
          </div>
          <div className={`grid grid-cols-1 sm:grid-cols-2 md:grid-cols-5 gap-2.5 ${isCompactView && viewMode === "carousel" ? "hidden print:grid" : ""}`}>
            {mapNodes.map((n, i) => {
              const cls =
                n.level === "red"
                  ? "bg-red-50 border-red-300 text-red-900"
                  : n.level === "yellow"
                  ? "bg-amber-50 border-amber-300 text-amber-900"
                  : "bg-white border-emerald-200 text-slate-800";
              const dot =
                n.level === "red" ? "bg-red-500" : n.level === "yellow" ? "bg-amber-500" : "bg-emerald-500";
              return (
                <div key={i} className={`p-3 rounded-lg border text-xs font-mono ${cls}`}>
                  <div className="flex items-center justify-between font-bold mb-1">
                    <span className="truncate">{n.title}</span>
                    <span className={`w-2 h-2 rounded-full shrink-0 ${dot}`} />
                  </div>
                  <div className="text-[11px] font-semibold">{n.stat}</div>
                  <div className="text-[10px] opacity-75 mt-0.5">{n.sub}</div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Gráficos Recharts Minuto a Minuto (Ecrã 3: Evolução Minuto a Minuto / Início da Página 2 na Impressão) */}
        <div className={`print-page-break print-avoid-break grid-cols-1 lg:grid-cols-2 print:grid-cols-2 gap-4 print:gap-3 ${showScreen("graficos") ? "grid" : "hidden print:grid"}`}>
          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h4 className="text-xs font-mono font-bold uppercase text-slate-800">
                  Evolução do Fluxo End-to-End (Minuto a Minuto)
                </h4>
                <p className="text-[10px] text-slate-500">
                  Vendas Reais acumuladas (€) vs. Vendas Perdidas (€) e Nível de Serviço (%)
                </p>
              </div>
              <div className="flex gap-2 text-[10px] font-mono">
                <span className="text-emerald-600 font-bold">● Vendas Reais</span>
                <span className="text-red-600 font-bold">● Perdidas</span>
                <span className="text-sky-600 font-bold">● N.S. %</span>
              </div>
            </div>
            <div className="w-full h-44">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="minuto" tickFormatter={(v) => `${v}m`} tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="left" domain={[0, 308]} tickFormatter={(v) => `${v}k`} tick={{ fontSize: 10 }} />
                  <YAxis yAxisId="right" orientation="right" domain={[0, 100]} tickFormatter={(v) => `${v}%`} tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Area yAxisId="left" type="monotone" dataKey="vendasReais" name="Vendas Reais (k€)" fill="#10B98122" stroke="#10B981" strokeWidth={2.5} />
                  <Line yAxisId="left" type="monotone" dataKey="vendasPerdidas" name="Perdidas (k€)" stroke="#EF4444" strokeWidth={2} dot={false} />
                  <Line yAxisId="right" type="monotone" dataKey="nivelServico" name="Nível Serviço (%)" stroke="#0EA5E9" strokeWidth={2} strokeDasharray="4 3" dot={false} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-4 shadow-sm">
            <div className="flex justify-between items-start mb-2">
              <div>
                <h4 className="text-xs font-mono font-bold uppercase text-slate-800">
                  Indicadores Principais dos Postos (Minuto a Minuto)
                </h4>
                <p className="text-[10px] text-slate-500">
                  Ruturas nos lineares (Loja), Fila/Reclamações (Cafetaria) e Burocracia (Admin)
                </p>
              </div>
              <div className="flex gap-2 text-[10px] font-mono">
                <span className="text-red-600 font-bold">● Ruturas Loja</span>
                <span className="text-amber-600 font-bold">● Burocracia Admin</span>
                <span className="text-purple-600 font-bold">● Fila Pizzaria</span>
              </div>
            </div>
            <div className="w-full h-44">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis dataKey="minuto" tickFormatter={(v) => `${v}m`} tick={{ fontSize: 10 }} />
                  <YAxis tick={{ fontSize: 10 }} />
                  <Tooltip />
                  <Line type="monotone" dataKey="ruturasLoja" name="Ruturas Loja" stroke="#EF4444" strokeWidth={2.5} dot={false} />
                  <Line type="monotone" dataKey="burocraciaAdmin" name="Burocracia Admin (s)" stroke="#F59E0B" strokeWidth={2} dot={false} />
                  <Line type="monotone" dataKey="filaPizzaria" name="Fila Pizzaria" stroke="#8B5CF6" strokeWidth={2} dot={false} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* 2. Compilação de Check-Out por Posto Operacional (Ecrã 4: Postos & Enxame) */}
        <div className={`print-avoid-break ${showScreen("postos") ? "block" : "hidden print:block"}`}>
          <div className="flex flex-wrap justify-between items-center gap-3 mb-3">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-500">
              Compilação de Check-Out por Posto Operacional
            </h3>
            <div className="flex items-center gap-1.5 flex-wrap no-print">
              <span className="text-[10px] font-mono text-slate-400 uppercase mr-1">Filtrar:</span>
              {[
                { id: "all", label: "Todos os Postos (10)" },
                { id: "frente", label: "Frente de Loja" },
                { id: "logistica", label: "Logística & Armazém" },
                { id: "fabrico", label: "Fabrico & Apoio" },
              ].map((btn) => (
                <button
                  key={btn.id}
                  onClick={() => setTableFilter(btn.id as typeof tableFilter)}
                  className={`px-2.5 py-1 rounded text-[11px] font-mono font-bold transition ${
                    tableFilter === btn.id
                      ? "bg-slate-900 text-white"
                      : "bg-slate-200 hover:bg-slate-300 text-slate-700"
                  }`}
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          <div className="overflow-x-auto bg-white rounded-xl border border-slate-200 shadow-sm">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono font-bold text-slate-500 uppercase">
                  <th className="py-3 px-4">Posto</th>
                  <th className="py-3 px-4">Responsável</th>
                  <th className="py-3 px-4">KPI&apos;s</th>
                  <th className="py-3 px-4">Resultado Obtido</th>
                  <th className="py-3 px-4">OBJETIVO</th>
                  <th className="py-3 px-4">Diagnóstico</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-xs print:text-[10px]">
                {checkoutRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50/80">
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 font-bold text-slate-900">{row.posto}</td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 text-slate-600">{row.resp}</td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 text-slate-600">{row.metrica}</td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 font-mono font-bold text-sky-700">{row.resultado}</td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 text-slate-500">{row.meta}</td>
                    <td className="py-2.5 px-4 print:py-1.5 print:px-2 text-slate-600">{row.diag}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 3. Questões de Reflexão para a Reunião de Equipa (Ecrã 5: Logs & Reunião / Início da Página 3 na Impressão) */}
        <div className={`print-page-break print-avoid-break bg-white rounded-xl border border-slate-200 p-5 print:p-4 space-y-4 ${showScreen("diario") ? "block" : "hidden print:block"}`}>
          <div className="flex flex-wrap justify-between items-center gap-2 border-b border-slate-100 pb-2">
            <h3 className="text-xs font-mono font-bold uppercase tracking-wider text-slate-700">
              Questões de Reflexão para a Reunião de Equipa
            </h3>
            <span className="no-print text-[11px] font-mono text-sky-700 bg-sky-50 px-2.5 py-0.5 rounded border border-sky-200">
              Espaço de Trabalho Interativo · Respostas Editáveis em Tempo Real
            </span>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 print:grid-cols-2 gap-4 text-xs">
            {QUESTOES_REFLEXAO.map((q) => (
              <div key={q.key} className="print-avoid-break p-4 bg-slate-50 rounded-lg border border-slate-200 space-y-2">
                <div className="font-bold text-slate-900">{q.titulo}</div>
                <p className="text-slate-600 leading-relaxed text-[11px]">{q.sub}</p>
                <textarea
                  rows={2}
                  value={state.respostasReuniao[q.key]}
                  onChange={(e) => actions.setReflection(q.key, e.target.value)}
                  className="no-print w-full p-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 focus:ring-2 focus:ring-sky-500 focus:outline-none"
                  placeholder="Escreva aqui as conclusões e contramedidas discutidas pela equipa..."
                />
                <div className="hidden print:block p-2.5 bg-white border border-slate-300 rounded-lg text-xs text-slate-800 min-h-[48px] whitespace-pre-wrap">
                  {state.respostasReuniao[q.key]?.trim() || "(Sem conclusões registadas pela equipa)"}
                </div>
                <div className="no-print">
                  <button
                    onClick={() => setOpenHints((p) => ({ ...p, [q.key]: !p[q.key] }))}
                    className="text-[10px] font-mono font-bold text-sky-700 hover:text-sky-900 flex items-center gap-1"
                  >
                    <Lightbulb className="w-3 h-3" />
                    <span>Pistas Lean &amp; Contramedidas Sugeridas</span>
                  </button>
                  {openHints[q.key] && (
                    <div className="mt-2 p-2.5 bg-sky-50 border border-sky-200 rounded text-[11px] text-sky-900">
                      {q.pista}
                    </div>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
