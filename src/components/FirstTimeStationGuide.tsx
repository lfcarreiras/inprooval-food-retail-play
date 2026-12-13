"use client";

import React, { useCallback, useEffect, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Compass,
  Sparkles,
  X,
} from "lucide-react";
import { PostoId } from "@/types/lean-lab";
import { mapPostoToOnboarding } from "@/components/OnboardingCockpit";

interface TourStep {
  selector: string;
  title: string;
  body: string;
  tip?: string;
}

const STATION_TOURS: Record<string, { label: string; steps: TourStep[] }> = {
  clientes: {
    label: "Posto 1 · Clientes",
    steps: [
      {
        selector: '[data-tour="tour-cliente-lista"]',
        title: "1. Pique os artigos da sua Lista de Compras",
        body: "À medida que recolhe os produtos na Loja ou pede na Cafetaria, clique em cada item desta lista para marcar como comprado.",
        tip: "Tem 20 listas para concluir nos 15 minutos da ronda.",
      },
      {
        selector: '[data-tour="tour-cliente-rutura"]',
        title: "2. Produto em falta? Toque a Campainha",
        body: "Se um artigo da sua lista estiver a zero no linear da Loja, clique neste botão para registar a rutura e alertar imediatamente o operador.",
        tip: "Cada rutura gera venda perdida e reduz o nível de serviço.",
      },
      {
        selector: '[data-tour="tour-cliente-voc"]',
        title: "3. Avalie o serviço (VoC) e conclua a lista",
        body: "No final da lista, escolha Verde (<20s), Amarelo (20–40s) ou Vermelho (>40s / rutura) e clique em Finalizar Compras para passar à próxima lista.",
      },
    ],
  },
  loja: {
    label: "Posto 2 · Loja (36 SKUs)",
    steps: [
      {
        selector: '[data-tour="tour-loja-pre-rutura"]',
        title: "1. Peça reposição antes de atingir zero",
        body: "Clique neste botão para enviar de uma só vez cartões Kanban ao Armazém para todos os produtos com stock baixo (pré-rutura).",
        tip: "Antecipar pré-ruturas elimina vendas perdidas dos clientes.",
      },
      {
        selector: '[data-tour="tour-loja-lineares"]',
        title: "2. Vigie os 36 SKUs no linear",
        body: "Os cartões ficam amarelos ou vermelhos quando o stock desce. Pode também pedir reposição individual diretamente no botão de cada produto.",
      },
    ],
  },
  cafetaria: {
    label: "Posto 3 · Cafetaria",
    steps: [
      {
        selector: '[data-tour="tour-cafetaria-espresso"]',
        title: "1. Extraia Cafés Espresso e sirva Pastéis",
        body: "Assim que um cliente pedir café, clique aqui para iniciar a extração (ciclo de 15s) e mantenha a fila abaixo dos 20s.",
      },
      {
        selector: '[data-tour="tour-cafetaria-pizzas"]',
        title: "2. Coordene as Pizzas com a Pizzaria",
        body: "Encaminhe pedidos de Margarita e Pepperoni para o forno e entregue ao cliente assim que ficarem prontas no balcão.",
        tip: "Esperas acima de 40s geram reclamações automáticas.",
      },
    ],
  },
  pizzaria: {
    label: "Posto 4 · Pizzaria",
    steps: [
      {
        selector: '[data-tour="tour-pizzaria-bases"]',
        title: "1. Encomende Bases e Ingredientes antes de parar",
        body: "Quando o stock de bases baixar, clique num destes botões para pedir reposição (4 ou 8 bases) ao Administrativo / Fábrica.",
        tip: "Na Ronda 1 passa pelo visto de 10s do Administrativo; na Ronda 2 vai direto à Fábrica.",
      },
      {
        selector: '[data-tour="tour-pizzaria-forno"]',
        title: "2. Monte e coloque no Forno (20s)",
        body: "Clique em 'Colocar no forno' para confecionar Margarita ou Pepperoni. O forno tem capacidade máxima física (Poka-Yoke).",
      },
    ],
  },
  armazem: {
    label: "Posto 5 · Armazém",
    steps: [
      {
        selector: '[data-tour="tour-armazem-kanban"]',
        title: "1. Atenda os Cartões Kanban da Loja",
        body: "Cada pré-rutura da Loja aparece aqui. Clique para fazer picking nas estantes e repor imediatamente o produto no linear.",
      },
      {
        selector: '[data-tour="tour-armazem-cais"]',
        title: "2. Receba paletes no Cais de Descarga",
        body: "Quando a carrinha do Entreposto chegar com novas paletes, confirme a descarga aqui para atualizar o stock das estantes.",
      },
      {
        selector: '[data-tour="tour-armazem-manual"]',
        title: "3. Emita Encomendas ao Entreposto",
        body: "Se um SKU estiver a ficar sem stock no Armazém, selecione o artigo e emita uma encomenda manual.",
      },
    ],
  },
  entreposto: {
    label: "Posto 6 · Entreposto",
    steps: [
      {
        selector: '[data-tour="tour-entreposto-expedicao"]',
        title: "1. Prepare e expida paletes para o Armazém",
        body: "Acompanhe as ordens urgentes recebidas, carregue as paletes de 4 unidades na carrinha e envie para o Cais do Armazém.",
        tip: "Evite reter a carrinha à espera da 2.ª palete — o fluxo contínuo reduz ruturas na Loja.",
      },
    ],
  },
  administrativo: {
    label: "Posto 7 · Técnico Administrativo",
    steps: [
      {
        selector: '[data-tour="tour-admin-encomendas"]',
        title: "1. Valide e emita Ordens de Compra (PO)",
        body: "As requisições manuais param aqui para visto burocrático (10s na Ronda 1). Aprove para enviar a PO à Fábrica ou Entreposto.",
      },
      {
        selector: '[data-tour="tour-admin-faturas"]',
        title: "2. Confira as Faturas da Fábrica",
        body: "Valide aqui os documentos internos emitidos após a produção e expedição de bases.",
      },
    ],
  },
  fabrica: {
    label: "Posto 8 · Fábrica",
    steps: [
      {
        selector: '[data-tour="tour-fabrica-pos"]',
        title: "1. Receba as Ordens de Compra (POs)",
        body: "Acompanhe os pedidos urgentes enviados pelo Administrativo (Ronda 1) ou diretamente pela Pizzaria (Ronda 2).",
      },
      {
        selector: '[data-tour="tour-fabrica-producao"]',
        title: "2. Produza Bases e expida para a Pizzaria",
        body: "Acione a célula de produção para fabricar lotes de bases e ingredientes, repondo o stock da Pizzaria sem paragens.",
      },
    ],
  },
  observadores: {
    label: "Posto 9 · Observadores",
    steps: [
      {
        selector: '[data-tour="tour-obs-mudas"]',
        title: "1. Registe os 8 Desperdícios em tempo real",
        body: "Observe o trabalho real nos postos (esperas, carrinha parada, papelada, deslocações) e toque no cartão correspondente sempre que detetar uma Muda.",
        tip: "Os seus registos alimentam em direto o ranking Kaizen da Torre de Controlo.",
      },
    ],
  },
};

