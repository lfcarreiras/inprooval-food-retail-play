"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { LISTAS_CLIENTES, PRODUTOS_DB } from "@/data/catalog";
import { AudioEngine } from "@/lib/audioEngine";
import { getSupabaseClient } from "@/lib/supabaseClient";
import {
  AccessRegistry,
  AgentStatus,
  LeanLabState,
  MudaCounts,
  ObserverKey,
  PostoId,
  ScenarioType,
  StationNotification,
  TelemetryPoint,
  VocColor,
} from "@/types/lean-lab";

const formatLogTimestamp = () =>
  new Date().toLocaleString("pt-PT", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });

const formatActorLabel = (s: Pick<LeanLabState, "session" | "stationNicknames">) => {
  const nick = s.stationNicknames?.[s.session.assignedPosto];
  const name = (nick || s.session.userName || "Sistema").trim();
  const roleLabel =
    s.session.role === "admin"
      ? "Admin"
      : s.session.role === "trainer"
        ? "Formador"
        : POSTO_LABELS[s.session.assignedPosto] || "Participante";
  return name.toLowerCase().includes(roleLabel.toLowerCase()) ? name : `${name} (${roleLabel})`;
};

const POSTO_LABELS: Record<PostoId | "all", string> = {
  all: "Todos os Postos",
  gestao_licencas: "Administração & Licenças",
  ranking_global: "Ranking Global",
  avaliacao: "Avaliação da Formação",
  onboarding: "Onboarding & Guia Visual",
  facilitador: "Torre de Controlo",
  cliente_1: "Posto 1A: Cliente 1",
  cliente_2: "Posto 1B: Cliente 2",
  loja: "Posto 2: Loja",
  cafetaria: "Posto 3: Cafetaria",
  pizzaria: "Posto 4: Pizzaria",
  armazem: "Posto 5: Armazém",
  entreposto: "Posto 6: Entreposto",
  administrativo: "Posto 7: Administrativo",
  fabrica: "Posto 8: Fábrica",
  observador_1: "Posto 9A: Observador 1",
  observador_2: "Posto 9B: Observador 2",
  observador_3: "Posto 9C: Observador 3",
  observador_4: "Posto 9D: Observador 4",
  observador_5: "Posto 9E: Observador 5",
};

function emptyMudas(): MudaCounts {
  return {
    espera: 0,
    transporte: 0,
    sobreprocessamento: 0,
    defeitos: 0,
    inventario: 0,
    movimento: 0,
    sobreproducao: 0,
    talento: 0,
  };
}

function recomputeTotalMudas(byObs: Record<ObserverKey, MudaCounts>): MudaCounts {
  const total = emptyMudas();
  (Object.keys(byObs) as ObserverKey[]).forEach((ok) => {
    (Object.keys(total) as (keyof MudaCounts)[]).forEach((mk) => {
      total[mk] += byObs[ok][mk];
    });
  });
  return total;
}

