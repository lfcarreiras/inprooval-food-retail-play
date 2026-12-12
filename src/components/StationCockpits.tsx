"use client";

import React, { useState } from "react";
import { Bell, CheckCircle2, Flame, Package, AlertTriangle, Truck } from "lucide-react";
import { LISTAS_CLIENTES, PRODUTOS_DB } from "@/data/catalog";
import { ThreeCockpitArtifact } from "@/components/ThreeCockpitArtifact";
import { LeanLabState, ProductFamily, VocColor } from "@/types/lean-lab";

interface StationProps {
  state: LeanLabState;
  actions: any;
}

export function ClienteCockpit({ cliNum, state, actions }: StationProps & { cliNum: 1 | 2 }) {
  const cli = state.clientes[cliNum];
  const stats = state.cockpitStats[cliNum === 1 ? "cli1" : "cli2"];
  const lista = LISTAS_CLIENTES[cli.listaIdx % LISTAS_CLIENTES.length];
  const agent = state.agents[cliNum === 1 ? "cli1" : "cli2"];
  const totalPicados = new Set([...cli.itensConcluidosIdx, ...cli.itensFaltaIdx]).size;

  return (
    <section className="space-y-3">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 border-b border-black/10 pb-2.5">
        <div>
          <span className="inline-block px-2 py-0.5 bg-sky-500 text-white text-[10px] font-mono font-bold uppercase rounded">
            Posto {cliNum === 1 ? "1A: Cliente 1" : "1B: Cliente 2"}
          </span>
          <h1 className="text-xl md:text-2xl title-editorial text-slate-900 mt-1">
            Carrinho &amp; Lista de Compras do Cliente {cliNum}
          </h1>
          <p className="text-[11px] text-slate-500">
            {cliNum === 1
              ? "Faça compras em simultâneo com o Cliente 2 • Siga a ordem estrita da lista"
              : "Faça compras em simultâneo com o Cliente 1 • Evite esperas desnecessárias"}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right font-mono flex sm:block items-center gap-2">
            <div className="text-[10px] text-slate-500">Lista em Mãos</div>
            <div className="text-lg font-bold text-sky-600">Lista #{String(lista.id).padStart(2, "0")}</div>
          </div>
          <ThreeCockpitArtifact
            variant="cliente"
            alertLevel={cli.ruturasNestaLista > 0 ? "critical" : "ok"}
            activity={totalPicados / Math.max(1, lista.itens.length)}
            className="hidden sm:block w-24 h-12"
            label="Cesto 3D"
          />
        </div>
      </div>

      {/* 4 KPIs do Cliente */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-amber-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Listas Concluídas</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{stats.listasConcluidas} / 20</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-emerald-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Itens Comprados</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{stats.itensComprados} un.</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-red-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Ruturas Encontradas</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-red-600 mt-0.5">{stats.ruturas} un.</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-purple-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Total Gasto (€)</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">
            {stats.totalGasto.toLocaleString("pt-PT")} €
          </div>
        </div>
      </div>

      {/* Banner Campainha de Rutura */}
      <div className="bg-red-50 border border-red-200 rounded-xl p-2.5 sm:p-3 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2">
        <div>
          <h3 className="text-xs sm:text-sm font-bold text-red-900">Falta algum produto na loja ou na cafetaria?</h3>
          <p className="text-[11px] text-red-700">Toque a campainha para alertar o operador de loja e registar a falha</p>
        </div>
        <button
          onClick={() => actions.triggerBellAlarm(`Cliente ${cliNum}`)}
          className="touch-btn px-3 py-2 bg-red-600 hover:bg-red-500 text-white rounded-lg text-xs font-mono font-bold flex items-center gap-1.5 shadow shrink-0"
        >
          <Bell className="w-3.5 h-3.5" />
          <span>TOCAR CAMPAINHA DE RUTURA</span>
        </button>
      </div>

      {/* Artigos da Lista de Compras */}
      <div className="kpi-card p-3 sm:p-4 space-y-2.5">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <h3 className="text-xs sm:text-sm font-bold text-slate-900">Artigos da Lista de Compras</h3>
          <div className="flex items-center gap-2 text-xs font-mono">
            {state.swarmRunning && agent && (
              <span className="px-2 py-0.5 rounded bg-sky-50 text-sky-800 border border-sky-200 font-bold">
                {agent.task} {agent.state === "busy" ? `(${agent.timer}s)` : ""}
              </span>
            )}
            <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200 font-bold">
              Picagem: {totalPicados} / {lista.itens.length}
            </span>
          </div>
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-2 max-h-[210px] sm:max-h-[280px] lg:max-h-[320px] overflow-y-auto pr-1">
          {lista.itens.map((item, idx) => {
            const isBought = cli.itensConcluidosIdx.includes(idx);
            const isMissing = cli.itensFaltaIdx.includes(idx);
            const prod = PRODUTOS_DB.find((p) => p.id === item.id);
            const nome = item.tipo === "loja" ? prod?.nome || item.id : `[Cafetaria] ${item.nome}`;
            const disp =
              item.tipo === "loja"
                ? state.stocksLoja[item.id] ?? 0
                : item.id === "cafe"
                ? 99
                : item.id === "pizza_margarita"
                ? state.balcao.margarita
                : item.id === "pizza_pepperoni"
                ? state.balcao.pepperoni
                : state.balcao.pasteis;

            return (
              <div
                key={idx}
                className={`p-3 rounded-lg border flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 ${
                  isBought
                    ? "bg-emerald-50 border-emerald-200"
                    : isMissing
                    ? "bg-red-50 border-red-200"
                    : "bg-slate-50 border-slate-200"
                }`}
              >
                <div>
                  <div className="text-xs font-mono font-bold text-slate-900">
                    {nome} (x{item.qtd})
                  </div>
                  <div className="text-[11px] font-mono text-slate-500">Disponível: {disp} un.</div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    disabled={isBought || isMissing}
                    onClick={() => actions.comprarItemCliente(cliNum, idx)}
                    className={`px-3 py-1.5 rounded text-xs font-mono font-bold transition ${
                      isBought
                        ? "bg-emerald-700 text-white opacity-70 cursor-default"
                        : "bg-emerald-600 hover:bg-emerald-500 text-white"
                    }`}
                  >
                    {isBought ? "✓ Comprado" : "[ Comprar ]"}
                  </button>
                  <button
                    disabled={isBought || isMissing}
                    onClick={() => actions.marcarFaltaCliente(cliNum, idx)}
                    className={`px-3 py-1.5 rounded text-xs font-mono font-bold border transition ${
                      isMissing
                        ? "bg-red-600 text-white border-red-600"
                        : "bg-red-50 hover:bg-red-100 text-red-700 border-red-200"
                    }`}
                  >
                    {isMissing ? "✕ Em Falta" : "[ Em Falta ]"}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {/* Check-out & VOC */}
        <div className="pt-4 border-t border-slate-200 space-y-3">
          <div className="text-xs font-bold text-slate-700">Check-Out &amp; Avaliação da Satisfação (VOC)</div>
          <div className="grid grid-cols-3 gap-2">
            {(
              [
                { id: "verde", label: "[ • SATISFEITO ]", activeCls: "bg-emerald-600 text-white border-emerald-600" },
                { id: "amarelo", label: "[ • RAZOÁVEL ]", activeCls: "bg-amber-500 text-white border-amber-500" },
                { id: "vermelho", label: "[ • INSATISFEITO ]", activeCls: "bg-red-600 text-white border-red-600" },
              ] as { id: VocColor; label: string; activeCls: string }[]
            ).map((btn) => (
              <button
                key={btn.id}
                onClick={() => actions.setClienteVoc(cliNum, btn.id)}
                className={`py-2.5 rounded-lg border text-xs font-mono font-bold transition ${
                  cli.satisfacaoTemp === btn.id
                    ? btn.activeCls
                    : "bg-white hover:bg-slate-50 text-slate-700 border-slate-200"
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
          <button
            onClick={() => actions.concluirListaCliente(cliNum)}
            className="touch-btn w-full py-3 bg-slate-900 hover:bg-slate-800 text-white rounded-xl text-xs font-mono font-bold uppercase tracking-wider"
          >
            FINALIZAR COMPRAS DO CLIENTE {cliNum} &amp; RETIRAR PRÓXIMA LISTA
          </button>
        </div>
      </div>
    </section>
  );
}

export function LojaCockpit({ state, actions }: StationProps) {
  const [familyFilter, setFamilyFilter] = useState<"all" | ProductFamily>("all");
  const ruturasCount = Object.values(state.stocksLoja).filter((v) => v === 0).length;
  const filteredProducts = PRODUTOS_DB.filter((p) => familyFilter === "all" || p.familia === familyFilter);

  return (
    <section className="space-y-3">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 border-b border-black/10 pb-2.5">
        <div>
          <span className="inline-block px-2 py-0.5 bg-sky-500 text-white text-[10px] font-mono font-bold uppercase rounded">
            Posto 2: Operador de Loja
          </span>
          <h1 className="text-xl md:text-2xl title-editorial text-slate-900 mt-1">Lineares &amp; Expositores de Loja</h1>
          <p className="text-[11px] text-slate-500">Capacidade máxima por linear: 4 unidades • Chame reposição com 1 toque</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right font-mono flex sm:block items-center gap-2">
            <div className="text-[10px] text-slate-500">Total de SKUs</div>
            <div className="text-lg font-bold text-slate-900">36 Produtos</div>
          </div>
          <ThreeCockpitArtifact
            variant="loja"
            alertLevel={ruturasCount > 0 ? "critical" : Object.values(state.stocksLoja).some((v) => v <= 2) ? "warning" : "ok"}
            activity={Math.min(1, state.cockpitStats.loja.unidadesVendidas / 30)}
            className="hidden sm:block w-24 h-12"
            label="Linear 3D"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-red-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Lineares em Rutura</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-red-600 mt-0.5">{ruturasCount} / 36</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-amber-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Kanbans de Reposição</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.cockpitStats.loja.kanbansEmitidos} caixas</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-emerald-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Caixas Repostas (Loja)</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-emerald-600 mt-0.5">{state.cockpitStats.loja.caixasRepostas} un.</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-sky-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Unidades Vendidas</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.cockpitStats.loja.unidadesVendidas} un.</div>
        </div>
      </div>

      {/* Envios do Armazém */}
      <div className="kpi-card p-3 space-y-2">
        <div className="flex flex-wrap justify-between items-center gap-2">
          <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <span className="w-2.5 h-2.5 rounded-full bg-sky-500" />
            <span>Envios do Armazém (Prontos a Repor Linear)</span>
          </h3>
          <button
            onClick={actions.solicitarReposicaoTodosBaixos}
            className="touch-btn px-3 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-mono font-bold"
          >
            Pedir reposição de pré-ruturas
          </button>
        </div>

        {state.reposicaoLoja.entregasEmTransito.length === 0 ? (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-500">
            Nenhuma caixa em trânsito do armazém. Os pedidos emitidos aparecerão aqui para conferência e reposição.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {state.reposicaoLoja.entregasEmTransito.map((ent) => (
              <div key={ent.id} className="p-3 bg-sky-50 border border-sky-200 rounded-lg flex justify-between items-center">
                <div className="text-xs font-mono">
                  <div className="font-bold text-slate-900">{ent.prodNome}</div>
                  <div className="text-sky-700">+{ent.qtd} un. prontas</div>
                </div>
                <button
                  onClick={() => actions.receberReposicaoLoja(ent.id)}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded text-xs font-mono font-bold"
                >
                  Repor Linear
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Filtros de Família */}
      <div className="flex gap-2 flex-wrap">
        {[
          { id: "all", label: "Todos (36)", active: "bg-slate-900 text-white" },
          { id: "frio_fruta", label: "Frio & Fruta", active: "bg-sky-600 text-white" },
          { id: "eletro_vestuario", label: "Eletro & Têxtil", active: "bg-purple-600 text-white" },
          { id: "mercearia_seca", label: "Mercearia Seca", active: "bg-amber-500 text-white" },
        ].map((f) => (
          <button
            key={f.id}
            onClick={() => setFamilyFilter(f.id as typeof familyFilter)}
            className={`px-3 py-1.5 rounded-lg text-xs font-mono font-bold border transition ${
              familyFilter === f.id
                ? f.active
                : "bg-white text-slate-700 border-slate-200 hover:bg-slate-50"
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {/* Grelha dos 36 SKUs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2 max-h-[300px] sm:max-h-[420px] overflow-y-auto pr-1">
        {filteredProducts.map((p) => {
          const stk = state.stocksLoja[p.id] ?? 0;
          const arm = state.stocksArmazem[p.id] ?? 0;
          const badgeCls =
            stk === 0
              ? "bg-red-100 text-red-700 border-red-300"
              : stk <= 2
              ? "bg-amber-100 text-amber-800 border-amber-300"
              : "bg-emerald-50 text-emerald-700 border-emerald-200";
          return (
            <div key={p.id} className="kpi-card p-2.5 space-y-1.5">
              <div className="flex justify-between items-start gap-1">
                <div className="font-bold text-xs text-slate-900 truncate" title={p.nome}>{p.nome}</div>
                <span className={`text-[10px] font-mono font-bold px-1.5 py-0.5 rounded-full border shrink-0 ${badgeCls}`}>
                  {stk}/4
                </span>
              </div>
              <div className="text-[10px] font-mono text-slate-500">
                <div>Armazém: {arm} un.</div>
              </div>
              <button
                onClick={() => actions.solicitarReposicaoLinear(p.id)}
                className={`w-full py-1.5 rounded-lg text-[11px] font-mono font-bold border transition ${
                  stk <= 2
                    ? "bg-amber-500 hover:bg-amber-400 text-white border-amber-500"
                    : "bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border-emerald-200"
                }`}
              >
                {stk <= 2 ? "Pedir Reposição Kanban (+2 un.)" : "• Stock Conforme (Linear Cheio)"}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
}

export function CafetariaCockpit({ state, actions }: StationProps) {
  return (
    <section className="space-y-3">
      <div className="flex justify-between items-end border-b border-black/10 pb-2.5">
        <div>
          <span className="inline-block px-2 py-0.5 bg-sky-500 text-white text-[10px] font-mono font-bold uppercase rounded">
            Posto 3: Cafetaria
          </span>
          <h1 className="text-xl md:text-2xl title-editorial text-slate-900 mt-1">Serviço de Balcão &amp; Cafetaria</h1>
          <p className="text-[11px] text-slate-500">Tirar café (20s, máx 2 por vez) • Entregue pizzas e pastéis solicitados na lista</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right font-mono">
            <div className="text-[10px] text-slate-500">Pastéis em Balcão</div>
            <div className="text-lg font-bold text-amber-600">{state.balcao.pasteis} un.</div>
          </div>
          <ThreeCockpitArtifact
            variant="cafetaria"
            alertLevel={state.cockpitStats.caf.reclamacoes > 0 ? "warning" : "ok"}
            activity={state.coffeeSlots.length / 2}
            className="hidden sm:block w-24 h-12"
            label="Café 3D"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-amber-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Cafés Servidos (20s)</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.cockpitStats.caf.cafesServidos} un.</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-emerald-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Pizzas Balcão Servidas</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.cockpitStats.caf.pizzasServidas} un.</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-red-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Reclamações Registadas</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-red-600 mt-0.5">{state.cockpitStats.caf.reclamacoes} reclamações</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-sky-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Vendas Balcão (€)</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">
            {state.cockpitStats.caf.receitaBalcao.toLocaleString("pt-PT")} €
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 sm:gap-4">
        <div className="kpi-card p-3 sm:p-4 space-y-2.5">
          <div className="flex justify-between items-center">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">Máquina de Café Espresso</h3>
            <span className="text-xs font-mono px-2 py-0.5 rounded bg-slate-100 border border-slate-200">
              {state.coffeeSlots.length >= 2 ? "Ocupada" : "Disponível"}
            </span>
          </div>
          <p className="text-xs text-slate-500">Tempo de ciclo: 20 segundos • Colocar 1 colher e 1 pacote de açúcar por copo</p>
          <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 sm:p-4 text-center">
            <div className="text-2xl sm:text-3xl font-mono font-bold text-slate-900">
              {state.coffeeSlots.length > 0 ? `${String(state.coffeeSlots[0]).padStart(2, "0")}s` : "00s"}
            </div>
            <div className="text-xs font-mono text-slate-500 mt-0.5">Slots ocupados: {state.coffeeSlots.length} / 2</div>
          </div>
          <button
            disabled={state.coffeeSlots.length >= 2}
            onClick={actions.tirarCafe}
            className="touch-btn w-full py-2.5 bg-sky-600 hover:bg-sky-500 disabled:opacity-50 text-white rounded-xl text-xs font-mono font-bold"
          >
            TIRAR 1 CAFÉ ESPRESSO (20 SEGUNDOS)
          </button>
        </div>

        <div className="kpi-card p-3 sm:p-4 space-y-2.5">
          <h3 className="text-base font-bold text-slate-900">Pizzas Prontas em Balcão</h3>
          <div className="grid grid-cols-2 gap-3">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-xs text-slate-500">Margarita Pronta</div>
              <div className="text-xl font-mono font-bold text-emerald-600 mt-1">{state.balcao.margarita} un.</div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-xs text-slate-500">Pepperoni Pronta</div>
              <div className="text-xl font-mono font-bold text-emerald-600 mt-1">{state.balcao.pepperoni} un.</div>
            </div>
          </div>
          <div className="space-y-2">
            <button
              onClick={() => actions.pedirPizzaUrgenteCafetaria("margarita")}
              className="touch-btn w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-mono font-bold"
            >
              ENVIAR PEDIDO URGENTE: PIZZA MARGARITA
            </button>
            <button
              onClick={() => actions.pedirPizzaUrgenteCafetaria("pepperoni")}
              className="touch-btn w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-mono font-bold"
            >
              ENVIAR PEDIDO URGENTE: PIZZA PEPPERONI
            </button>
            <button
              onClick={actions.registarReclamacaoCafetaria}
              className="touch-btn w-full py-2.5 bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 rounded-lg text-xs font-mono font-bold"
            >
              REGISTAR RECLAMAÇÃO DO CLIENTE NO LIVRO
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function PizzariaCockpit({ state, actions }: StationProps) {
  const ingTotal =
    state.pizzaria.queijo + state.pizzaria.tomate + state.pizzaria.salame + state.pizzaria.cogumelo;

  return (
    <section className="space-y-3">
      <div className="flex justify-between items-end border-b border-black/10 pb-2.5">
        <div>
          <span className="inline-block px-2 py-0.5 bg-sky-500 text-white text-[10px] font-mono font-bold uppercase rounded">
            Posto 4: Pizzaria
          </span>
          <h1 className="text-xl md:text-2xl title-editorial text-slate-900 mt-1">Célula de Confeção de Pizzas</h1>
          <p className="text-[11px] text-slate-500">Produza pizzas sob pedido • Encomende bases e ingredientes ao Técnico Administrativo</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right font-mono">
            <div className="text-[10px] text-slate-500">Bases Disponíveis</div>
            <div className="text-lg font-bold text-amber-600">{state.pizzaria.bases} un.</div>
          </div>
          <ThreeCockpitArtifact
            variant="pizzaria"
            alertLevel={state.pizzaria.bases === 0 ? "critical" : state.ovenTimer > 0 ? "warning" : "ok"}
            activity={state.ovenTimer > 0 ? 0.9 : 0.2}
            className="hidden sm:block w-24 h-12"
            label="Forno 3D"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-amber-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Pizzas Confeccionadas</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.cockpitStats.piz.pizzasConfeccionadas} un.</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-emerald-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Bases Disponíveis</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.pizzaria.bases} un.</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-sky-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Bases Pedidas à Fábrica</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.cockpitStats.piz.basesPedidas} un.</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-purple-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Total Ingredientes</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{ingTotal} un.</div>
        </div>
      </div>

      <div className="kpi-card p-3 space-y-1.5">
        <div className="text-[10px] font-mono font-bold uppercase text-slate-500">
          Stock Atual de Ingredientes (Bancada de Montagem)
        </div>
        <div className="grid grid-cols-3 sm:grid-cols-5 gap-1.5 text-xs font-mono">
          {[
            ["Bases Pizza", state.pizzaria.bases],
            ["Queijo", state.pizzaria.queijo],
            ["Tomate", state.pizzaria.tomate],
            ["Salame", state.pizzaria.salame],
            ["Cogumelo", state.pizzaria.cogumelo],
          ].map(([k, v]) => (
            <div key={String(k)} className="p-2 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[10px] text-slate-500">{k}</div>
              <div className="text-sm font-bold text-slate-900">{v} un.</div>
            </div>
          ))}
        </div>
      </div>

      <div className="kpi-card p-3 border-l-4 border-l-sky-500 space-y-1.5">
        <div className="text-xs sm:text-sm font-bold text-slate-900">Sinalizar Necessidade de Bases / Ingredientes à Fábrica</div>
        <div className="flex flex-wrap gap-1.5">
          <button onClick={() => actions.encomendarBasesPizzaria(4)} className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-[11px] font-mono font-bold">
            + Pedir 4 Bases
          </button>
          <button onClick={() => actions.encomendarBasesPizzaria(8)} className="px-2.5 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-[11px] font-mono font-bold">
            + Pedir 8 Bases
          </button>
          <button onClick={actions.encomendarIngredientesPizzaria} className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-[11px] font-mono font-bold">
            + Pedir Lote Ingredientes
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
        <div className="kpi-card p-3 sm:p-4 border-t-4 border-t-amber-500 space-y-2">
          <div className="flex justify-between items-center">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">Pizza Margarita</h3>
            <span className="text-xs font-mono text-slate-500">Tempo Forno: 20s</span>
          </div>
          <ul className="text-xs font-mono text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200 flex flex-wrap gap-x-3 gap-y-0.5">
            <li>• 1x Base</li>
            <li>• 4x Queijo</li>
            <li>• 4x Tomate</li>
          </ul>
          <button
            disabled={state.ovenTimer > 0 || state.pizzaria.bases < 1}
            onClick={() => actions.confecionarPizza("margarita")}
            className="touch-btn w-full py-2 bg-amber-600 hover:bg-amber-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-bold"
          >
            Colocar no forno
          </button>
        </div>

        <div className="kpi-card p-3 sm:p-4 border-t-4 border-t-red-500 space-y-2">
          <div className="flex justify-between items-center">
            <h3 className="text-sm sm:text-base font-bold text-slate-900">Pizza Pepperoni</h3>
            <span className="text-xs font-mono text-slate-500">Tempo Forno: 20s</span>
          </div>
          <ul className="text-xs font-mono text-slate-600 bg-slate-50 p-2 rounded-lg border border-slate-200 flex flex-wrap gap-x-3 gap-y-0.5">
            <li>• 1x Base</li>
            <li>• 4x Queijo + 2x Tomate</li>
            <li>• 2x Cogumelo + 4x Salame</li>
          </ul>
          <button
            disabled={state.ovenTimer > 0 || state.pizzaria.bases < 1}
            onClick={() => actions.confecionarPizza("pepperoni")}
            className="touch-btn w-full py-2 bg-red-600 hover:bg-red-500 disabled:opacity-50 text-white rounded-lg text-xs font-mono font-bold"
          >
            Colocar no forno
          </button>
        </div>
      </div>

      {/* Estado do Forno */}
      <div className="bg-slate-900 text-white rounded-xl p-3 sm:p-4 flex justify-between items-center">
        <div>
          <div className="text-[10px] font-mono font-bold text-sky-400 uppercase flex items-center gap-1.5">
            <Flame className="w-3.5 h-3.5 text-amber-400" />
            Estado do Forno
          </div>
          <div className="text-xl font-bold mt-1">
            {state.ovenTimer > 0
              ? `A cozer Pizza ${state.ovenPizzaType === "margarita" ? "Margarita" : "Pepperoni"}`
              : "Forno Vazio (Disponível)"}
          </div>
          <div className="text-xs text-slate-400">Capacidade física máxima: estritamente 1 pizza de cada vez</div>
        </div>
        <div className="text-3xl font-mono font-bold text-amber-400">
          {String(state.ovenTimer).padStart(2, "0")}s
        </div>
      </div>

      {/* Receção da Fábrica */}
      <div className="kpi-card p-4 space-y-2">
        <div className="text-sm font-bold text-slate-900">Receção de Mercadoria da Fábrica (Guias de Transporte)</div>
        {state.pizzaria.entregasRecebidas.length === 0 ? (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-500">
            Nenhuma entrega em trânsito da fábrica.
          </div>
        ) : (
          <div className="space-y-2">
            {state.pizzaria.entregasRecebidas.map((ent) => (
              <div key={ent.id} className="p-3 bg-emerald-50 border border-emerald-200 rounded-lg flex justify-between items-center text-xs font-mono">
                <span>Guia #{ent.faturaId}: +{ent.qtd} Bases ({ent.valor.toLocaleString("pt-PT")} €)</span>
                <button
                  onClick={() => actions.aceitarEntregaPizzaria(ent.id)}
                  className="px-3 py-1 bg-emerald-600 text-white rounded font-bold"
                >
                  Confirmar Receção
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function ArmazemCockpit({ state, actions }: StationProps) {
  const [selectedProd, setSelectedProd] = useState(PRODUTOS_DB[0].id);
  const stockTotal = Object.values(state.stocksArmazem).reduce((a, b) => a + b, 0);

  return (
    <section className="space-y-3">
      <div className="flex justify-between items-end border-b border-black/10 pb-2.5">
        <div>
          <span className="inline-block px-2 py-0.5 bg-sky-500 text-white text-[10px] font-mono font-bold uppercase rounded">
            Posto 5: Armazém
          </span>
          <h1 className="text-xl md:text-2xl title-editorial text-slate-900 mt-1">Gestão de Estantes &amp; Cais de Descarga</h1>
          <p className="text-[11px] text-slate-500">Estantes: máx. 4 un. por nível • Despaletize entregas e reponha os lineares da loja</p>
        </div>
        <ThreeCockpitArtifact
          variant="armazem"
          alertLevel={state.reposicaoLoja.pedidosPendentes.length >= 3 ? "warning" : "ok"}
          activity={Math.min(1, (state.reposicaoLoja.pedidosPendentes.length + state.armazem.paletesCais.length) / 5)}
          className="hidden sm:block w-24 h-12"
          label="Estantes 3D"
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-sky-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Caixas Despachadas Loja</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.cockpitStats.arm.caixasDespachadas} caixas</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-emerald-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Paletes Descarregadas</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.cockpitStats.arm.paletesDescarregadas} paletes</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-amber-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Encomendas Manuais Admin</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.cockpitStats.arm.encomendasAdmin} pedidos</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-purple-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Stock Total Estantes</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{stockTotal} un.</div>
        </div>
      </div>

      {/* Cartões Kanban da Loja */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3 space-y-2">
        <div className="flex justify-between items-center">
          <h3 className="text-sm font-bold text-slate-900">Pedidos de Reposição da Loja (Cartões Kanban)</h3>
          <span className="text-[11px] font-mono px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-800 border border-amber-300 font-bold">
            {state.reposicaoLoja.pedidosPendentes.length} Pendentes
          </span>
        </div>
        {state.reposicaoLoja.pedidosPendentes.length === 0 ? (
          <div className="p-3 bg-white border border-amber-200/70 rounded-lg text-xs font-mono text-slate-500">
            Nenhum pedido de reposição pendente da loja.
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
            {state.reposicaoLoja.pedidosPendentes.map((ped) => (
              <div key={ped.id} className="p-3 bg-white border border-amber-300 rounded-lg flex justify-between items-center text-xs font-mono">
                <div>
                  <div className="font-bold text-slate-900">{ped.prodNome}</div>
                  <div className="text-slate-500">Stock Armazém: {state.stocksArmazem[ped.prodId] ?? 0} un.</div>
                </div>
                <button
                  onClick={() => actions.despacharReposicaoArmazem(ped.id)}
                  className="px-2.5 py-1.5 bg-slate-900 hover:bg-slate-800 text-white rounded font-bold"
                >
                  Despachar (+2)
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="kpi-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Cais de Descarga (Paletes do Entreposto)</h3>
          {state.armazem.paletesCais.length === 0 ? (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-500">
              Nenhuma palete em trânsito no cais.
            </div>
          ) : (
            <div className="space-y-2">
              {state.armazem.paletesCais.map((pal) => (
                <div key={pal.id} className="p-3 bg-sky-50 border border-sky-200 rounded-lg flex justify-between items-center text-xs font-mono">
                  <span>{pal.prodNome} (+{pal.qtd} un.)</span>
                  <button
                    onClick={() => actions.despaletizarArmazem(pal.id)}
                    className="px-3 py-1 bg-sky-600 text-white rounded font-bold"
                  >
                    Arrumar Estante
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="kpi-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Emitir Encomenda Manual ao Técnico Administrativo</h3>
          <select
            value={selectedProd}
            onChange={(e) => setSelectedProd(e.target.value)}
            className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-mono"
          >
            {PRODUTOS_DB.map((p) => (
              <option key={p.id} value={p.id}>
                {p.nome} (Stock Armazém: {state.stocksArmazem[p.id] ?? 0} un.)
              </option>
            ))}
          </select>
          <button
            onClick={() => actions.enviarEncomendaManualArmazem(selectedProd)}
            className="touch-btn w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-mono font-bold"
          >
            ENVIAR ENCOMENDA MANUAL AO ADMINISTRATIVO (4 UN.)
          </button>
        </div>
      </div>
    </section>
  );
}

export function EntrepostoCockpit({ state, actions }: StationProps) {
  return (
    <section className="space-y-6">
      <div className="flex justify-between items-end border-b border-black/10 pb-4">
        <div>
          <span className="inline-block px-2.5 py-1 bg-sky-500 text-white text-[10px] font-mono font-bold uppercase rounded">
            Posto 6: Entreposto Central
          </span>
          <h1 className="text-2xl md:text-3xl title-editorial text-slate-900 mt-1">Preparação de Carga &amp; Expedição</h1>
          <p className="text-xs text-slate-500 mt-0.5">Limite: 4 unidades por palete • Transporte obrigatório de 2 paletes por viagem</p>
        </div>
        <ThreeCockpitArtifact
          variant="entreposto"
          alertLevel={state.entreposto.posPendentes.length >= 2 ? "critical" : state.round === 1 ? "warning" : "ok"}
          activity={Math.min(1, state.entreposto.posPendentes.length / 3)}
          className="hidden sm:block w-24 h-12"
          label="Paletes 3D"
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="kpi-card p-4 border-l-4 border-l-sky-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Viagens da Carrinha</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-1">{state.cockpitStats.ent.viagensCarrinha} viagens</div>
        </div>
        <div className="kpi-card p-4 border-l-4 border-l-emerald-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Paletes Expedidas (4 un.)</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-1">{state.cockpitStats.ent.paletesExpedidas} paletes</div>
        </div>
        <div className="kpi-card p-4 border-l-4 border-l-amber-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">POs Atendidas vs Pendentes</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-1">
            {state.cockpitStats.ent.posAtendidas} / {state.entreposto.posPendentes.length}
          </div>
        </div>
        <div className="kpi-card p-4 border-l-4 border-l-purple-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Lote Obrigatório</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-1">2 Paletes (8 un.)</div>
        </div>
      </div>

      <div className="kpi-card p-5 space-y-3">
        <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
          <Truck className="w-4 h-4 text-sky-600" />
          <span>Pedidos de Compra Urgente (POs Recebidas do Admin)</span>
        </h3>
        {state.entreposto.posPendentes.length === 0 ? (
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-500">
            Nenhuma PO pendente de preparação.
          </div>
        ) : (
          <div className="space-y-2">
            {state.entreposto.posPendentes.map((po) => (
              <div key={po.id} className="p-3 bg-sky-50 border border-sky-200 rounded-lg flex justify-between items-center text-xs font-mono">
                <span>PO {po.id}: {po.prodNome} ({po.qtd} un.)</span>
                <button
                  onClick={() => actions.expedirPaletesEntreposto(po.id)}
                  className="px-3 py-1.5 bg-sky-600 hover:bg-sky-500 text-white rounded font-bold"
                >
                  Expedir Carrinha para Armazém
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}

export function AdminCockpit({ state, actions }: StationProps) {
  return (
    <section className="space-y-6">
      <div className="flex justify-between items-end border-b border-black/10 pb-4">
        <div>
          <span className="inline-block px-2.5 py-1 bg-sky-500 text-white text-[10px] font-mono font-bold uppercase rounded">
            Posto 7: Técnico Administrativo
          </span>
          <h1 className="text-2xl md:text-3xl title-editorial text-slate-900 mt-1">Aprovações, POs &amp; Faturação</h1>
          <p className="text-xs text-slate-500 mt-0.5">Ronda 1: aguarde 10s por carimbo do gestor • Ronda 2: aprovação instantânea</p>
        </div>
        <ThreeCockpitArtifact
          variant="administrativo"
          alertLevel={state.admin.encomendasPendentes.length >= 2 ? "critical" : state.admin.encomendasPendentes.length === 1 ? "warning" : "ok"}
          activity={Math.min(1, state.admin.encomendasPendentes.length / 3)}
          className="hidden sm:block w-24 h-12"
          label="Visto 3D"
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="kpi-card p-4 border-l-4 border-l-emerald-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">POs Emitidas</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-1">{state.cockpitStats.adm.posEmitidas} POs</div>
        </div>
        <div className="kpi-card p-4 border-l-4 border-l-red-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Tempo Burocrático Perdido</div>
          <div className="text-2xl font-mono font-bold text-red-600 mt-1">{state.cockpitStats.adm.tempoBurocraciaPerdido} s</div>
        </div>
        <div className="kpi-card p-4 border-l-4 border-l-sky-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Faturas c/ IVA 23% (€)</div>
          <div className="text-2xl font-mono font-bold text-slate-900 mt-1">
            {state.cockpitStats.adm.faturasConferidasValor.toLocaleString("pt-PT")} €
          </div>
        </div>
        <div className="kpi-card p-4 border-l-4 border-l-amber-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Aguardam Visto Gestor</div>
          <div className="text-2xl font-mono font-bold text-amber-600 mt-1">{state.admin.encomendasPendentes.length} ordens</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="kpi-card p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-900">Encomendas Manuais Recebidas</h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
              {state.admin.encomendasPendentes.length} Pendentes
            </span>
          </div>
          {state.admin.encomendasPendentes.length === 0 ? (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-500">
              Nenhuma encomenda pendente.
            </div>
          ) : (
            <div className="space-y-2">
              {state.admin.encomendasPendentes.map((enc) => (
                <div key={enc.id} className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex justify-between items-center text-xs font-mono">
                  <div>
                    <div className="font-bold text-slate-900">{enc.prodNome} ({enc.qtd} un.)</div>
                    <div className="text-amber-800">
                      {enc.tempoAprovacao > 0 ? `A aguardar carimbo: ${enc.tempoAprovacao}s` : "Pronto a emitir PO"}
                    </div>
                  </div>
                  <button
                    disabled={enc.tempoAprovacao > 0}
                    onClick={() => actions.aprovarOrdemAdmin(enc.id)}
                    className="px-3 py-1.5 bg-slate-900 disabled:opacity-40 text-white rounded font-bold"
                  >
                    Emitir PO
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="kpi-card p-5 space-y-3">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-900">Conferência de Faturas (Fábrica)</h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-slate-100 text-slate-700 border border-slate-200">
              {state.admin.faturasPendentes.length} Faturas
            </span>
          </div>
          {state.admin.faturasPendentes.length === 0 ? (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-500">
              Nenhuma fatura pendente de conferência.
            </div>
          ) : (
            <div className="space-y-2">
              {state.admin.faturasPendentes.map((fat) => (
                <div key={fat.id} className="p-3 bg-sky-50 border border-sky-200 rounded-lg flex justify-between items-center text-xs font-mono">
                  <span>{fat.id} · {fat.valorComIva.toLocaleString("pt-PT")} € c/ IVA</span>
                  <button
                    onClick={() => actions.aprovarFaturaAdmin(fat.id)}
                    className="px-3 py-1 bg-sky-600 text-white rounded font-bold"
                  >
                    Conferir
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

export function FabricaCockpit({ state, actions }: StationProps) {
  return (
    <section className="space-y-3">
      <div className="flex justify-between items-end border-b border-black/10 pb-2.5">
        <div>
          <span className="inline-block px-2 py-0.5 bg-sky-500 text-white text-[10px] font-mono font-bold uppercase rounded">
            Posto 8: Fábrica
          </span>
          <h1 className="text-xl md:text-2xl title-editorial text-slate-900 mt-1">Produção de Bases &amp; Faturação Comercial</h1>
          <p className="text-[11px] text-slate-500">Cumpra os pedidos de compra urgente da pizzaria e emita guias de transporte e faturas</p>
        </div>
        <ThreeCockpitArtifact
          variant="fabrica"
          alertLevel={state.fabrica.posPendentes.length >= 2 ? "critical" : state.round === 1 ? "warning" : "ok"}
          activity={Math.min(1, (state.fabrica.posPendentes.length + state.fabrica.bufferBases) / 6)}
          className="hidden sm:block w-24 h-12"
          label="Célula 3D"
        />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-emerald-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Bases Fabricadas</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.cockpitStats.fab.basesFabricadas} un.</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-sky-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Faturado c/ IVA 23% (€)</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">
            {state.cockpitStats.fab.valorFaturadoTotal.toLocaleString("pt-PT")} €
          </div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-purple-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Ordens Cumpridas</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.cockpitStats.fab.posCumpridas} POs</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-amber-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Bases em Buffer Pronto</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{state.fabrica.bufferBases} un.</div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="kpi-card p-3 sm:p-4 space-y-2.5">
          <div className="flex justify-between items-center">
            <h3 className="text-sm font-bold text-slate-900">Pedidos de Compra Urgente (POs Recebidas)</h3>
            <span className="text-[10px] font-mono px-2 py-0.5 rounded bg-amber-50 text-amber-800 border border-amber-200">
              {state.fabrica.posPendentes.length} Pendentes
            </span>
          </div>
          {state.fabrica.posPendentes.length === 0 ? (
            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono text-slate-500">
              Nenhum pedido de compra urgente pendente.
            </div>
          ) : (
            <div className="space-y-2">
              {state.fabrica.posPendentes.map((po) => (
                <div key={po.id} className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex justify-between items-center text-xs font-mono">
                  <span>{po.prodNome} ({po.qtd} un.)</span>
                  <button
                    onClick={() => actions.cumprirPOFabrica(po.id)}
                    className="px-3 py-1.5 bg-slate-900 text-white rounded font-bold"
                  >
                    Fabricar &amp; Expedir c/ Fatura
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="kpi-card p-5 space-y-3">
          <h3 className="text-sm font-bold text-slate-900">Célula de Produção de Bases de Pizza</h3>
          <p className="text-xs text-slate-500">Ronda 1: Montagem manual morosa (camada protetora, cortar e furar folha) • Ronda 2: Peça única ágil</p>
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-3">
            <div className="flex justify-between text-xs font-mono">
              <span>Bases Produzidas Prontas na Fábrica:</span>
              <span className="font-bold">{state.fabrica.bufferBases} un.</span>
            </div>
            <button
              onClick={actions.fabricarBaseManualFabrica}
              className="touch-btn w-full py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-mono font-bold"
            >
              FABRICAR 1 BASE DE PIZZA (PRODUÇÃO MANUAL)
            </button>
            <button
              onClick={actions.despacharBufferBasesPizzaria}
              className="touch-btn w-full py-2.5 bg-sky-600 hover:bg-sky-500 text-white rounded-lg text-xs font-mono font-bold"
            >
              EXPEDIR BASES PRONTAS À PIZZARIA (C/ GUIA &amp; FATURA)
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ObservadorCockpit({
  obsNum,
  state,
  actions,
}: StationProps & { obsNum: 1 | 2 | 3 | 4 | 5 }) {
  const obsKey = `obs${obsNum}` as "obs1" | "obs2" | "obs3" | "obs4" | "obs5";
  const myMudas = state.mudasByObserver[obsKey];
  const myTotal = Object.values(myMudas).reduce((a, b) => a + b, 0);
  const globalTotal = Object.values(state.mudas).reduce((a, b) => a + b, 0);
  const mudaLabels: { key: keyof LeanLabState["mudas"]; title: string; color: string }[] = [
    { key: "espera", title: "Desperdício 1: Espera", color: "text-sky-700" },
    { key: "transporte", title: "Desperdício 2: Transporte", color: "text-sky-700" },
    { key: "sobreprocessamento", title: "Desperdício 3: Burocracia", color: "text-sky-700" },
    { key: "defeitos", title: "Desperdício 4: Defeitos", color: "text-red-600" },
    { key: "inventario", title: "Desperdício 5: Inventário", color: "text-sky-700" },
    { key: "movimento", title: "Desperdício 6: Movimento", color: "text-sky-700" },
    { key: "sobreproducao", title: "Desperdício 7: Sobreprodução", color: "text-sky-700" },
    { key: "talento", title: "Desperdício 8: Talento", color: "text-emerald-600" },
  ];

  const topMuda =
    myTotal === 0
      ? "A Monitorizar"
      : mudaLabels.reduce((best, cur) =>
          myMudas[cur.key] > myMudas[best.key] ? cur : best
        ).title.split(": ")[1];

  return (
    <section className="space-y-3">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-2 border-b border-black/10 pb-2.5">
        <div>
          <span className="inline-block px-2 py-0.5 bg-sky-500 text-white text-[10px] font-mono font-bold uppercase rounded">
            Posto 9{String.fromCharCode(64 + obsNum)}: Observador {obsNum}
          </span>
          <h1 className="text-xl md:text-2xl title-editorial text-slate-900 mt-1">
            Identificação de Desperdícios — Observador {obsNum}
          </h1>
          <p className="text-[11px] text-slate-500">
            Toque nos cartões a cada desperdício observado para alimentar a Reunião Diária
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="text-right font-mono flex sm:block items-center gap-2">
            <div className="text-[10px] text-slate-500">Total Consolidado (Obs 1–5)</div>
            <div className="text-lg font-bold text-slate-900">{globalTotal} desperdícios</div>
          </div>
          <ThreeCockpitArtifact
            variant="observador"
            alertLevel={globalTotal >= 10 ? "warning" : "ok"}
            activity={Math.min(1, globalTotal / 15)}
            className="hidden sm:block w-24 h-12"
            label="Radar 3D"
          />
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-red-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Os Meus Registos (Obs {obsNum})</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-red-600 mt-0.5">{myTotal} desperdícios</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-amber-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Desperdício Crítico (Top 1)</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-amber-600 mt-0.5">{topMuda}</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-sky-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Desperdício de Espera</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{myMudas.espera}</div>
        </div>
        <div className="kpi-card p-2.5 sm:p-3 border-l-4 border-l-purple-500">
          <div className="text-[10px] font-mono font-bold text-slate-400 uppercase">Desperdício de Transporte</div>
          <div className="text-lg sm:text-xl font-mono font-bold text-slate-900 mt-0.5">{myMudas.transporte}</div>
        </div>
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-2 sm:gap-3">
        {mudaLabels.map((m) => (
          <button
            key={m.key}
            onClick={() => actions.incrementMuda(obsKey, m.key)}
            className="kpi-card p-3 sm:p-4 text-center hover:border-sky-400 transition touch-btn"
          >
            <div className={`text-[11px] sm:text-xs font-mono font-bold ${m.color}`}>{m.title}</div>
            <div className={`text-2xl sm:text-3xl font-mono font-bold mt-1 ${m.key === "defeitos" ? "text-red-600" : m.key === "talento" ? "text-emerald-600" : "text-slate-900"}`}>
              {myMudas[m.key]}
            </div>
          </button>
        ))}
      </div>
    </section>
  );
}