export function FirstTimeStationGuide({
  posto,
  eventCode,
  forceOpenCount,
  onClose,
  onOpenFullOnboarding,
}: {
  posto: PostoId;
  eventCode: string;
  userName?: string;
  forceOpen?: boolean;
  forceOpenCount: number;
  onClose: () => void;
  onOpenFullOnboarding: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [rect, setRect] = useState<{ top: number; left: number; width: number; height: number } | null>(null);

  const isOperationalPosto =
    posto !== "gestao_licencas" &&
    posto !== "facilitador" &&
    posto !== "onboarding" &&
    posto !== "ranking_global" &&
    posto !== "avaliacao";

  const onboardingId = mapPostoToOnboarding(posto);
  const tour = STATION_TOURS[onboardingId] || STATION_TOURS.clientes;
  const currentStep = tour.steps[stepIdx] || tour.steps[0];
  const storageKey = `inprooval_seen_tour_${eventCode || "default"}_${posto}`;

  // Open automatically on first visit to an operational cockpit, or when manually re-triggered
  useEffect(() => {
    if (!isOperationalPosto) {
      setOpen(false);
      return;
    }
    if (forceOpenCount > 0) {
      setStepIdx(0);
      setOpen(true);
      return;
    }
    try {
      const seen = localStorage.getItem(storageKey);
      if (!seen) {
        setStepIdx(0);
        setOpen(true);
      } else {
        setOpen(false);
      }
    } catch {
      setOpen(true);
    }
  }, [posto, eventCode, forceOpenCount, isOperationalPosto, storageKey]);

  const measureTarget = useCallback(() => {
    if (!open || !currentStep) return;
    const el = document.querySelector(currentStep.selector) as HTMLElement | null;
    if (!el) {
      setRect(null);
      return;
    }
    const r = el.getBoundingClientRect();
    setRect({
      top: r.top,
      left: r.left,
      width: r.width,
      height: r.height,
    });
  }, [open, currentStep]);

  useEffect(() => {
    if (!open || !currentStep) return;
    const el = document.querySelector(currentStep.selector) as HTMLElement | null;
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "center" });
    }
    const t1 = setTimeout(measureTarget, 120);
    const t2 = setTimeout(measureTarget, 420);
    window.addEventListener("resize", measureTarget);
    window.addEventListener("scroll", measureTarget, true);
    return () => {
      clearTimeout(t1);
      clearTimeout(t2);
      window.removeEventListener("resize", measureTarget);
      window.removeEventListener("scroll", measureTarget, true);
    };
  }, [open, stepIdx, currentStep, measureTarget]);

  const finishTour = () => {
    try {
      localStorage.setItem(storageKey, "1");
    } catch {
      // ignore storage errors
    }
    setOpen(false);
    onClose();
  };

  if (!open || !isOperationalPosto) return null;

  const pad = 8;
  const winW = typeof window !== "undefined" ? window.innerWidth : 1280;
  const winH = typeof window !== "undefined" ? window.innerHeight : 800;

  // Compute floating popover position cleanly next to spotlight
  const popW = Math.min(360, winW - 24);
  let popTop = winH * 0.25;
  let popLeft = Math.max(12, (winW - popW) / 2);

  if (rect) {
    const spaceBelow = winH - (rect.top + rect.height + pad);
    const spaceAbove = rect.top - pad;
    if (spaceBelow >= 220) {
      popTop = rect.top + rect.height + pad + 12;
    } else if (spaceAbove >= 220) {
      popTop = Math.max(12, rect.top - pad - 230);
    } else {
      popTop = Math.max(12, Math.min(winH - 250, rect.top + 12));
    }
    popLeft = Math.max(12, Math.min(winW - popW - 12, rect.left));
  }

  return (
    <div
      className="fixed inset-0 z-50 pointer-events-auto"
      role="dialog"
      aria-modal="true"
      aria-label={`Tour Guiado — ${tour.label}`}
    >
      {/* Clickable dim backdrop when no target rect */}
      {!rect && (
        <div
          className="fixed inset-0 bg-slate-900/60 backdrop-blur-[1px]"
          onClick={finishTour}
        />
      )}

      {/* Spotlight Cutout Ring around the real target button/section */}
      {rect && (
        <>
          <div
            className="fixed inset-0 bg-transparent"
            onClick={finishTour}
          />
          <div
            className="fixed rounded-2xl pointer-events-none transition-all duration-300 ease-out ring-4 ring-sky-400 shadow-[0_0_0_9999px_rgba(15,23,42,0.58)]"
            style={{
              top: Math.max(4, rect.top - pad),
              left: Math.max(4, rect.left - pad),
              width: rect.width + pad * 2,
              height: rect.height + pad * 2,
            }}
          />
        </>
      )}

      {/* Sequential Callout Box */}
      <div
        className="fixed z-10 bg-white rounded-2xl border border-slate-200 shadow-2xl p-4 space-y-3 transition-all duration-300 ease-out"
        style={{
          top: popTop,
          left: popLeft,
          width: popW,
        }}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[11px] font-mono font-bold">
            <Sparkles className="w-3 h-3" />
            <span>
              {tour.label} · Passo {stepIdx + 1}/{tour.steps.length}
            </span>
          </span>
          <button
            type="button"
            onClick={finishTour}
            className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors"
            title="Saltar tour"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div>
          <h3 className="text-sm sm:text-[15px] font-heading font-bold text-slate-900">
            {currentStep.title}
          </h3>
          <p className="text-xs sm:text-[13px] text-slate-600 mt-1 leading-relaxed">
            {currentStep.body}
          </p>
          {currentStep.tip && (
            <div className="mt-2 text-[11px] text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-2.5 py-1.5">
              <strong>Dica:</strong> {currentStep.tip}
            </div>
          )}
        </div>

        {/* Step dots + Controls */}
        <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
          <div className="flex items-center gap-1.5">
            {tour.steps.map((_, i) => (
              <button
                key={i}
                type="button"
                onClick={() => setStepIdx(i)}
                className={`h-2 rounded-full transition-all ${
                  i === stepIdx ? "w-5 bg-sky-600" : "w-2 bg-slate-200 hover:bg-slate-300"
                }`}
                aria-label={`Ir para passo ${i + 1}`}
              />
            ))}
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                finishTour();
                onOpenFullOnboarding();
              }}
              className="px-2 py-1.5 rounded-lg text-[11px] font-mono font-bold text-sky-700 hover:bg-sky-50 inline-flex items-center gap-1"
              title="Ver animação completa de todos os postos"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Guia Visual</span>
            </button>

            {stepIdx > 0 && (
              <button
                type="button"
                onClick={() => setStepIdx((p) => p - 1)}
                className="px-2.5 py-1.5 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-100 text-xs font-mono font-bold inline-flex items-center"
              >
                <ChevronLeft className="w-3.5 h-3.5" />
              </button>
            )}

            {stepIdx < tour.steps.length - 1 ? (
              <button
                type="button"
                onClick={() => setStepIdx((p) => p + 1)}
                className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-mono font-bold inline-flex items-center gap-1"
              >
                <span>Seguinte</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={finishTour}
                className="px-3 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-mono font-bold inline-flex items-center gap-1"
              >
                <Check className="w-3.5 h-3.5" />
                <span>Concluir</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