function pushNotif(
  state: LeanLabState,
  posto: PostoId | "all",
  titulo: string,
  mensagem: string,
  tipo: StationNotification["tipo"] = "info"
) {
  const n: StationNotification = {
    id: `NOTIF-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
    posto,
    postoLabel: POSTO_LABELS[posto],
    titulo,
    mensagem,
    tipo,
    hora: new Date().toLocaleTimeString("pt-PT"),
    createdAt: Date.now(),
  };
  state.notifications = [n, ...state.notifications.slice(0, 29)];
}

function createInitialStocks(qty: number): Record<string, number> {
  const rec: Record<string, number> = {};
  PRODUTOS_DB.forEach((p) => {
    rec[p.id] = qty;
  });
  return rec;
}

function createInitialAgents(): Record<string, AgentStatus> {
  const defs: [string, string][] = [
    ["cli1", "Agente Cliente 1"],
    ["cli2", "Agente Cliente 2"],
    ["loja", "Agente Loja"],
    ["caf", "Agente Cafetaria"],
    ["piz", "Agente Pizzaria"],
    ["arm", "Agente Armazém"],
    ["ent", "Agente Entreposto"],
    ["adm", "Agente Administrativo"],
    ["fab", "Agente Fábrica"],
    ["obs", "Agente Observador"],
  ];
  const map: Record<string, AgentStatus> = {};
  defs.forEach(([id, label]) => {
    map[id] = { id, name: label, label, state: "idle", task: "Parado", timer: 0, total: 0 };
  });
  return map;
}

export function createInitialState(): LeanLabState {
  const now = Date.now();
  return {
    round: 1,
    companyName: "",
    timerSeconds: 900,
    timerRunning: false,
    scenario: "tipico",
    simulationSpeed: 1,
    swarmRunning: false,
    swarmPanelOpen: true,
    alarmActive: false,
    alarmMessage: "ALERTA DE RUTURA DE STOCK DETETADA NOS LINEARES DA LOJA",
    telemetriaMinuto: [
      {
        minuto: 0,
        vendasReais: 0,
        vendasPerdidas: 0,
        nivelServico: 100,
        ruturasLoja: 0,
        listasConcluidas: 0,
        burocraciaAdmin: 0,
        filaPizzaria: 0,
        reclamacoesCaf: 0,
      },
    ],
    respostasReuniao: { q1: "", q2: "", q3: "", q4: "" },
    stocksLoja: createInitialStocks(4),
    stocksArmazem: createInitialStocks(8),
    vendasReais: 0,
    vendasPerdidas: 0,
    listasConcluidas: 0,
    nextListaSeq: 2,
    clientes: {
      1: {
        listaIdx: 0,
        satisfacaoTemp: "verde",
        status: "Comprando",
        itensPendentes: null,
        itensConcluidosIdx: [],
        itensFaltaIdx: [],
        prontoParaCheckOut: false,
        ruturasNestaLista: 0,
        esperasCafetaria: 0,
      },
      2: {
        listaIdx: 1,
        satisfacaoTemp: "verde",
        status: "Comprando",
        itensPendentes: null,
        itensConcluidosIdx: [],
        itensFaltaIdx: [],
        prontoParaCheckOut: false,
        ruturasNestaLista: 0,
        esperasCafetaria: 0,
      },
    },
    pizzaria: {
      bases: 2,
      queijo: 20,
      tomate: 20,
      salame: 20,
      cogumelo: 20,
      entregasRecebidas: [],
    },
    fabrica: {
      bufferBases: 0,
      posPendentes: [],
    },
    reposicaoLoja: {
      pedidosPendentes: [],
      entregasEmTransito: [],
    },
    armazem: {
      paletesCais: [],
    },
    entreposto: {
      posPendentes: [],
    },
    admin: {
      encomendasPendentes: [],
      faturasPendentes: [],
    },
    balcao: {
      margarita: 1,
      pepperoni: 1,
      pasteis: 40,
    },
    coffeeSlots: [],
    ovenTimer: 0,
    ovenPizzaType: null,
    voc: { verde: 0, amarelo: 0, vermelho: 0 },
    voe: { verde: 0, amarelo: 0, vermelho: 0 },
    mudas: emptyMudas(),
    mudasByObserver: {
      obs1: emptyMudas(),
      obs2: emptyMudas(),
      obs3: emptyMudas(),
      obs4: emptyMudas(),
      obs5: emptyMudas(),
    },
    stats: { cafes: 0, pizzas: 0, faturas: 0 },
    cockpitStats: {
      cli1: { listasConcluidas: 0, itensComprados: 0, ruturas: 0, totalGasto: 0 },
      cli2: { listasConcluidas: 0, itensComprados: 0, ruturas: 0, totalGasto: 0 },
      loja: { kanbansEmitidos: 0, caixasRepostas: 0, unidadesVendidas: 0 },
      caf: { cafesServidos: 0, pizzasServidas: 0, reclamacoes: 0, receitaBalcao: 0 },
      piz: { pizzasConfeccionadas: 0, basesPedidas: 0 },
      arm: { caixasDespachadas: 0, paletesDescarregadas: 0, encomendasAdmin: 0 },
      ent: { viagensCarrinha: 0, paletesExpedidas: 0, posAtendidas: 0 },
      adm: { posEmitidas: 0, tempoBurocraciaPerdido: 0, faturasConferidasValor: 0 },
      fab: { basesFabricadas: 0, valorFaturadoTotal: 0, posCumpridas: 0 },
    },
    agents: createInitialAgents(),
    auditLogs: [`[${formatLogTimestamp()}] [Sistema] Simulador iniciado. A aguardar arranque da ronda...`],
    notifications: [],
    stationNicknames: {},
    session: {
      isAuthenticated: false,
      userName: "Luís Carreiras",
      clientName: "Sessão Demonstrativa",
      eventCode: "INP-2026-X1",
      role: "admin",
      assignedPosto: "facilitador",
      validFrom: now - 3600000,
      validUntil: now + 30 * 24 * 3600000,
      isLocked: false,
      adminPasscode: "",
    },
    registry: {
      adminPin: "",
      events: [
        {
          id: "evt-default",
          eventCode: "INP-2026-X1",
          clientName: "Workshop Lean Operations",
          validFrom: now - 3600000,
          validUntil: now + 30 * 24 * 3600000,
          isLocked: false,
          trainerPin: "2026",
          participantPinRequired: false,
          participantPin: "",
          activeObserversCount: 5,
        },
      ],
      trainers: [
        { id: "trn-1", name: "Formador Inprooval", pin: "2026", active: true },
      ],
    },
  };
}

function getHumanDuration(
  round: 1 | 2,
  scenario: ScenarioType,
  segundosRonda2: number,
  multiplicadorR1 = 2.0
): number {
  let base = round === 1 ? Math.round(segundosRonda2 * multiplicadorR1) : segundosRonda2;
  if (scenario === "worst") {
    base = Math.round(base * 1.35) + Math.floor(Math.random() * 3);
  } else if (scenario === "best") {
    base = Math.max(2, Math.round(base * 0.75) - 1);
  } else {
    const jitter = Math.floor(Math.random() * 3) - 1;
    base = Math.max(2, base + jitter);
  }
  return base;
}

export function useLeanLabEngine() {
  const [state, setState] = useState<LeanLabState>(createInitialState);
  const agentCallbacksRef = useRef<Record<string, (() => void) | null>>({});
  const tabIdRef = useRef<string>(`tab-${Math.random().toString(36).slice(2, 10)}`);
  const isRemoteSyncRef = useRef<boolean>(false);
  const lastBroadcastJsonRef = useRef<string>("");
  const realtimeChannelRef = useRef<ReturnType<NonNullable<ReturnType<typeof getSupabaseClient>>["channel"]> | null>(null);
  const bcRef = useRef<BroadcastChannel | null>(null);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Sync session & registry from localStorage on mount
  useEffect(() => {
    try {
      const storedSession = localStorage.getItem("inprooval_lean_lab_session");
      const storedRegistry = localStorage.getItem("inprooval_lean_lab_registry");
      setState((prev) => {
        const nextReg = storedRegistry ? { ...prev.registry, ...JSON.parse(storedRegistry) } : prev.registry;
        const nextSess = storedSession ? { ...prev.session, ...JSON.parse(storedSession) } : prev.session;
        return { ...prev, session: nextSess, registry: nextReg };
      });
    } catch {
      // ignore storage errors
    }
  }, []);

  const persistSession = useCallback((session: LeanLabState["session"]) => {
    try {
      localStorage.setItem("inprooval_lean_lab_session", JSON.stringify(session));
    } catch {
      // ignore
    }
  }, []);

  const persistRegistry = useCallback((registry: AccessRegistry) => {
    try {
      localStorage.setItem("inprooval_lean_lab_registry", JSON.stringify(registry));
    } catch {
      // ignore
    }
  }, []);

  // Multi-tab & Multi-device Realtime Sync (Supabase Realtime + BroadcastChannel + Postgres Snapshot)
  const activeEventCode = (state.session.eventCode || "INP-2026-X1").toUpperCase();

  useEffect(() => {
    if (!state.session.isAuthenticated) return;

    const applyRemoteShared = (shared: Omit<LeanLabState, "session">) => {
      const json = JSON.stringify(shared);
      if (json === lastBroadcastJsonRef.current) return;
      lastBroadcastJsonRef.current = json;
      isRemoteSyncRef.current = true;
      setState((prev) => ({
        ...shared,
        session: prev.session,
      }));
    };

    // 1. Same-browser instant BroadcastChannel (isolated per eventCode)
    let bc: BroadcastChannel | null = null;
    if (typeof BroadcastChannel !== "undefined") {
      bc = new BroadcastChannel(`supermarket_play_sync_${activeEventCode}`);
      bc.onmessage = (ev) => {
        if (ev.data?.sender && ev.data.sender !== tabIdRef.current && ev.data?.shared) {
          applyRemoteShared(ev.data.shared);
        }
      };
      bcRef.current = bc;
    }

    // 2. Supabase Realtime channel + initial Postgres snapshot hydration (isolated per eventCode)
    const supabase = getSupabaseClient();
    let sbChannel: ReturnType<NonNullable<typeof supabase>["channel"]> | null = null;
    if (supabase) {
      Promise.resolve(
        supabase.rpc("rp_get_event_snapshot", { p_event_code: activeEventCode })
      )
        .then(({ data }) => {
          const row = Array.isArray(data) ? data[0] : data;
          if (row?.state_snapshot && typeof row.state_snapshot === "object") {
            applyRemoteShared(row.state_snapshot as Omit<LeanLabState, "session">);
          }
        })
        .catch(() => {
          // fallback to local state if RPC unavailable
        });

      sbChannel = supabase
        .channel(`supermarket-play:${activeEventCode}`)
        .on("broadcast", { event: "state_sync" }, ({ payload }) => {
          if (payload?.sender && payload.sender !== tabIdRef.current && payload?.shared) {
            applyRemoteShared(payload.shared);
          }
        })
        .subscribe();
      realtimeChannelRef.current = sbChannel;
    }

    return () => {
      if (bc) {
        bc.close();
        bcRef.current = null;
      }
      if (supabase && sbChannel) {
        supabase.removeChannel(sbChannel);
        realtimeChannelRef.current = null;
      }
    };
  }, [state.session.isAuthenticated, activeEventCode]);

  // Broadcast & debounce-persist operational state changes
  useEffect(() => {
    if (!state.session.isAuthenticated) return;
    if (isRemoteSyncRef.current) {
      isRemoteSyncRef.current = false;
      return;
    }

    const { session: _omitSession, ...shared } = state;
    void _omitSession;
    const json = JSON.stringify(shared);
    if (json === lastBroadcastJsonRef.current) return;
    lastBroadcastJsonRef.current = json;

    // Instant local tab sync
    try {
      bcRef.current?.postMessage({ sender: tabIdRef.current, shared });
    } catch {
      // ignore
    }

    // Instant Supabase Realtime broadcast
    try {
      realtimeChannelRef.current?.send({
        type: "broadcast",
        event: "state_sync",
        payload: { sender: tabIdRef.current, shared },
      });
    } catch {
      // ignore
    }

    // Debounced Postgres snapshot persistence
    const supabase = getSupabaseClient();
    if (supabase) {
      if (saveTimerRef.current) clearTimeout(saveTimerRef.current);
      saveTimerRef.current = setTimeout(() => {
        Promise.resolve(
          supabase.rpc("rp_save_event_snapshot", {
            p_event_code: activeEventCode,
            p_round_number: shared.round,
            p_company_name: shared.companyName ?? "",
            p_state: shared,
          })
        ).catch(() => {});
      }, 1000);
    }
  }, [state, activeEventCode]);

  // Main simulation tick (1s simulated per tick, scaled by simulationSpeed 1x..20x)
  useEffect(() => {
    const tickMs = Math.max(50, Math.round(1000 / Math.max(1, Math.min(20, state.simulationSpeed))));
    const interval = setInterval(() => {
      setState((prev) => {
        if (!prev.timerRunning && !prev.swarmRunning && prev.coffeeSlots.length === 0 && prev.ovenTimer === 0 && prev.admin.encomendasPendentes.length === 0) {
          return prev;
        }

        const next: LeanLabState = structuredClone(prev);
        const nowStr = formatLogTimestamp();
        const pushLog = (msg: string) => {
          next.auditLogs = [`[${nowStr}] [Motor Simulação] ${msg}`, ...next.auditLogs.slice(0, 49)];
        };

        // 1. Timer countdown
        if (next.timerRunning && next.timerSeconds > 0) {
          next.timerSeconds -= 1;

          // Record telemetry every 30s or at minute boundaries
          if (next.timerSeconds % 30 === 0) {
            const min = Math.max(0, Math.min(15, +((900 - next.timerSeconds) / 60).toFixed(2)));
            const tot = next.vendasReais + next.vendasPerdidas;
            const nivel = tot > 0 ? Math.round((next.vendasReais / tot) * 100) : 100;
            const ruturas = Object.values(next.stocksLoja).filter((s) => s === 0).length;
            const point: TelemetryPoint = {
              minuto: min,
              vendasReais: Math.round(next.vendasReais / 1000),
              vendasPerdidas: Math.round(next.vendasPerdidas / 1000),
              nivelServico: nivel,
              ruturasLoja: ruturas,
              listasConcluidas: next.listasConcluidas,
              burocraciaAdmin: next.cockpitStats.adm.tempoBurocraciaPerdido,
              filaPizzaria: next.pizzaria.bases === 0 ? 3 : 0,
              reclamacoesCaf: next.cockpitStats.caf.reclamacoes,
            };
            const idx = next.telemetriaMinuto.findIndex((p) => Math.abs(p.minuto - min) < 0.05);
            if (idx >= 0) next.telemetriaMinuto[idx] = point;
            else next.telemetriaMinuto.push(point);
            next.telemetriaMinuto.sort((a, b) => a.minuto - b.minuto);

            if (next.timerSeconds % 60 === 0) {
              const pedidosPend = next.reposicaoLoja.pedidosPendentes.length;
              const adminPend = next.admin.encomendasPendentes.length;
              if (next.round === 1) {
                if (ruturas >= 2 || next.pizzaria.bases === 0 || adminPend >= 2 || next.cockpitStats.caf.reclamacoes >= 2 || next.scenario === "worst") {
                  next.voe.vermelho += 1;
                } else if (ruturas === 1 || adminPend === 1 || pedidosPend > 0) {
                  next.voe.amarelo += 1;
                } else {
                  next.voe.verde += 1;
                }
              } else {
                if (next.scenario === "worst" && (ruturas > 1 || pedidosPend > 2)) {
                  next.voe.amarelo += 1;
                } else {
                  next.voe.verde += 1;
                }
              }
            }
          }

          if (next.timerSeconds === 60) {
            AudioEngine.playTimerBeep();
            pushNotif(next, "all", "1 Minuto Restante", "Resta apenas 1 minuto para o encerramento da ronda.", "aviso");
          }

          if (next.timerSeconds === 0) {
            next.timerRunning = false;
            next.swarmRunning = false;
            Object.values(next.agents).forEach((ag) => {
              ag.state = "idle";
              ag.task = "Ronda Concluída (Em Reunião)";
              ag.timer = 0;
              ag.total = 0;
            });
            pushLog(`RONDA ${next.round} ENCERRADA ÀS 00:00: Operação cessada em todos os postos.`);
            pushNotif(next, "all", "Tempo Esgotado", `Ronda ${next.round} encerrada às 00:00. Passe para a Torre de Controlo.`, "alerta");
            AudioEngine.playBell();
            setTimeout(() => AudioEngine.playTimerBeep(), 400);
          }
        }

        // 2. Coffee slots countdown
        if (next.coffeeSlots.length > 0) {
          next.coffeeSlots = next.coffeeSlots
            .map((t) => t - 1)
            .filter((t) => {
              if (t <= 0) {
                next.stats.cafes += 1;
                next.cockpitStats.caf.cafesServidos += 1;
                next.cockpitStats.caf.receitaBalcao += 1000;
                AudioEngine.playTimerBeep();
                return false;
              }
              return true;
            });
        }

        // 3. Oven countdown
        if (next.ovenTimer > 0) {
          next.ovenTimer -= 1;
          if (next.ovenTimer === 0 && next.ovenPizzaType) {
            const pType = next.ovenPizzaType;
            next.balcao[pType] += 1;
            next.stats.pizzas += 1;
            next.cockpitStats.piz.pizzasConfeccionadas += 1;
            next.ovenPizzaType = null;
            AudioEngine.playTimerBeep();
            pushNotif(next, "cafetaria", "Pizza Pronta no Balcão", `Pizza ${pType === "margarita" ? "Margarita" : "Pepperoni"} cozida e disponível.`, "sucesso");
            pushLog(`Pizza ${pType === "margarita" ? "Margarita" : "Pepperoni"} cozida e colocada no balcão.`);
          }
        }

        // 4. Admin bureaucratic stamp countdown
        if (next.admin.encomendasPendentes.length > 0) {
          next.admin.encomendasPendentes.forEach((enc) => {
            if (enc.tempoAprovacao > 0) {
              enc.tempoAprovacao -= 1;
              next.cockpitStats.adm.tempoBurocraciaPerdido += 1;
            }
          });
        }

        // 5. Autonomous Swarm Engine (10 Agents)
        if (next.swarmRunning) {
          const assign = (key: string, desc: string, dur: number, cb: () => void) => {
            const ag = next.agents[key];
            if (!ag) return;
            ag.state = "busy";
            ag.task = desc;
            ag.timer = dur;
            ag.total = dur;
            agentCallbacksRef.current[key] = cb;
          };

          const runCompletion = (key: string) => {
            if (key === "cli1" || key === "cli2") {
              const cliNum = key === "cli1" ? 1 : 2;
              const cli = next.clientes[cliNum];
              const lista = LISTAS_CLIENTES[cli.listaIdx % LISTAS_CLIENTES.length];
              if (!cli.itensPendentes) {
                cli.itensPendentes = [...lista.itens];
                cli.ruturasNestaLista = 0;
                cli.esperasCafetaria = 0;
                cli.prontoParaCheckOut = false;
              }
              if (cli.prontoParaCheckOut) {
                if (next.listasConcluidas >= 20) return;
                const dur = getHumanDuration(next.round, next.scenario, 5, 1.8);
                assign(key, `A caminhar à caixa (Check-Out #${lista.id})`, dur, () => {
                  setState((s) => {
                    if (s.listasConcluidas >= 20) return s;
                    const u = structuredClone(s);
                    const c = u.clientes[cliNum];
                    const hasCriticalRutura = c.ruturasNestaLista >= 2 || (u.scenario === "worst" && c.ruturasNestaLista >= 1);
                    const hasDelay = c.ruturasNestaLista === 1 || c.esperasCafetaria >= 1;
                    const autoVoc: VocColor = hasCriticalRutura
                      ? "vermelho"
                      : hasDelay || (u.round === 1 && u.scenario !== "best")
                      ? "amarelo"
                      : "verde";
                    u.voc[autoVoc] += 1;
                    u.listasConcluidas += 1;
                    u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].listasConcluidas += 1;
                    const nextIdx = u.nextListaSeq < 20 ? u.nextListaSeq : (c.listaIdx + 2) % 20;
                    if (u.nextListaSeq < 20) u.nextListaSeq += 1;
                    c.listaIdx = nextIdx;
                    c.itensPendentes = null;
                    c.itensConcluidosIdx = [];
                    c.itensFaltaIdx = [];
                    c.prontoParaCheckOut = false;
                    c.ruturasNestaLista = 0;
                    c.esperasCafetaria = 0;
                    u.auditLogs = [`[${formatLogTimestamp()}] [Agente Cliente ${cliNum}] Check-Out #${lista.id} (VOC: ${autoVoc.toUpperCase()})`, ...u.auditLogs.slice(0, 49)];
                    return u;
                  });
                });
                return;
              }
              if (cli.itensPendentes.length > 0) {
                const currentItemIdx = lista.itens.length - cli.itensPendentes.length;
                const item = cli.itensPendentes.shift()!;
                if (cli.itensPendentes.length === 0) cli.prontoParaCheckOut = true;
                if (item.tipo === "loja") {
                  const prod = PRODUTOS_DB.find((p) => p.id === item.id) || { nome: item.id };
                  const dur = getHumanDuration(next.round, next.scenario, 3, 2.0);
                  assign(key, `A caminhar ao linear de ${prod.nome}`, dur, () => {
                    setState((s) => {
                      const u = structuredClone(s);
                      const c = u.clientes[cliNum];
                      if ((u.stocksLoja[item.id] || 0) >= item.qtd) {
                        u.stocksLoja[item.id] -= item.qtd;
                        u.vendasReais += item.qtd * 1000;
                        u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].itensComprados += item.qtd;
                        u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].totalGasto += item.qtd * 1000;
                        u.cockpitStats.loja.unidadesVendidas += item.qtd;
                        if (!c.itensConcluidosIdx.includes(currentItemIdx)) c.itensConcluidosIdx.push(currentItemIdx);
                      } else {
                        u.vendasPerdidas += item.qtd * 1000;
                        u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].ruturas += item.qtd;
                        c.ruturasNestaLista += item.qtd;
                        if (!c.itensFaltaIdx.includes(currentItemIdx)) c.itensFaltaIdx.push(currentItemIdx);
                        u.alarmActive = true;
                        AudioEngine.playBell();
                        pushNotif(u, "loja", "Campainha de Rutura", `Cliente ${cliNum} encontrou falta de ${prod.nome} no linear.`, "alerta");
                        u.auditLogs = [`[${formatLogTimestamp()}] [Agente Cliente ${cliNum}] Rutura em ${prod.nome}! Campainha acionada`, ...u.auditLogs.slice(0, 49)];
                      }
                      return u;
                    });
                  });
                } else {
                  const dur = getHumanDuration(next.round, next.scenario, 4, 1.8);
                  assign(key, `A ir ao balcão pedir ${item.nome || "cafetaria"}`, dur, () => {
                    setState((s) => {
                      const u = structuredClone(s);
                      const c = u.clientes[cliNum];
                      if (item.id === "cafe") {
                        if (u.coffeeSlots.length < 2) {
                          u.coffeeSlots.push(20);
                          u.vendasReais += 1000;
                          u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].itensComprados += item.qtd;
                          u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].totalGasto += 1000;
                          if (!c.itensConcluidosIdx.includes(currentItemIdx)) c.itensConcluidosIdx.push(currentItemIdx);
                        } else {
                          c.esperasCafetaria += 1;
                          if (!c.itensFaltaIdx.includes(currentItemIdx)) c.itensFaltaIdx.push(currentItemIdx);
                        }
                      } else if (item.id.includes("pizza")) {
                        const pType = item.id.replace("pizza_", "") as "margarita" | "pepperoni";
                        if (u.balcao[pType] > 0) {
                          u.balcao[pType] -= 1;
                          u.vendasReais += 1000;
                          u.cockpitStats.caf.pizzasServidas += 1;
                          u.cockpitStats.caf.receitaBalcao += 1000;
                          u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].itensComprados += item.qtd;
                          u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].totalGasto += 1000;
                          if (!c.itensConcluidosIdx.includes(currentItemIdx)) c.itensConcluidosIdx.push(currentItemIdx);
                        } else {
                          c.esperasCafetaria += 1;
                          u.cockpitStats.caf.reclamacoes += 1;
                          if (!c.itensFaltaIdx.includes(currentItemIdx)) c.itensFaltaIdx.push(currentItemIdx);
                        }
                      } else {
                        u.balcao.pasteis = Math.max(0, u.balcao.pasteis - item.qtd);
                        u.vendasReais += item.qtd * 1000;
                        u.cockpitStats.caf.receitaBalcao += item.qtd * 1000;
                        u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].itensComprados += item.qtd;
                        u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].totalGasto += item.qtd * 1000;
                        if (!c.itensConcluidosIdx.includes(currentItemIdx)) c.itensConcluidosIdx.push(currentItemIdx);
                      }
                      return u;
                    });
                  });
                }
              }
            } else if (key === "loja") {
              if (next.reposicaoLoja.entregasEmTransito.length > 0) {
                const entrega = next.reposicaoLoja.entregasEmTransito[0];
                assign("loja", `A receber e repor ${entrega.prodNome} (+${entrega.qtd})`, getHumanDuration(next.round, next.scenario, 4, 1.8), () => {
                  setState((s) => {
                    const u = structuredClone(s);
                    const idx = u.reposicaoLoja.entregasEmTransito.findIndex((e) => e.id === entrega.id);
                    if (idx >= 0) {
                      const e = u.reposicaoLoja.entregasEmTransito.splice(idx, 1)[0];
                      u.stocksLoja[e.prodId] = Math.min(4, (u.stocksLoja[e.prodId] || 0) + e.qtd);
                      u.cockpitStats.loja.caixasRepostas += 1;
                    }
                    return u;
                  });
                });
                return;
              }
              const lowItem = PRODUTOS_DB.find((p) => {
                const stk = next.stocksLoja[p.id] || 0;
                const pend =
                  next.reposicaoLoja.pedidosPendentes.some((x) => x.prodId === p.id) ||
                  next.reposicaoLoja.entregasEmTransito.some((x) => x.prodId === p.id);
                return stk <= 1 && !pend;
              });
              if (lowItem) {
                assign("loja", `A emitir Kanban de ${lowItem.nome}`, getHumanDuration(next.round, next.scenario, 2, 1.5), () => {
                  setState((s) => {
                    const u = structuredClone(s);
                    u.reposicaoLoja.pedidosPendentes.push({
                      id: `KAN-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
                      prodId: lowItem.id,
                      prodNome: lowItem.nome,
                      qtd: 2,
                      timestamp: new Date().toLocaleTimeString("pt-PT"),
                    });
                    u.cockpitStats.loja.kanbansEmitidos += 1;
                    pushNotif(u, "armazem", "Novo Kanban da Loja", `Repor ${lowItem.nome} (+2 un.) para o linear.`, "aviso");
                    return u;
                  });
                });
                return;
              }
              assign("loja", "A percorrer os lineares em auditoria 5S", 4, () => {});
            } else if (key === "caf") {
              assign("caf", next.coffeeSlots.length > 0 ? "A monitorizar extração de café (20s)" : "Balcão limpo e chávenas organizadas", 3, () => {});
            } else if (key === "piz") {
              if (next.pizzaria.entregasRecebidas.length > 0) {
                const ent = next.pizzaria.entregasRecebidas[0];
                assign("piz", "A conferir guia e arrumar bases no frio", getHumanDuration(next.round, next.scenario, 3, 2.2), () => {
                  setState((s) => {
                    const u = structuredClone(s);
                    const idx = u.pizzaria.entregasRecebidas.findIndex((e) => e.id === ent.id);
                    if (idx >= 0) {
                      const e = u.pizzaria.entregasRecebidas.splice(idx, 1)[0];
                      u.pizzaria.bases += e.qtd;
                    }
                    return u;
                  });
                });
                return;
              }
              if (next.pizzaria.bases < 2 && next.admin.encomendasPendentes.length === 0 && next.fabrica.posPendentes.length === 0) {
                assign("piz", "A deslocar-se ao Admin com requisição de bases", getHumanDuration(next.round, next.scenario, 2, 3.0), () => {
                  setState((s) => {
                    const u = structuredClone(s);
                    u.admin.encomendasPendentes.push({
                      id: `ENC-${Date.now()}`,
                      tipo: "pizzaria_bases",
                      prodNome: "Bases de Pizza",
                      qtd: 4,
                      tempoAprovacao: u.round === 1 ? 10 : 0,
                    });
                    u.cockpitStats.piz.basesPedidas += 4;
                    pushNotif(u, "administrativo", "Requisição de Bases", "Pizzaria solicitou 4 bases de pizza.", "aviso");
                    return u;
                  });
                });
                return;
              }
              if ((next.balcao.margarita < 1 || next.balcao.pepperoni < 1) && next.ovenTimer === 0 && next.pizzaria.bases >= 1) {
                const tipo = next.balcao.margarita < 1 ? "margarita" : "pepperoni";
                assign("piz", `A montar ingredientes de pizza ${tipo}`, getHumanDuration(next.round, next.scenario, 5, 2.2), () => {
                  setState((s) => {
                    const u = structuredClone(s);
                    if (u.pizzaria.bases >= 1 && u.ovenTimer === 0) {
                      u.pizzaria.bases -= 1;
                      u.pizzaria.queijo = Math.max(0, u.pizzaria.queijo - 4);
                      u.pizzaria.tomate = Math.max(0, u.pizzaria.tomate - 2);
                      u.ovenTimer = 20;
                      u.ovenPizzaType = tipo;
                    }
                    return u;
                  });
                });
                return;
              }
              assign("piz", next.ovenTimer > 0 ? `Forno a cozer pizza (${next.ovenTimer}s)` : "Bancada de confeção pronta", 3, () => {});
            } else if (key === "arm") {
              if (next.armazem.paletesCais.length > 0) {
                const pal = next.armazem.paletesCais[0];
                assign("arm", "A descarregar carrinha e arrumar nas estantes", getHumanDuration(next.round, next.scenario, 6, 2.2), () => {
                  setState((s) => {
                    const u = structuredClone(s);
                    const idx = u.armazem.paletesCais.findIndex((p) => p.id === pal.id);
                    if (idx >= 0) {
                      const p = u.armazem.paletesCais.splice(idx, 1)[0];
                      u.stocksArmazem[p.prodId] = (u.stocksArmazem[p.prodId] || 0) + p.qtd;
                      u.cockpitStats.arm.paletesDescarregadas += 1;
                    }
                    return u;
                  });
                });
                return;
              }
              if (next.reposicaoLoja.pedidosPendentes.length > 0) {
                const ped = next.reposicaoLoja.pedidosPendentes[0];
                if ((next.stocksArmazem[ped.prodId] || 0) >= ped.qtd) {
                  assign("arm", `A retirar 2x ${ped.prodNome} e transportar à Loja`, getHumanDuration(next.round, next.scenario, 4, 2.2), () => {
                    setState((s) => {
                      const u = structuredClone(s);
                      const idx = u.reposicaoLoja.pedidosPendentes.findIndex((x) => x.id === ped.id);
                      if (idx >= 0 && (u.stocksArmazem[ped.prodId] || 0) >= ped.qtd) {
                        const p = u.reposicaoLoja.pedidosPendentes.splice(idx, 1)[0];
                        u.stocksArmazem[p.prodId] -= p.qtd;
                        u.reposicaoLoja.entregasEmTransito.push(p);
                        u.cockpitStats.arm.caixasDespachadas += 1;
                        pushNotif(u, "loja", "Entrega do Armazém", `${p.prodNome} (+2 un.) pronta para repor no linear.`, "sucesso");
                      }
                      return u;
                    });
                  });
                  return;
                } else {
                  assign("arm", `A caminhar ao Admin com Encomenda de ${ped.prodNome}`, getHumanDuration(next.round, next.scenario, 3, 2.5), () => {
                    setState((s) => {
                      const u = structuredClone(s);
                      u.admin.encomendasPendentes.push({
                        id: `ENC-${Date.now()}`,
                        tipo: "armazem",
                        prodId: ped.prodId,
                        prodNome: ped.prodNome,
                        qtd: 4,
                        tempoAprovacao: u.round === 1 ? 10 : 0,
                      });
                      u.cockpitStats.arm.encomendasAdmin += 1;
                      return u;
                    });
                  });
                  return;
                }
              }
              assign("arm", "Estantes organizadas e inventário conferido", 4, () => {});
            } else if (key === "ent") {
              if (next.entreposto.posPendentes.length > 0) {
                const po = next.entreposto.posPendentes[0];
                assign("ent", "A conduzir carrinha com paletes até ao Armazém", getHumanDuration(next.round, next.scenario, 8, 2.0), () => {
                  setState((s) => {
                    const u = structuredClone(s);
                    const idx = u.entreposto.posPendentes.findIndex((x) => x.id === po.id);
                    if (idx >= 0) {
                      const item = u.entreposto.posPendentes.splice(idx, 1)[0];
                      u.armazem.paletesCais.push({
                        id: `PAL-${Date.now()}`,
                        prodId: item.prodId || "p1",
                        prodNome: item.prodNome,
                        qtd: item.qtd,
                      });
                      u.cockpitStats.ent.viagensCarrinha += 1;
                      u.cockpitStats.ent.paletesExpedidas += 1;
                      u.cockpitStats.ent.posAtendidas += 1;
                    }
                    return u;
                  });
                });
                return;
              }
              assign("ent", "Cais e plataforma logística desimpedidos", 4, () => {});
            } else if (key === "adm") {
              if (next.admin.faturasPendentes.length > 0) {
                const fat = next.admin.faturasPendentes[0];
                assign("adm", `A conferir fatura ${fat.id} c/ IVA 23%`, getHumanDuration(next.round, next.scenario, 3, 2.0), () => {
                  setState((s) => {
                    const u = structuredClone(s);
                    const idx = u.admin.faturasPendentes.findIndex((f) => f.id === fat.id);
                    if (idx >= 0) {
                      const f = u.admin.faturasPendentes.splice(idx, 1)[0];
                      u.cockpitStats.adm.faturasConferidasValor += f.valorComIva;
                    }
                    return u;
                  });
                });
                return;
              }
              if (next.admin.encomendasPendentes.length > 0) {
                const enc = next.admin.encomendasPendentes[0];
                if (enc.tempoAprovacao > 0) {
                  assign("adm", `Burocracia: A aguardar carimbo (${enc.tempoAprovacao}s)`, 2, () => {});
                  return;
                }
                assign("adm", "A emitir Purchase Order ao fornecedor", getHumanDuration(next.round, next.scenario, 2, 2.0), () => {
                  setState((s) => {
                    const u = structuredClone(s);
                    const idx = u.admin.encomendasPendentes.findIndex((e) => e.id === enc.id);
                    if (idx >= 0) {
                      const e = u.admin.encomendasPendentes.splice(idx, 1)[0];
                      u.cockpitStats.adm.posEmitidas += 1;
                      if (e.tipo === "armazem") {
                        u.entreposto.posPendentes.push({ id: `PO-${Date.now()}`, prodId: e.prodId, prodNome: e.prodNome, qtd: e.qtd, origem: "Armazém" });
                        pushNotif(u, "entreposto", "Nova PO Recebida", `Preparar palete de ${e.prodNome} (${e.qtd} un.).`, "info");
                      } else {
                        u.fabrica.posPendentes.push({ id: `PO-${Date.now()}`, prodNome: e.prodNome, qtd: e.qtd, origem: "Pizzaria" });
                        pushNotif(u, "fabrica", "Nova PO da Pizzaria", `Fabricar ${e.qtd}x ${e.prodNome}.`, "info");
                      }
                    }
                    return u;
                  });
                });
                return;
              }
              assign("adm", "Secretaria e pastas documentais em ordem", 4, () => {});
            } else if (key === "fab") {
              if (next.fabrica.posPendentes.length > 0) {
                const po = next.fabrica.posPendentes[0];
                const dur = next.round === 1 ? 18 : 6;
                assign("fab", "A fabricar bases e expedir c/ Fatura 23% IVA", dur, () => {
                  setState((s) => {
                    const u = structuredClone(s);
                    const idx = u.fabrica.posPendentes.findIndex((p) => p.id === po.id);
                    if (idx >= 0) {
                      const p = u.fabrica.posPendentes.splice(idx, 1)[0];
                      const val = p.qtd * 1000;
                      const valIva = Math.round(val * 1.23);
                      const fatId = `FT-${Math.floor(100 + Math.random() * 899)}`;
                      u.pizzaria.entregasRecebidas.push({ id: `ENT-${Date.now()}`, qtd: p.qtd, faturaId: fatId, valor: valIva });
                      u.admin.faturasPendentes.push({ id: fatId, origem: "Fábrica", valorSemIva: val, valorComIva: valIva });
                      pushNotif(u, "pizzaria", "Entrega da Fábrica", `Guia ${fatId}: +${p.qtd} bases prontas a conferir.`, "sucesso");
                      pushNotif(u, "administrativo", "Fatura para Conferir", `Fatura ${fatId} (${valIva} € c/ IVA) recebida.`, "info");
                      u.cockpitStats.fab.basesFabricadas += p.qtd;
                      u.cockpitStats.fab.valorFaturadoTotal += valIva;
                      u.cockpitStats.fab.posCumpridas += 1;
                      u.stats.faturas += 1;
                    }
                    return u;
                  });
                });
                return;
              }
              assign("fab", "Linha de produção em manutenção preventiva", 4, () => {});
            } else if (key === "obs") {
              assign("obs", "A percorrer o Gemba da sala em auditoria Lean", 6, () => {
                setState((s) => {
                  const u = structuredClone(s);
                  if (u.vendasPerdidas > 0 && Math.random() > 0.4) u.mudasByObserver.obs1.defeitos += 1;
                  if (u.admin.encomendasPendentes.length > 0 && Math.random() > 0.4) u.mudasByObserver.obs1.sobreprocessamento += 1;
                  if (u.armazem.paletesCais.length > 0 && Math.random() > 0.4) u.mudasByObserver.obs1.espera += 1;
                  u.mudas = recomputeTotalMudas(u.mudasByObserver);
                  return u;
                });
              });
            }
          };

          Object.keys(next.agents).forEach((key) => {
            const ag = next.agents[key];
            if (ag.state === "busy") {
              ag.timer -= 1;
              if (ag.timer <= 0) {
                ag.state = "idle";
                const cb = agentCallbacksRef.current[key];
                agentCallbacksRef.current[key] = null;
                if (cb) setTimeout(cb, 0);
              }
            } else {
              runCompletion(key);
            }
          });
        }

        return next;
      });
    }, tickMs);

    return () => clearInterval(interval);
  }, [state.simulationSpeed]);

  // Manual Actions
  const actions = {
    switchPosto: (posto: PostoId) =>
      setState((s) => ({ ...s, session: { ...s.session, assignedPosto: posto } })),

    setScenario: (scenario: ScenarioType) =>
      setState((s) => ({ ...s, scenario })),

    setCompanyName: (companyName: string) =>
      setState((s) => ({ ...s, companyName })),

    setSimulationSpeed: (speed: number) =>
      setState((s) => ({ ...s, simulationSpeed: Math.max(1, Math.min(20, Math.round(speed))) })),

    toggleSwarmPanel: () =>
      setState((s) => ({ ...s, swarmPanelOpen: !s.swarmPanelOpen })),

    toggleTimer: () => {
      AudioEngine.unlock();
      setState((s) => {
        const starting = !s.timerRunning;
        const m = String(Math.floor(s.timerSeconds / 60)).padStart(2, "0");
        const sec = String(s.timerSeconds % 60).padStart(2, "0");
        return {
          ...s,
          timerRunning: starting,
          auditLogs: [
            `[${formatLogTimestamp()}] [${formatActorLabel(s)}] ${
              starting
                ? `RONDA ${s.round} INICIADA (${m}:${sec})`
                : `RONDA ${s.round} PARADA / PAUSADA (${m}:${sec})`
            }`,
            ...s.auditLogs.slice(0, 49),
          ],
        };
      });
    },

    toggleAgentSwarm: () => {
      AudioEngine.unlock();
      setState((s) => {
        const activating = !s.swarmRunning;
        const agents = structuredClone(s.agents);
        if (!activating) {
          Object.values(agents).forEach((ag) => {
            ag.state = "idle";
            ag.task = "Parado";
            ag.timer = 0;
            ag.total = 0;
          });
          agentCallbacksRef.current = {};
        }
        return {
          ...s,
          swarmRunning: activating,
          timerRunning: activating ? true : s.timerRunning,
          swarmPanelOpen: activating ? true : s.swarmPanelOpen,
          agents,
          auditLogs: [
            `[${formatLogTimestamp()}] [${formatActorLabel(s)}] ${activating ? "SIMULAÇÃO AUTOMÁTICA ATIVADA: 10 agentes a simular tarefas físicas" : "Simulação Automática pausada"}`,
            ...s.auditLogs.slice(0, 49),
          ],
        };
      });
    },

    toggleRoundMode: () =>
      setState((s) => ({
        ...s,
        round: s.round === 1 ? 2 : 1,
        auditLogs: [
          `[${formatLogTimestamp()}] [${formatActorLabel(s)}] Modo alterado para Ronda ${s.round === 1 ? 2 : 1}`,
          ...s.auditLogs.slice(0, 49),
        ],
      })),

    resetSimulation: () => setState(createInitialState()),

    clearLogs: () => setState((s) => ({ ...s, auditLogs: [] })),

    dismissAlarm: () => setState((s) => ({ ...s, alarmActive: false })),

    dismissNotification: (id: string) =>
      setState((s) => ({
        ...s,
        notifications: s.notifications.map((n) => (n.id === id ? { ...n, dismissed: true } : n)),
      })),

    triggerBellAlarm: (origin: string) => {
      AudioEngine.unlock();
      AudioEngine.playBell();
      setState((s) => {
        const u = structuredClone(s);
        u.alarmActive = true;
        u.alarmMessage = `ALERTA DE RUTURA DE STOCK DETETADA (${origin})`;
        pushNotif(u, "loja", "Campainha de Rutura Acionada", `${origin} sinalizou falta de produto nos lineares.`, "alerta");
        u.auditLogs = [`[${formatLogTimestamp()}] [${formatActorLabel(s)}] Campainha de rutura acionada (${origin})`, ...u.auditLogs.slice(0, 49)];
        return u;
      });
    },

    setReflection: (key: "q1" | "q2" | "q3" | "q4", val: string) =>
      setState((s) => ({ ...s, respostasReuniao: { ...s.respostasReuniao, [key]: val } })),

    // Cliente actions
    comprarItemCliente: (cliNum: 1 | 2, itemIdx: number) =>
      setState((s) => {
        const u = structuredClone(s);
        const cli = u.clientes[cliNum];
        const lista = LISTAS_CLIENTES[cli.listaIdx % LISTAS_CLIENTES.length];
        const item = lista.itens[itemIdx];
        if (!item || cli.itensConcluidosIdx.includes(itemIdx)) return s;

        if (item.tipo === "loja") {
          if ((u.stocksLoja[item.id] || 0) >= item.qtd) {
            u.stocksLoja[item.id] -= item.qtd;
            u.vendasReais += item.qtd * 1000;
            u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].itensComprados += item.qtd;
            u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].totalGasto += item.qtd * 1000;
            u.cockpitStats.loja.unidadesVendidas += item.qtd;
            cli.itensConcluidosIdx.push(itemIdx);
          } else {
            u.alarmActive = true;
            u.vendasPerdidas += item.qtd * 1000;
            u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].ruturas += item.qtd;
            cli.ruturasNestaLista += item.qtd;
            cli.itensFaltaIdx.push(itemIdx);
          }
        } else {
          if (item.id === "cafe") {
            u.vendasReais += 1000;
          } else if (item.id.includes("pizza")) {
            const pType = item.id.replace("pizza_", "") as "margarita" | "pepperoni";
            if (u.balcao[pType] > 0) u.balcao[pType] -= 1;
            u.vendasReais += 1000;
          } else {
            u.balcao.pasteis = Math.max(0, u.balcao.pasteis - item.qtd);
            u.vendasReais += item.qtd * 1000;
          }
          u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].itensComprados += item.qtd;
          u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].totalGasto += item.qtd * 1000;
          cli.itensConcluidosIdx.push(itemIdx);
        }
        return u;
      }),

    marcarFaltaCliente: (cliNum: 1 | 2, itemIdx: number) =>
      setState((s) => {
        const u = structuredClone(s);
        const cli = u.clientes[cliNum];
        const lista = LISTAS_CLIENTES[cli.listaIdx % LISTAS_CLIENTES.length];
        const item = lista.itens[itemIdx];
        if (!item || cli.itensFaltaIdx.includes(itemIdx)) return s;
        u.vendasPerdidas += item.qtd * 1000;
        u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].ruturas += item.qtd;
        cli.ruturasNestaLista += item.qtd;
        cli.itensFaltaIdx.push(itemIdx);
        u.alarmActive = true;
        return u;
      }),

    setClienteVoc: (cliNum: 1 | 2, cor: VocColor) =>
      setState((s) => {
        const u = structuredClone(s);
        u.clientes[cliNum].satisfacaoTemp = cor;
        return u;
      }),

    concluirListaCliente: (cliNum: 1 | 2) =>
      setState((s) => {
        if (s.listasConcluidas >= 20) return s;
        const u = structuredClone(s);
        const cli = u.clientes[cliNum];
        u.voc[cli.satisfacaoTemp] += 1;
        u.listasConcluidas += 1;
        u.cockpitStats[cliNum === 1 ? "cli1" : "cli2"].listasConcluidas += 1;
        const nextIdx = u.nextListaSeq < 20 ? u.nextListaSeq : (cli.listaIdx + 2) % 20;
        if (u.nextListaSeq < 20) u.nextListaSeq += 1;
        cli.listaIdx = nextIdx;
        cli.itensConcluidosIdx = [];
        cli.itensFaltaIdx = [];
        cli.ruturasNestaLista = 0;
        return u;
      }),

    // Loja actions
    solicitarReposicaoLinear: (prodId: string) =>
      setState((s) => {
        const u = structuredClone(s);
        const prod = PRODUTOS_DB.find((p) => p.id === prodId);
        if (!prod) return s;
        u.reposicaoLoja.pedidosPendentes.push({
          id: `KAN-${Date.now()}-${Math.random().toString(36).slice(2, 5)}`,
          prodId: prod.id,
          prodNome: prod.nome,
          qtd: 2,
          timestamp: new Date().toLocaleTimeString("pt-PT"),
        });
        u.cockpitStats.loja.kanbansEmitidos += 1;
        pushNotif(u, "armazem", "Novo Kanban da Loja", `Repor ${prod.nome} (+2 un.) para o linear.`, "aviso");
        return u;
      }),

    solicitarReposicaoTodosBaixos: () =>
      setState((s) => {
        const u = structuredClone(s);
        PRODUTOS_DB.forEach((p) => {
          const stk = u.stocksLoja[p.id] || 0;
          const pend =
            u.reposicaoLoja.pedidosPendentes.some((x) => x.prodId === p.id) ||
            u.reposicaoLoja.entregasEmTransito.some((x) => x.prodId === p.id);
          if (stk <= 2 && !pend) {
            u.reposicaoLoja.pedidosPendentes.push({
              id: `KAN-${Date.now()}-${p.id}`,
              prodId: p.id,
              prodNome: p.nome,
              qtd: 2,
              timestamp: new Date().toLocaleTimeString("pt-PT"),
            });
            u.cockpitStats.loja.kanbansEmitidos += 1;
          }
        });
        return u;
      }),

    receberReposicaoLoja: (entregaId: string) =>
      setState((s) => {
        const u = structuredClone(s);
        const idx = u.reposicaoLoja.entregasEmTransito.findIndex((e) => e.id === entregaId);
        if (idx >= 0) {
          const e = u.reposicaoLoja.entregasEmTransito.splice(idx, 1)[0];
          u.stocksLoja[e.prodId] = Math.min(4, (u.stocksLoja[e.prodId] || 0) + e.qtd);
          u.cockpitStats.loja.caixasRepostas += 1;
        }
        return u;
      }),

    // Cafetaria actions
    tirarCafe: () =>
      setState((s) => {
        if (s.coffeeSlots.length >= 2) return s;
        const u = structuredClone(s);
        u.coffeeSlots.push(20);
        return u;
      }),

    pedirPizzaUrgenteCafetaria: (tipo: "margarita" | "pepperoni") =>
      setState((s) => {
        const u = structuredClone(s);
        pushNotif(u, "pizzaria", "Pedido Urgente da Cafetaria", `Solicitada Pizza ${tipo === "margarita" ? "Margarita" : "Pepperoni"} para o balcão.`, "alerta");
        u.auditLogs = [`[${formatLogTimestamp()}] [${formatActorLabel(s)}] Pedido urgente de Pizza ${tipo} enviado à Pizzaria.`, ...u.auditLogs.slice(0, 49)];
        return u;
      }),

    registarReclamacaoCafetaria: () =>
      setState((s) => {
        const u = structuredClone(s);
        u.cockpitStats.caf.reclamacoes += 1;
        return u;
      }),

    // Pizzaria actions
    encomendarBasesPizzaria: (qtd: number) =>
      setState((s) => {
        const u = structuredClone(s);
        u.admin.encomendasPendentes.push({
          id: `ENC-${Date.now()}`,
          tipo: "pizzaria_bases",
          prodNome: "Bases de Pizza",
          qtd,
          tempoAprovacao: u.round === 1 ? 10 : 0,
        });
        u.cockpitStats.piz.basesPedidas += qtd;
        return u;
      }),

    encomendarIngredientesPizzaria: () =>
      setState((s) => {
        const u = structuredClone(s);
        u.admin.encomendasPendentes.push({
          id: `ENC-${Date.now()}`,
          tipo: "pizzaria_ing",
          prodNome: "Lote Ingredientes Pizza",
          qtd: 20,
          tempoAprovacao: u.round === 1 ? 10 : 0,
        });
        return u;
      }),

    confecionarPizza: (tipo: "margarita" | "pepperoni") =>
      setState((s) => {
        if (s.ovenTimer > 0 || s.pizzaria.bases < 1) return s;
        const u = structuredClone(s);
        u.pizzaria.bases -= 1;
        u.pizzaria.queijo = Math.max(0, u.pizzaria.queijo - 4);
        u.pizzaria.tomate = Math.max(0, u.pizzaria.tomate - (tipo === "margarita" ? 4 : 2));
        if (tipo === "pepperoni") {
          u.pizzaria.salame = Math.max(0, u.pizzaria.salame - 4);
          u.pizzaria.cogumelo = Math.max(0, u.pizzaria.cogumelo - 2);
        }
        u.ovenTimer = 20;
        u.ovenPizzaType = tipo;
        return u;
      }),

    aceitarEntregaPizzaria: (entregaId: string) =>
      setState((s) => {
        const u = structuredClone(s);
        const idx = u.pizzaria.entregasRecebidas.findIndex((e) => e.id === entregaId);
        if (idx >= 0) {
          const e = u.pizzaria.entregasRecebidas.splice(idx, 1)[0];
          u.pizzaria.bases += e.qtd;
        }
        return u;
      }),

    // Armazém actions
    despacharReposicaoArmazem: (pedidoId: string) =>
      setState((s) => {
        const u = structuredClone(s);
        const idx = u.reposicaoLoja.pedidosPendentes.findIndex((p) => p.id === pedidoId);
        if (idx >= 0) {
          const p = u.reposicaoLoja.pedidosPendentes[idx];
          if ((u.stocksArmazem[p.prodId] || 0) >= p.qtd) {
            u.reposicaoLoja.pedidosPendentes.splice(idx, 1);
            u.stocksArmazem[p.prodId] -= p.qtd;
            u.reposicaoLoja.entregasEmTransito.push(p);
            u.cockpitStats.arm.caixasDespachadas += 1;
          }
        }
        return u;
      }),

    despaletizarArmazem: (paleteId: string) =>
      setState((s) => {
        const u = structuredClone(s);
        const idx = u.armazem.paletesCais.findIndex((p) => p.id === paleteId);
        if (idx >= 0) {
          const p = u.armazem.paletesCais.splice(idx, 1)[0];
          u.stocksArmazem[p.prodId] = (u.stocksArmazem[p.prodId] || 0) + p.qtd;
          u.cockpitStats.arm.paletesDescarregadas += 1;
        }
        return u;
      }),

    enviarEncomendaManualArmazem: (prodId: string) =>
      setState((s) => {
        const u = structuredClone(s);
        const prod = PRODUTOS_DB.find((p) => p.id === prodId);
        if (!prod) return s;
        u.admin.encomendasPendentes.push({
          id: `ENC-${Date.now()}`,
          tipo: "armazem",
          prodId: prod.id,
          prodNome: prod.nome,
          qtd: 4,
          tempoAprovacao: u.round === 1 ? 10 : 0,
        });
        u.cockpitStats.arm.encomendasAdmin += 1;
        return u;
      }),

    // Entreposto actions
    expedirPaletesEntreposto: (poId: string) =>
      setState((s) => {
        const u = structuredClone(s);
        const idx = u.entreposto.posPendentes.findIndex((p) => p.id === poId);
        if (idx >= 0) {
          const p = u.entreposto.posPendentes.splice(idx, 1)[0];
          u.armazem.paletesCais.push({
            id: `PAL-${Date.now()}`,
            prodId: p.prodId || "p1",
            prodNome: p.prodNome,
            qtd: p.qtd,
          });
          u.cockpitStats.ent.viagensCarrinha += 1;
          u.cockpitStats.ent.paletesExpedidas += 1;
          u.cockpitStats.ent.posAtendidas += 1;
        }
        return u;
      }),

    // Admin actions
    aprovarOrdemAdmin: (encId: string) =>
      setState((s) => {
        const u = structuredClone(s);
        const idx = u.admin.encomendasPendentes.findIndex((e) => e.id === encId);
        if (idx >= 0) {
          const e = u.admin.encomendasPendentes[idx];
          if (e.tempoAprovacao > 0) return s;
          u.admin.encomendasPendentes.splice(idx, 1);
          u.cockpitStats.adm.posEmitidas += 1;
          if (e.tipo === "armazem") {
            u.entreposto.posPendentes.push({ id: `PO-${Date.now()}`, prodId: e.prodId, prodNome: e.prodNome, qtd: e.qtd, origem: "Armazém" });
          } else {
            u.fabrica.posPendentes.push({ id: `PO-${Date.now()}`, prodNome: e.prodNome, qtd: e.qtd, origem: "Pizzaria" });
          }
        }
        return u;
      }),

    aprovarFaturaAdmin: (fatId: string) =>
      setState((s) => {
        const u = structuredClone(s);
        const idx = u.admin.faturasPendentes.findIndex((f) => f.id === fatId);
        if (idx >= 0) {
          const f = u.admin.faturasPendentes.splice(idx, 1)[0];
          u.cockpitStats.adm.faturasConferidasValor += f.valorComIva;
        }
        return u;
      }),

    // Fábrica actions
    cumprirPOFabrica: (poId: string) =>
      setState((s) => {
        const u = structuredClone(s);
        const idx = u.fabrica.posPendentes.findIndex((p) => p.id === poId);
        if (idx >= 0) {
          const p = u.fabrica.posPendentes.splice(idx, 1)[0];
          const val = p.qtd * 1000;
          const valIva = Math.round(val * 1.23);
          const fatId = `FT-${Math.floor(100 + Math.random() * 899)}`;
          u.pizzaria.entregasRecebidas.push({ id: `ENT-${Date.now()}`, qtd: p.qtd, faturaId: fatId, valor: valIva });
          u.admin.faturasPendentes.push({ id: fatId, origem: "Fábrica", valorSemIva: val, valorComIva: valIva });
          u.cockpitStats.fab.basesFabricadas += p.qtd;
          u.cockpitStats.fab.valorFaturadoTotal += valIva;
          u.cockpitStats.fab.posCumpridas += 1;
          u.stats.faturas += 1;
        }
        return u;
      }),

    fabricarBaseManualFabrica: () =>
      setState((s) => {
        const u = structuredClone(s);
        u.fabrica.bufferBases += 1;
        u.cockpitStats.fab.basesFabricadas += 1;
        return u;
      }),

    despacharBufferBasesPizzaria: () =>
      setState((s) => {
        if (s.fabrica.bufferBases < 1) return s;
        const u = structuredClone(s);
        const qtd = u.fabrica.bufferBases;
        u.fabrica.bufferBases = 0;
        const val = qtd * 1000;
        const valIva = Math.round(val * 1.23);
        const fatId = `FT-${Math.floor(100 + Math.random() * 899)}`;
        u.pizzaria.entregasRecebidas.push({ id: `ENT-${Date.now()}`, qtd, faturaId: fatId, valor: valIva });
        u.admin.faturasPendentes.push({ id: fatId, origem: "Fábrica", valorSemIva: val, valorComIva: valIva });
        u.cockpitStats.fab.valorFaturadoTotal += valIva;
        u.stats.faturas += 1;
        return u;
      }),

    // Observador actions (Obs 1..5)
    incrementMuda: (obsKey: ObserverKey, key: keyof MudaCounts) =>
      setState((s) => {
        const u = structuredClone(s);
        u.mudasByObserver[obsKey][key] += 1;
        u.mudas = recomputeTotalMudas(u.mudasByObserver);
        return u;
      }),

    // Auth & Access Registry actions
    loginAsAdmin: async (pin: string): Promise<{ ok: boolean; error?: string }> => {
      try {
        const res = await fetch("/api/admin/login", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ pin: pin.trim() }),
        });
        const data = (await res.json().catch(() => ({}))) as { ok?: boolean; error?: string };
        if (!res.ok || !data.ok) {
          return { ok: false, error: data.error || "PIN de Administrador incorreto." };
        }
      } catch {
        return { ok: false, error: "Erro de rede ao validar PIN de Administrador." };
      }
      const evt = state.registry.events[0];
      const nextSess: LeanLabState["session"] = {
        ...state.session,
        isAuthenticated: true,
        userName: "Luís Carreiras (Administrador)",
        role: "admin",
        assignedPosto: "gestao_licencas",
        eventCode: evt?.eventCode || state.session.eventCode,
        clientName: evt?.clientName || state.session.clientName,
        validFrom: evt?.validFrom || Date.now() - 3600000,
        validUntil: evt?.validUntil || Date.now() + 30 * 24 * 3600000,
        isLocked: false,
      };
      persistSession(nextSess);
      setState((s) => ({ ...s, session: nextSess }));
      return { ok: true };
    },

    loginAsTrainer: async (eventCode: string, pin: string): Promise<{ ok: boolean; error?: string }> => {
      const code = eventCode.trim().toUpperCase();
      if (!code) return { ok: false, error: "Introduza o código do evento." };

      const supabase = getSupabaseClient();
      if (supabase) {
        try {
          const { data, error } = await supabase.rpc("rp_validate_login", {
            p_event_code: code,
            p_role: "trainer",
            p_pin: pin.trim(),
            p_station_code: "facilitador",
            p_nickname: "",
          });
          if (!error && data && typeof data === "object") {
            const res = data as {
              ok: boolean;
              error?: string;
              event_code?: string;
              client_name?: string;
              company_name?: string;
              starts_at?: string;
              ends_at?: string;
            };
            if (!res.ok) return { ok: false, error: res.error || "Credenciais inválidas." };

            const nextSess: LeanLabState["session"] = {
              ...state.session,
              isAuthenticated: true,
              userName: "Formador",
              role: "trainer",
              assignedPosto: "facilitador",
              eventCode: res.event_code || code,
              clientName: res.client_name || "Workshop Inprooval",
              validFrom: res.starts_at ? new Date(res.starts_at).getTime() : Date.now(),
              validUntil: res.ends_at ? new Date(res.ends_at).getTime() : Date.now() + 4 * 3600000,
              isLocked: false,
            };
            persistSession(nextSess);
            lastBroadcastJsonRef.current = "";
            setState((s) => {
              const base = s.session.eventCode !== nextSess.eventCode ? createInitialState() : s;
              return {
                ...base,
                companyName: res.company_name || base.companyName,
                registry: s.registry,
                session: nextSess,
              };
            });
            return { ok: true };
          }
        } catch {
          // fallback to local registry
        }
      }

      const evt = state.registry.events.find((e) => e.eventCode.toUpperCase() === code);
      if (!evt) return { ok: false, error: "Código de evento não encontrado." };
      if (evt.isLocked || Date.now() > evt.validUntil) {
        return { ok: false, error: "A licença deste evento expirou ou foi encerrada." };
      }
      const validTrainer =
        pin.trim() === evt.trainerPin ||
        state.registry.trainers.some((t) => t.active && t.pin === pin.trim());
      if (!validTrainer) return { ok: false, error: "PIN de Formador inválido." };

      const trainerObj = state.registry.trainers.find((t) => t.active && t.pin === pin.trim());
      const nextSess: LeanLabState["session"] = {
        ...state.session,
        isAuthenticated: true,
        userName: trainerObj?.name || "Formador",
        role: "trainer",
        assignedPosto: "facilitador",
        eventCode: evt.eventCode,
        clientName: evt.clientName,
        validFrom: evt.validFrom,
        validUntil: evt.validUntil,
        isLocked: evt.isLocked,
      };
      persistSession(nextSess);
      lastBroadcastJsonRef.current = "";
      setState((s) => {
        const base = s.session.eventCode !== nextSess.eventCode ? createInitialState() : s;
        return { ...base, registry: s.registry, session: nextSess };
      });
      return { ok: true };
    },

    loginAsParticipant: async (
      eventCode: string,
      posto: PostoId,
      participantName: string,
      pin?: string
    ): Promise<{ ok: boolean; error?: string }> => {
      const code = eventCode.trim().toUpperCase();
      if (!code) return { ok: false, error: "Introduza o código do evento." };
      if (!participantName.trim()) {
        return { ok: false, error: "Introduza o seu nickname para entrar." };
      }
      const nick = participantName.trim();

      const supabase = getSupabaseClient();
      if (supabase) {
        try {
          const { data, error } = await supabase.rpc("rp_validate_login", {
            p_event_code: code,
            p_role: "participant",
            p_pin: (pin || "").trim(),
            p_station_code: posto,
            p_nickname: nick,
          });
          if (!error && data && typeof data === "object") {
            const res = data as {
              ok: boolean;
              error?: string;
              event_code?: string;
              client_name?: string;
              company_name?: string;
              starts_at?: string;
              ends_at?: string;
            };
            if (!res.ok) return { ok: false, error: res.error || "Não foi possível entrar no evento." };

            const nextSess: LeanLabState["session"] = {
              ...state.session,
              isAuthenticated: true,
              userName: nick,
              role: "participant",
              assignedPosto: posto,
              eventCode: res.event_code || code,
              clientName: res.client_name || "Workshop Inprooval",
              validFrom: res.starts_at ? new Date(res.starts_at).getTime() : Date.now(),
              validUntil: res.ends_at ? new Date(res.ends_at).getTime() : Date.now() + 4 * 3600000,
              isLocked: false,
            };
            persistSession(nextSess);
            lastBroadcastJsonRef.current = "";
            setState((s) => {
              const base = s.session.eventCode !== nextSess.eventCode ? createInitialState() : s;
              return {
                ...base,
                companyName: res.company_name || base.companyName,
                registry: s.registry,
                session: nextSess,
                stationNicknames: { ...base.stationNicknames, [posto]: nick },
              };
            });
            return { ok: true };
          }
        } catch {
          // fallback to local registry
        }
      }

      const evt = state.registry.events.find((e) => e.eventCode.toUpperCase() === code);
      if (!evt) return { ok: false, error: "Código de evento não encontrado." };
      if (evt.isLocked || Date.now() > evt.validUntil) {
        return { ok: false, error: "A licença deste evento expirou ou foi encerrada." };
      }
      if (evt.participantPinRequired && (pin || "").trim() !== evt.participantPin) {
        return { ok: false, error: "PIN de participante incorreto." };
      }
      const nextSess: LeanLabState["session"] = {
        ...state.session,
        isAuthenticated: true,
        userName: nick,
        role: "participant",
        assignedPosto: posto,
        eventCode: evt.eventCode,
        clientName: evt.clientName,
        validFrom: evt.validFrom,
        validUntil: evt.validUntil,
        isLocked: evt.isLocked,
      };
      persistSession(nextSess);
      lastBroadcastJsonRef.current = "";
      setState((s) => {
        const base = s.session.eventCode !== nextSess.eventCode ? createInitialState() : s;
        return {
          ...base,
          registry: s.registry,
          session: nextSess,
          stationNicknames: { ...base.stationNicknames, [posto]: nick },
        };
      });
      return { ok: true };
    },

    logout: () => {
      fetch("/api/admin/logout", { method: "POST" }).catch(() => {});
      const nextSess: LeanLabState["session"] = {
        ...state.session,
        isAuthenticated: false,
      };
      persistSession(nextSess);
      setState((s) => ({ ...s, session: nextSess }));
    },

    updateRegistry: (updater: (prev: AccessRegistry) => AccessRegistry) =>
      setState((s) => {
        const nextReg = updater(structuredClone(s.registry));
        persistRegistry(nextReg);

        const supabase = getSupabaseClient();
        if (supabase) {
          nextReg.events.forEach((evt) => {
            Promise.resolve(
              supabase.rpc("rp_upsert_event", {
                p_event_code: evt.eventCode,
                p_client_name: evt.clientName,
                p_starts_at: new Date(evt.validFrom).toISOString(),
                p_ends_at: new Date(evt.validUntil).toISOString(),
                p_trainer_pin: evt.trainerPin || "2026",
                p_participant_pin: evt.participantPin || "",
                p_participant_pin_required: Boolean(evt.participantPinRequired),
                p_active_observers_count: evt.activeObserversCount ?? 5,
                p_is_locked: Boolean(evt.isLocked),
                p_license_type: evt.licenseType || "workshop",
                p_trial_contact_name: evt.trialContactName || "",
                p_trial_contact_email: evt.trialContactEmail || "",
              })
            ).catch(() => {});
          });
        }

        const activeEvt = nextReg.events.find((e) => e.eventCode === s.session.eventCode) || nextReg.events[0];
        const nextSess = activeEvt
          ? {
              ...s.session,
              eventCode: activeEvt.eventCode,
              clientName: activeEvt.clientName,
              validFrom: activeEvt.validFrom,
              validUntil: activeEvt.validUntil,
              isLocked: activeEvt.isLocked,
              adminPasscode: nextReg.adminPin,
            }
          : s.session;
        persistSession(nextSess);
        return { ...s, registry: nextReg, session: nextSess };
      }),

    // Session / License actions
    updateSession: (patch: Partial<LeanLabState["session"]>) =>
      setState((s) => {
        const updated = { ...s.session, ...patch };
        persistSession(updated);
        return { ...s, session: updated };
      }),
  };

  return { state, actions };
}
