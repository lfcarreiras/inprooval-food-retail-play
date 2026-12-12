"use client";

import React, { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  Layers,
  Box,
  Compass,
  Sparkles,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
} from "lucide-react";
import { PostoId } from "@/types/lean-lab";

export type OnboardingStationId =
  | "clientes"
  | "loja"
  | "cafetaria"
  | "pizzaria"
  | "armazem"
  | "entreposto"
  | "administrativo"
  | "fabrica"
  | "observadores";

interface StationStep {
  num: number;
  title: string;
  desc: string;
  rondaDiff: string;
  estadoLabel: string;
  fluxoLabel: string;
  regraLabel: string;
  calloutPos: [number, number]; // normalized 0..1 on blueprint canvas
  camPos: [number, number, number];
  lookAt: [number, number, number];
}

interface OnboardingStationDef {
  id: OnboardingStationId;
  badge: string;
  name: string;
  subtitle: string;
  mission: string;
  accentHex: string;
  steps: StationStep[];
}

export const ONBOARDING_STATIONS: OnboardingStationDef[] = [
  {
    id: "clientes",
    badge: "Posto 1A & 1B",
    name: "Clientes (1 & 2)",
    subtitle: "Compras no linear & pedidos na cafetaria",
    mission: "Executar 20 listas de compras nos 15 min da ronda e avaliar o nível de serviço (VoC).",
    accentHex: "#0284c7",
    steps: [
      {
        num: 1,
        title: "Receção da lista de compras",
        desc: "O cliente recebe uma lista com SKUs de loja (Mercearia, Frio, Eletro/Têxtil) e itens de Cafetaria/Pizzaria.",
        rondaDiff: "Em ambas as rondas são exatamente 20 listas com ritmo calibrado para os 15 minutos.",
        estadoLabel: "NOVA LISTA",
        fluxoLabel: "Cliente → Linear",
        regraLabel: "20 listas / 15 min",
        calloutPos: [0.16, 0.56],
        camPos: [4.2, 3.0, 5.2],
        lookAt: [-1.2, 0.4, 0],
      },
      {
        num: 2,
        title: "Picagem dos produtos no linear",
        desc: "Percorre os corredores da Loja e pica cada SKU. Se o linear estiver vazio, regista venda perdida e reclama.",
        rondaDiff: "Ronda 1: ruturas frequentes por falta de sinal visual. Ronda 2: reposição Kanban mantém stock.",
        estadoLabel: "A PICAR SKUS",
        fluxoLabel: "Carrinho ↔ Estantes",
        regraLabel: "Rutura = Venda Perdida",
        calloutPos: [0.46, 0.42],
        camPos: [0.4, 2.8, 4.8],
        lookAt: [0, 0.5, 0],
      },
      {
        num: 3,
        title: "Pedido no balcão da Cafetaria",
        desc: "Solicita Café Espresso, Pastel de Nata ou Pizzas. O cronómetro de espera arranca imediatamente.",
        rondaDiff: "Espera >20s passa a Amarelo; >40s gera VoC Vermelho e reclamação formal.",
        estadoLabel: "EM ESPERA BALCÃO",
        fluxoLabel: "Cliente → Cafetaria",
        regraLabel: "VoC Verde < 20s",
        calloutPos: [0.74, 0.48],
        camPos: [3.2, 2.4, 4.4],
        lookAt: [1.3, 0.5, 0],
      },
      {
        num: 4,
        title: "Checkout & avaliação VoC",
        desc: "Conclui a lista ao recolher todos os itens e atribui a cor de satisfação (Verde, Amarelo ou Vermelho).",
        rondaDiff: "Objetivo Lean: maximizar Clientes Verdes e faturação real sem perdas.",
        estadoLabel: "LISTA CONCLUÍDA",
        fluxoLabel: "Checkout → Torre",
        regraLabel: "Meta: 100% Verdes",
        calloutPos: [0.88, 0.62],
        camPos: [4.5, 3.4, 4.5],
        lookAt: [0.5, 0.3, 0],
      },
    ],
  },
  {
    id: "loja",
    badge: "Posto 2",
    name: "Loja (36 SKUs)",
    subtitle: "Gestão de lineares & disparo Kanban",
    mission: "Manter os 36 SKUs disponíveis no linear e disparar reposição antes de atingir rutura.",
    accentHex: "#0ea5e9",
    steps: [
      {
        num: 1,
        title: "Monitorização dos 36 SKUs",
        desc: "Cada linear tem capacidade máxima (4 un.). O operador acompanha o consumo em tempo real pelos clientes.",
        rondaDiff: "Na Ronda 1, o operador só descobre faltas quando o cliente toca a campainha.",
        estadoLabel: "LINEAR CONFORME",
        fluxoLabel: "36 SKUs em exposição",
        regraLabel: "Capacidade: 4 un./SKU",
        calloutPos: [0.22, 0.38],
        camPos: [-3.2, 2.8, 5.0],
        lookAt: [-0.8, 0.6, 0],
      },
      {
        num: 2,
        title: "Deteção de pré-rutura",
        desc: "Quando o stock do linear desce para 1–2 unidades, o indicador passa a Amarelo/Vermelho (alerta visual).",
        rondaDiff: "Ronda 2 introduce sinalização visual imediata de pré-rutura no linear.",
        estadoLabel: "PRÉ-RUTURA",
        fluxoLabel: "Sensor Linear → Alerta",
        regraLabel: "Ponto de Encomenda ≤ 2",
        calloutPos: [0.48, 0.38],
        camPos: [0.0, 2.5, 4.5],
        lookAt: [0, 0.7, 0],
      },
      {
        num: 3,
        title: "Disparo de cartão Kanban",
        desc: "Com um toque, envia o cartão Kanban ao Armazém pedindo reposição exata do SKU em falta.",
        rondaDiff: "Ronda 1: pedidos reativos em lote. Ronda 2: fluxo Pull unitário via Kanban.",
        estadoLabel: "KANBAN ENVIADO",
        fluxoLabel: "Loja → Armazém",
        regraLabel: "Sinal Pull Digital",
        calloutPos: [0.68, 0.32],
        camPos: [2.8, 2.9, 4.6],
        lookAt: [0.8, 0.6, 0],
      },
      {
        num: 4,
        title: "Reposição & linear cheio",
        desc: "O Armazém entrega as unidades no linear, restaurando o nível verde e evitando vendas perdidas.",
        rondaDiff: "Reduz ruturas a zero e estabiliza o nível de serviço da Loja.",
        estadoLabel: "REPOSTO",
        fluxoLabel: "Armazém → Linear",
        regraLabel: "Zero Ruturas",
        calloutPos: [0.82, 0.58],
        camPos: [4.2, 3.2, 4.8],
        lookAt: [0.2, 0.4, 0],
      },
    ],
  },
  {
    id: "cafetaria",
    badge: "Posto 3",
    name: "Cafetaria",
    subtitle: "Cafés, Pastéis & interface Pizzaria",
    mission: "Atender pedidos rápidos no balcão em menos de 20s e coordenar pizzas com a Pizzaria.",
    accentHex: "#10b981",
    steps: [
      {
        num: 1,
        title: "Entrada de pedido no balcão",
        desc: "O pedido do cliente chega ao ecrã da Cafetaria com temporizador de espera ativo.",
        rondaDiff: "Pedidos acumulados sem visibilidade geram filas e reclamações.",
        estadoLabel: "NOVO PEDIDO",
        fluxoLabel: "Cliente → Balcão",
        regraLabel: "SLA Alvo < 20s",
        calloutPos: [0.2, 0.56],
        camPos: [-3.5, 2.6, 4.6],
        lookAt: [-0.8, 0.5, 0],
      },
      {
        num: 2,
        title: "Extração Espresso & Pastel",
        desc: "Aciona a máquina de café (ciclo 15s) ou serve Pastel de Nata diretamente da vitrina.",
        rondaDiff: "Capacidade limitada da máquina exige ritmo constante sem acumular pedidos.",
        estadoLabel: "EM EXTRAÇÃO (15S)",
        fluxoLabel: "Máquina Espresso",
        regraLabel: "Ciclo fixo 15s",
        calloutPos: [0.48, 0.4],
        camPos: [0.2, 2.4, 4.2],
        lookAt: [0, 0.6, 0],
      },
      {
        num: 3,
        title: "Encaminhamento de Pizzas",
        desc: "Pedidos de Margarita ou Pepperoni são encaminhados para a fila da Pizzaria.",
        rondaDiff: "Atraso na Pizzaria bloqueia a entrega completa ao cliente na Cafetaria.",
        estadoLabel: "AGUARDA PIZZARIA",
        fluxoLabel: "Cafetaria ↔ Pizzaria",
        regraLabel: "Sincronização Forno",
        calloutPos: [0.75, 0.42],
        camPos: [3.4, 2.7, 4.6],
        lookAt: [1.0, 0.5, 0],
      },
      {
        num: 4,
        title: "Entrega ao cliente",
        desc: "Entrega o tabuleiro completo no balcão, fechando o ciclo antes dos 40s críticos.",
        rondaDiff: "Fluxo fluido mantém 0 reclamações e VoC Verde.",
        estadoLabel: "SERVIDO",
        fluxoLabel: "Balcão → Cliente",
        regraLabel: "0 Reclamações",
        calloutPos: [0.86, 0.6],
        camPos: [4.2, 3.0, 5.0],
        lookAt: [0.4, 0.4, 0],
      },
    ],
  },
  {
    id: "pizzaria",
    badge: "Posto 4",
    name: "Pizzaria",
    subtitle: "Montagem, Forno 20s & Bases",
    mission: "Confeccionar pizzas dentro da capacidade Poka-Yoke do forno e garantir stock de bases.",
    accentHex: "#f59e0b",
    steps: [
      {
        num: 1,
        title: "Receção de ordem de pizza",
        desc: "Recebe pedidos de Margarita ou Pepperoni vindos da Cafetaria e verifica ingredientes disponíveis.",
        rondaDiff: "Sem controlo de bases/queijo/tomate, a linha para subitamente.",
        estadoLabel: "ORDEM NA FILA",
        fluxoLabel: "Cafetaria → Pizzaria",
        regraLabel: "BOM: 1 Base + 4+4",
        calloutPos: [0.2, 0.5],
        camPos: [-3.4, 2.7, 4.8],
        lookAt: [-0.8, 0.5, 0],
      },
      {
        num: 2,
        title: "Montagem & Forno (20s)",
        desc: "Consome 1 Base, 4 Queijo e 4 Tomate/Pepperoni, e coloca no forno com temporizador de 20s.",
        rondaDiff: "O forno tem capacidade física máxima (Poka-Yoke): não aceita sobrecarga.",
        estadoLabel: "NO FORNO (20S)",
        fluxoLabel: "Bancada → Forno",
        regraLabel: "Capacidade Máx. Forno",
        calloutPos: [0.52, 0.44],
        camPos: [0.2, 2.5, 4.4],
        lookAt: [0.2, 0.6, 0],
      },
      {
        num: 3,
        title: "Saída & entrega à Cafetaria",
        desc: "Assim que o ciclo de 20s termina, a pizza sai pronta para o balcão da Cafetaria.",
        rondaDiff: "Tempo estável evita acumulação de clientes em espera.",
        estadoLabel: "PIZZA PRONTA",
        fluxoLabel: "Forno → Cafetaria",
        regraLabel: "Takt Time 20s",
        calloutPos: [0.76, 0.56],
        camPos: [3.2, 2.4, 4.6],
        lookAt: [1.1, 0.5, 0],
      },
      {
        num: 4,
        title: "Pedido de novas bases",
        desc: "Quando as bases baixam, dispara pedido de reposição ao Administrativo/Fábrica.",
        rondaDiff: "Ronda 1: passa por visto de 10s no Administrativo. Ronda 2: pedido direto à Fábrica.",
        estadoLabel: "REPOSIÇÃO BASES",
        fluxoLabel: "Pizzaria → Admin/Fábrica",
        regraLabel: "Pull Direto (R2)",
        calloutPos: [0.85, 0.28],
        camPos: [4.2, 3.2, 4.8],
        lookAt: [0.4, 0.5, 0],
      },
    ],
  },
  {
    id: "armazem",
    badge: "Posto 5",
    name: "Armazém",
    subtitle: "Estantes internas & Cais de descarga",
    mission: "Atender rapidamente os Kanbans da Loja e gerir o stock tampão vindo do Entreposto.",
    accentHex: "#0284c7",
    steps: [
      {
        num: 1,
        title: "Receção de Kanban da Loja",
        desc: "Cada pré-rutura na Loja aparece como cartão Kanban prioritário no painel do Armazém.",
        rondaDiff: "Ronda 1: deslocações desorganizadas. Ronda 2: prioridade visual clara.",
        estadoLabel: "KANBAN RECEBIDO",
        fluxoLabel: "Loja → Armazém",
        regraLabel: "Prioridade Rutura",
        calloutPos: [0.22, 0.34],
        camPos: [-3.4, 2.9, 4.9],
        lookAt: [-0.8, 0.6, 0],
      },
      {
        num: 2,
        title: "Picking nas estantes",
        desc: "O operador localiza o SKU na estante de Armazém e recolhe a quantidade exata.",
        rondaDiff: "Stock por SKU começa em 8 un.; se esgotar, aguarda palete do Entreposto.",
        estadoLabel: "EM PICKING",
        fluxoLabel: "Estante → Porta-Paletes",
        regraLabel: "Picking Exato",
        calloutPos: [0.5, 0.45],
        camPos: [0.0, 2.6, 4.5],
        lookAt: [0, 0.6, 0],
      },
      {
        num: 3,
        title: "Abastecimento do linear",
        desc: "Transporta os artigos até ao linear correspondente da Loja, fechando o Kanban.",
        rondaDiff: "Movimento curto e frequente evita ruturas em cascata.",
        estadoLabel: "A REPOR LOJA",
        fluxoLabel: "Armazém → Loja",
        regraLabel: "Fecho de Kanban",
        calloutPos: [0.76, 0.54],
        camPos: [3.1, 2.6, 4.7],
        lookAt: [0.9, 0.5, 0],
      },
      {
        num: 4,
        title: "Descarga no Cais",
        desc: "Recebe paletes trazidas pela carrinha do Entreposto e arruma nas estantes.",
        rondaDiff: "Lotes de 2 paletes (R1) criam picos no Cais; pequenos lotes (R2) suavizam o trabalho.",
        estadoLabel: "CAIS EM DESCARGA",
        fluxoLabel: "Entreposto → Cais",
        regraLabel: "Stock Tampão",
        calloutPos: [0.88, 0.66],
        camPos: [4.4, 3.2, 4.8],
        lookAt: [0.4, 0.4, 0],
      },
    ],
  },
  {
    id: "entreposto",
    badge: "Posto 6",
    name: "Entreposto",
    subtitle: "Consolidação de paletes & carrinha",
    mission: "Expedir paletes de 4 unidades para o Armazém sem criar esperas artificiais.",
    accentHex: "#0f172a",
    steps: [
      {
        num: 1,
        title: "Pedido de reposição do Armazém",
        desc: "Quando um SKU baixa no Armazém, surge ordem de expedição no Entreposto.",
        rondaDiff: "Ronda 1 bloqueia expedição até juntar 2 paletes; Ronda 2 liberta de imediato.",
        estadoLabel: "ORDEM EM ESPERA",
        fluxoLabel: "Armazém → Entreposto",
        regraLabel: "Palete = 4 un.",
        calloutPos: [0.22, 0.5],
        camPos: [-3.8, 2.8, 5.0],
        lookAt: [-1.0, 0.5, 0],
      },
      {
        num: 2,
        title: "Carga da carrinha no cais",
        desc: "As paletes são carregadas na carrinha. Na Ronda 1 a carrinha fica parada à espera da 2.ª palete.",
        rondaDiff: "Desperdício de Espera & Lote Mínimo visível na Ronda 1.",
        estadoLabel: "EM CARGA NO CAIS",
        fluxoLabel: "Cais → Carrinha",
        regraLabel: "R1: Lote 2 | R2: Peça-a-Peça",
        calloutPos: [0.48, 0.52],
        camPos: [0.0, 2.5, 4.6],
        lookAt: [0, 0.5, 0],
      },
      {
        num: 3,
        title: "Trânsito até ao Armazém",
        desc: "A carrinha percorre o trajeto logístico até ao Cais do Armazém.",
        rondaDiff: "Viagens mais frequentes com lotes pequenos reduzem o Lead Time total.",
        estadoLabel: "EM TRÂNSITO",
        fluxoLabel: "Entreposto → Armazém",
        regraLabel: "Lead Time Logístico",
        calloutPos: [0.72, 0.56],
        camPos: [3.2, 2.7, 4.7],
        lookAt: [0.8, 0.5, 0],
      },
      {
        num: 4,
        title: "Entrega & retorno",
        desc: "Descarrega as paletes no Armazém e regressa ao Entreposto para novo ciclo.",
        rondaDiff: "Zero esperas no cais elimina ruturas prolongadas na Loja.",
        estadoLabel: "ENTREGUE",
        fluxoLabel: "Cais Armazém",
        regraLabel: "Fluxo Contínuo",
        calloutPos: [0.88, 0.58],
        camPos: [4.4, 3.2, 4.8],
        lookAt: [0.5, 0.4, 0],
      },
    ],
  },
  {
    id: "administrativo",
    badge: "Posto 7",
    name: "Administrativo",
    subtitle: "Ordens de Compra (PO) & Burocracia",
    mission: "Evidenciar o impacto do visto burocrático (10s) face à automação/fluxo direto.",
    accentHex: "#ef4444",
    steps: [
      {
        num: 1,
        title: "Receção de requisição da Pizzaria",
        desc: "O pedido de bases/ingredientes da Pizzaria entra na caixa de aprovação administrativa.",
        rondaDiff: "Na Ronda 1 todas as requisições param aqui obrigatoriamente.",
        estadoLabel: "REQUISIÇÃO PENDENTE",
        fluxoLabel: "Pizzaria → Administrativo",
        regraLabel: "Controlo Centralizado",
        calloutPos: [0.22, 0.48],
        camPos: [-3.4, 2.7, 4.6],
        lookAt: [-0.8, 0.5, 0],
      },
      {
        num: 2,
        title: "Visto burocrático (10s)",
        desc: "O técnico valida e carimba a requisição, consumindo 10 segundos de Lead Time não-valor acrescentado.",
        rondaDiff: "Ronda 1: 10s de atraso por PO. Ronda 2: visto eliminado (fluxo direto).",
        estadoLabel: "EM VALIDAÇÃO (10S)",
        fluxoLabel: "Carimbo & Registo",
        regraLabel: "Muda: Sobreprocessamento",
        calloutPos: [0.5, 0.44],
        camPos: [0.0, 2.5, 4.3],
        lookAt: [0, 0.5, 0],
      },
      {
        num: 3,
        title: "Emissão da Ordem de Compra (PO)",
        desc: "Gera o documento oficial PO e envia à Fábrica para iniciar produção.",
        rondaDiff: "Cada segundo perdido aqui atrasa toda a cadeia da Pizzaria.",
        estadoLabel: "PO EMITIDA",
        fluxoLabel: "Admin → Fábrica",
        regraLabel: "Ordem Formal",
        calloutPos: [0.76, 0.48],
        camPos: [3.2, 2.6, 4.6],
        lookAt: [0.9, 0.5, 0],
      },
      {
        num: 4,
        title: "Eliminação do desperdício (R2)",
        desc: "Na Ronda 2, o pedido segue direto da Pizzaria para a Fábrica com visibilidade em tempo real.",
        rondaDiff: "Lead Time burocrático cai para 0 segundos.",
        estadoLabel: "FLUXO DIRETO (0S)",
        fluxoLabel: "Pizzaria → Fábrica",
        regraLabel: "Zero Burocracia",
        calloutPos: [0.86, 0.3],
        camPos: [4.2, 3.1, 4.8],
        lookAt: [0.2, 0.5, 0],
      },
    ],
  },
  {
    id: "fabrica",
    badge: "Posto 8",
    name: "Fábrica",
    subtitle: "Produção de bases, ingredientes & faturas",
    mission: "Produzir bases de pizza e ingredientes em resposta às POs e expedir sem defeitos.",
    accentHex: "#10b981",
    steps: [
      {
        num: 1,
        title: "Entrada da PO / Pedido direto",
        desc: "A Fábrica recebe a Ordem de Compra (R1) ou o sinal Pull direto da Pizzaria (R2).",
        rondaDiff: "Ronda 2 elimina o atraso inicial de 10s da aprovação.",
        estadoLabel: "PO NA LINHA",
        fluxoLabel: "Admin/Pizzaria → Fábrica",
        regraLabel: "Ordem de Fabrico",
        calloutPos: [0.2, 0.48],
        camPos: [-3.5, 2.7, 4.8],
        lookAt: [-0.9, 0.5, 0],
      },
      {
        num: 2,
        title: "Produção em linha",
        desc: "Prepara lotes de Bases de Pizza, Queijo e Tomate na linha de montagem.",
        rondaDiff: "Ronda 1: montagem complexa. Ronda 2: pré-preparação padronizada mais rápida.",
        estadoLabel: "EM PRODUÇÃO",
        fluxoLabel: "Tapete Rolante",
        regraLabel: "Qualidade à 1.ª",
        calloutPos: [0.5, 0.48],
        camPos: [0.0, 2.5, 4.4],
        lookAt: [0, 0.5, 0],
      },
      {
        num: 3,
        title: "Expedição para a Pizzaria",
        desc: "As caixas produzidas seguem diretamente para o stock da Pizzaria.",
        rondaDiff: "Reposição rápida impede paragens do forno.",
        estadoLabel: "EXPEDIDO",
        fluxoLabel: "Fábrica → Pizzaria",
        regraLabel: "Entrega Direta",
        calloutPos: [0.76, 0.52],
        camPos: [3.1, 2.6, 4.6],
        lookAt: [0.9, 0.5, 0],
      },
      {
        num: 4,
        title: "Faturação interna",
        desc: "Regista o valor produzido e o tempo de ciclo na Torre de Controlo.",
        rondaDiff: "Permite comparar produtividade e custo fabril entre rondas.",
        estadoLabel: "FATURA EMITIDA",
        fluxoLabel: "Fábrica → Torre",
        regraLabel: "Controlo Financeiro",
        calloutPos: [0.88, 0.34],
        camPos: [4.3, 3.2, 4.8],
        lookAt: [0.3, 0.4, 0],
      },
    ],
  },
  {
    id: "observadores",
    badge: "Posto 9 (1 a 5)",
    name: "Observadores",
    subtitle: "Auditoria Gemba dos 8 Desperdícios",
    mission: "Observar a operação sem intervir e registar em tempo real os 8 desperdícios (Mudas).",
    accentHex: "#6366f1",
    steps: [
      {
        num: 1,
        title: "Observação no Gemba",
        desc: "Até 5 observadores posicionam-se junto aos fluxos físicos (Loja, Cafetaria, Cais, Administrativo).",
        rondaDiff: "Olhar neutro focado no processo, nunca nas pessoas.",
        estadoLabel: "GEMBA WALK",
        fluxoLabel: "Auditoria Visual",
        regraLabel: "Até 5 Observadores",
        calloutPos: [0.22, 0.46],
        camPos: [-3.4, 3.0, 5.0],
        lookAt: [-0.8, 0.5, 0],
      },
      {
        num: 2,
        title: "Identificação dos 8 Desperdícios",
        desc: "Deteta Esperas, Transporte em vazio, Stock em excesso, Movimentações, Defeitos, Sobreprodução, Sobreprocessamento e Talento.",
        rondaDiff: "Ronda 1 gera picos de Esperas e Burocracia; Ronda 2 mede a redução real.",
        estadoLabel: "DESPERDÍCIO DETETADO",
        fluxoLabel: "8 Categorias Lean",
        regraLabel: "Registo 1-Clique",
        calloutPos: [0.52, 0.42],
        camPos: [0.2, 2.7, 4.6],
        lookAt: [0, 0.5, 0],
      },
      {
        num: 3,
        title: "Consolidação em tempo real",
        desc: "Todos os toques dos 5 observadores somam no painel consolidado da Torre de Controlo.",
        rondaDiff: "Cria evidência quantitativa imediata para a reunião de equipa.",
        estadoLabel: "SINCRONIZADO",
        fluxoLabel: "Obs 1–5 → Torre",
        regraLabel: "Pareto ao Vivo",
        calloutPos: [0.76, 0.44],
        camPos: [3.2, 2.7, 4.7],
        lookAt: [0.9, 0.5, 0],
      },
      {
        num: 4,
        title: "Base para o Plano Kaizen",
        desc: "No final da ronda, o ranking dos desperdícios orienta as melhorias da Ronda 2.",
        rondaDiff: "Liga a observação de terreno diretamente às decisões de redesenho.",
        estadoLabel: "KAIZEN ATIVO",
        fluxoLabel: "Dados → Melhoria",
        regraLabel: "PDCA Contínuo",
        calloutPos: [0.88, 0.58],
        camPos: [4.3, 3.2, 4.9],
        lookAt: [0.4, 0.4, 0],
      },
    ],
  },
];

export function mapPostoToOnboarding(p: PostoId): OnboardingStationId {
  if (p === "cliente_1" || p === "cliente_2") return "clientes";
  if (p === "loja") return "loja";
  if (p === "cafetaria") return "cafetaria";
  if (p === "pizzaria") return "pizzaria";
  if (p === "armazem") return "armazem";
  if (p === "entreposto") return "entreposto";
  if (p === "administrativo") return "administrativo";
  if (p === "fabrica") return "fabrica";
  if (p.startsWith("observador_")) return "observadores";
  return "clientes";
}

/* ============================================================================
   BLUEPRINT LIVE CANVAS (Inspired by innknowledge.pt/sensor-gate/como-funciona)
   Animated CAD/blueprint characters, equipment, sensors & callout markers
   ============================================================================ */
export function BlueprintLiveCanvas({
  station,
  stepIdx,
}: {
  station: OnboardingStationDef;
  stepIdx: number;
}) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const stepRef = useRef(stepIdx);
  const stationRef = useRef(station);
  stepRef.current = stepIdx;
  stationRef.current = station;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();

    const drawPerson = (x: number, y: number, color: string, walkingPhase: number, label?: string) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.strokeStyle = color;
      ctx.fillStyle = "#ffffff";
      ctx.lineWidth = 2;
      // Head
      ctx.beginPath();
      ctx.arc(0, -28, 6.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      // Torso
      ctx.beginPath();
      ctx.moveTo(0, -21);
      ctx.lineTo(0, -6);
      ctx.stroke();
      // Arms
      const armSwing = Math.sin(walkingPhase) * 6;
      ctx.beginPath();
      ctx.moveTo(-8, -17 + armSwing * 0.4);
      ctx.lineTo(0, -19);
      ctx.lineTo(9, -15 - armSwing * 0.4);
      ctx.stroke();
      // Legs
      ctx.beginPath();
      ctx.moveTo(0, -6);
      ctx.lineTo(-5 - armSwing * 0.6, 8);
      ctx.moveTo(0, -6);
      ctx.lineTo(5 + armSwing * 0.6, 8);
      ctx.stroke();
      if (label) {
        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(label, 0, -40);
      }
      ctx.restore();
    };

    const drawBox = (x: number, y: number, w: number, h: number, stroke: string, fill = "#ffffff", label?: string) => {
      ctx.save();
      ctx.fillStyle = fill;
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.8;
      ctx.fillRect(x, y, w, h);
      ctx.strokeRect(x, y, w, h);
      if (label) {
        ctx.fillStyle = stroke;
        ctx.font = "bold 9px monospace";
        ctx.textAlign = "center";
        ctx.fillText(label, x + w / 2, y - 5);
      }
      ctx.restore();
    };

    const drawPulse = (x: number, y: number, color: string, t: number) => {
      const r = 10 + ((t * 1.4) % 1) * 20;
      const alpha = 1 - ((t * 1.4) % 1);
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = alpha * 0.65;
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    };

    const drawCallout = (x: number, y: number, num: number, active: boolean, accent: string, t: number) => {
      ctx.save();
      if (active) drawPulse(x, y, accent, t);
      ctx.fillStyle = active ? accent : "#ffffff";
      ctx.strokeStyle = accent;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(x, y, active ? 13 : 11, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = active ? "#ffffff" : accent;
      ctx.font = "bold 11px monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(String(num), x, y + 0.5);
      ctx.restore();
    };

    const drawDashedFlow = (x1: number, y1: number, x2: number, y2: number, color: string, t: number) => {
      ctx.save();
      ctx.strokeStyle = color;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 5]);
      ctx.lineDashOffset = -t * 28;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
      ctx.restore();
    };

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const t = (now - start) / 1000;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const W = Math.max(320, Math.floor(rect.width));
      const H = Math.max(240, Math.floor(rect.height));
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // 1. Crisp Blueprint Graph Paper Grid (Sensor Gate style)
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#eef2f7";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 22) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 0; gy < H; gy += 22) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      // Floor / Baseline
      const floorY = H * 0.76;
      ctx.strokeStyle = "#0284c7";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(W * 0.05, floorY);
      ctx.lineTo(W * 0.95, floorY);
      ctx.stroke();
      // Floor hatch ticks
      ctx.lineWidth = 1;
      for (let hx = W * 0.06; hx < W * 0.94; hx += 18) {
        ctx.beginPath();
        ctx.moveTo(hx, floorY);
        ctx.lineTo(hx - 6, floorY + 7);
        ctx.stroke();
      }

      const st = stationRef.current;
      const sIdx = stepRef.current;
      const blue = "#0284c7";
      const navy = "#0f172a";
      const green = "#10b981";
      const amber = "#f59e0b";
      const red = "#ef4444";

      // 2. Station-specific live animated schematic
      if (st.id === "clientes") {
        // Shelves in center, Cafeteria counter right, Checkout far right
        drawBox(W * 0.34, floorY - 96, W * 0.24, 96, blue, "#f8fafc", "LINEAR 36 SKUS");
        for (let r = 0; r < 3; r++) {
          ctx.strokeStyle = blue;
          ctx.beginPath();
          ctx.moveTo(W * 0.35, floorY - 30 - r * 26);
          ctx.lineTo(W * 0.57, floorY - 30 - r * 26);
          ctx.stroke();
          for (let c = 0; c < 4; c++) {
            drawBox(W * 0.37 + c * 28, floorY - 46 - r * 26, 16, 14, r === 1 && c === 2 && sIdx === 1 ? amber : blue);
          }
        }
        drawBox(W * 0.68, floorY - 58, W * 0.14, 58, blue, "#f8fafc", "CAFETARIA");
        drawBox(W * 0.86, floorY - 46, W * 0.08, 46, navy, "#f8fafc", "CAIXA");

        // Animated customer position by step
        const targets = [0.16, 0.45, 0.65, 0.84];
        const cx = W * (targets[sIdx] + Math.sin(t * 2) * 0.012);
        drawPerson(cx, floorY - 8, navy, t * 5, "CLIENTE");
        // Shopping cart
        drawBox(cx + 12, floorY - 26, 20, 14, blue, "#e0f2fe");
        ctx.beginPath();
        ctx.arc(cx + 16, floorY - 6, 3, 0, Math.PI * 2);
        ctx.arc(cx + 28, floorY - 6, 3, 0, Math.PI * 2);
        ctx.strokeStyle = navy;
        ctx.stroke();

        // VoC indicator bar above
        const vocCol = sIdx === 2 ? amber : sIdx === 3 ? green : blue;
        drawBox(W * 0.68, floorY - 125, W * 0.22, 24, vocCol, "#ffffff", "TEMPO DE ESPERA (VoC)");
        ctx.fillStyle = vocCol;
        const fillW = sIdx === 2 ? W * 0.14 : sIdx === 3 ? W * 0.06 : W * 0.04;
        ctx.fillRect(W * 0.69, floorY - 119, fillW, 12);
      } else if (st.id === "loja") {
        // 3 Shelving bays + Kanban signal to warehouse
        for (let b = 0; b < 3; b++) {
          const bx = W * (0.16 + b * 0.2);
          drawBox(bx, floorY - 110, W * 0.15, 110, blue, "#f8fafc", `CORREDOR ${b + 1}`);
          for (let r = 0; r < 3; r++) {
            const isLow = b === 1 && r === 1 && (sIdx === 1 || sIdx === 2);
            drawBox(bx + 10, floorY - 30 - r * 30, W * 0.11, 16, isLow ? red : green, isLow ? "#fee2e2" : "#dcfce7");
          }
        }
        drawBox(W * 0.78, floorY - 96, W * 0.15, 96, navy, "#f8fafc", "ARMAZÉM");
        if (sIdx >= 2) {
          drawDashedFlow(W * 0.51, floorY - 68, W * 0.78, floorY - 68, amber, t);
          const prog = (t * 0.7) % 1;
          const kx = W * 0.51 + (W * 0.27) * prog;
          drawBox(kx - 14, floorY - 82, 28, 16, amber, "#fef3c7", "KANBAN");
        }
        const opX = W * (sIdx === 0 ? 0.23 : sIdx === 1 ? 0.44 : sIdx === 2 ? 0.56 : 0.68);
        drawPerson(opX, floorY - 8, blue, t * 4, "OPERADOR LOJA");
      } else if (st.id === "cafetaria") {
        // Counter, Espresso machine, Pizza pass-through
        drawBox(W * 0.26, floorY - 56, W * 0.48, 56, blue, "#f8fafc", "BALCÃO CAFETARIA");
        drawBox(W * 0.42, floorY - 102, 46, 46, navy, "#e2e8f0", "ESPRESSO");
        drawBox(W * 0.78, floorY - 90, W * 0.15, 90, amber, "#fffbeb", "PIZZARIA");
        drawPerson(W * 0.15, floorY - 8, navy, t * 2, "CLIENTE");
        drawPerson(W * (0.46 + Math.sin(t * 2) * 0.04), floorY - 64, blue, t * 5, "BARISTA");
        if (sIdx === 1) {
          // Steam / extraction arc
          drawPulse(W * 0.42 + 23, floorY - 78, green, t);
        }
        if (sIdx >= 2) {
          drawDashedFlow(W * 0.64, floorY - 65, W * 0.78, floorY - 65, amber, t);
        }
      } else if (st.id === "pizzaria") {
        // Prep bench + 20s Oven + Base stock
        drawBox(W * 0.16, floorY - 58, W * 0.24, 58, blue, "#f8fafc", "BANCADA");
        drawBox(W * 0.46, floorY - 88, W * 0.2, 88, red, "#fff1f2", "FORNO (20S)");
        drawBox(W * 0.76, floorY - 88, W * 0.16, 88, green, "#ecfdf5", "BASES / FÁBRICA");
        // Oven door arc / heat
        if (sIdx === 1) {
          drawPulse(W * 0.56, floorY - 44, red, t * 1.4);
        }
        if (sIdx === 3) {
          drawDashedFlow(W * 0.76, floorY - 55, W * 0.4, floorY - 55, green, t);
        }
        drawPerson(W * (0.3 + Math.sin(t * 2.5) * 0.06), floorY - 8, navy, t * 5, "PIZZAIOLO");
      } else if (st.id === "armazem") {
        // High bay racks + Dock (Cais) + Kanban arrival
        drawBox(W * 0.12, floorY - 86, W * 0.14, 86, amber, "#fffbeb", "LOJA");
        drawBox(W * 0.36, floorY - 122, W * 0.28, 122, blue, "#f8fafc", "ESTANTES ARMAZÉM");
        for (let r = 0; r < 3; r++) {
          for (let c = 0; c < 3; c++) {
            drawBox(W * 0.38 + c * 38, floorY - 32 - r * 34, 26, 20, blue, "#e0f2fe");
          }
        }
        drawBox(W * 0.76, floorY - 50, W * 0.18, 50, navy, "#f1f5f9", "CAIS DESCARGA");
        const px = W * (0.5 + Math.sin(t * 1.6) * 0.16);
        drawPerson(px, floorY - 8, blue, t * 5, "OPERADOR");
        drawBox(px + 14, floorY - 24, 24, 14, navy, "#bae6fd");
        if (sIdx === 0 || sIdx === 2) {
          drawDashedFlow(W * 0.26, floorY - 55, W * 0.36, floorY - 55, amber, t);
        }
      } else if (st.id === "entreposto") {
        // Dock platform + Van/Truck reversing & driving (pure Sensor Gate tribute!)
        drawBox(W * 0.1, floorY - 58, W * 0.24, 58, blue, "#f8fafc", "PLATAFORMA ENTREPOSTO");
        const truckX = sIdx === 2 ? W * (0.42 + ((t * 0.22) % 0.36)) : sIdx === 3 ? W * 0.72 : W * 0.38;
        // Truck body
        drawBox(truckX, floorY - 76, 118, 54, navy, "#ffffff", "CARRINHA");
        drawBox(truckX + 118, floorY - 58, 34, 36, navy, "#e0f2fe");
        // Wheels
        ctx.strokeStyle = navy;
        ctx.lineWidth = 2;
        [truckX + 24, truckX + 86, truckX + 134].forEach((wx) => {
          ctx.beginPath();
          ctx.arc(wx, floorY - 12, 10, 0, Math.PI * 2);
          ctx.stroke();
        });
        // Pallets inside
        drawBox(truckX + 12, floorY - 52, 24, 24, amber, "#fef3c7");
        if (sIdx >= 1) drawBox(truckX + 42, floorY - 52, 24, 24, amber, "#fef3c7");
        drawPerson(W * 0.22, floorY - 66, blue, t * 3, "OPERADOR");
        if (sIdx === 2) drawDashedFlow(W * 0.34, floorY - 35, truckX, floorY - 35, blue, t);
      } else if (st.id === "administrativo") {
        drawBox(W * 0.1, floorY - 72, W * 0.16, 72, amber, "#fffbeb", "PIZZARIA");
        drawBox(W * 0.38, floorY - 64, W * 0.24, 64, sIdx === 1 ? red : blue, "#f8fafc", "MESA ADMIN (PO)");
        drawBox(W * 0.74, floorY - 72, W * 0.16, 72, green, "#ecfdf5", "FÁBRICA");
        drawPerson(W * 0.5, floorY - 72, navy, t * 2, "TÉCNICO ADMIN");
        if (sIdx < 3) {
          drawDashedFlow(W * 0.26, floorY - 46, W * 0.38, floorY - 46, red, t);
          drawDashedFlow(W * 0.62, floorY - 46, W * 0.74, floorY - 46, blue, t);
        } else {
          // Direct bypass arc in Ronda 2
          ctx.save();
          ctx.strokeStyle = green;
          ctx.lineWidth = 2.5;
          ctx.setLineDash([7, 5]);
          ctx.lineDashOffset = -t * 32;
          ctx.beginPath();
          ctx.moveTo(W * 0.18, floorY - 78);
          ctx.quadraticCurveTo(W * 0.5, floorY - 155, W * 0.82, floorY - 78);
          ctx.stroke();
          ctx.restore();
        }
      } else if (st.id === "fabrica") {
        // Conveyor belt + crates + dispatch
        drawBox(W * 0.16, floorY - 42, W * 0.52, 24, navy, "#f1f5f9", "LINHA DE PRODUÇÃO");
        for (let i = 0; i < 4; i++) {
          const bx = W * 0.2 + ((i * 68 + t * 44) % (W * 0.44));
          drawBox(bx, floorY - 66, 26, 22, green, "#dcfce7");
        }
        drawBox(W * 0.76, floorY - 88, W * 0.16, 88, amber, "#fffbeb", "EXPEDIÇÃO");
        drawPerson(W * 0.32, floorY - 50, blue, t * 3, "PRODUÇÃO");
        drawDashedFlow(W * 0.68, floorY - 54, W * 0.76, floorY - 54, green, t);
      } else {
        // Observadores: Gemba walk + radar scan + Kaizen board
        drawBox(W * 0.14, floorY - 82, W * 0.22, 82, blue, "#f8fafc", "GEMBA (OPERAÇÃO)");
        drawBox(W * 0.68, floorY - 96, W * 0.22, 96, "#6366f1", "#eef2ff", "QUADRO KAIZEN");
        const ox = W * (0.44 + Math.sin(t * 1.4) * 0.08);
        drawPerson(ox, floorY - 8, "#6366f1", t * 4, "OBSERVADOR");
        drawPulse(ox - 18, floorY - 42, red, t);
        drawDashedFlow(ox + 12, floorY - 36, W * 0.68, floorY - 54, "#6366f1", t);
      }

      // 3. Render all 4 numbered callout pins (active step highlighted + pulsing)
      st.steps.forEach((step, idx) => {
        const cx = step.calloutPos[0] * W;
        const cy = step.calloutPos[1] * (floorY - 12);
        drawCallout(cx, cy, step.num, idx === sIdx, st.accentHex, t);
      });
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  const currentStep = station.steps[stepIdx] || station.steps[0];

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      <div className="bg-slate-900 text-white px-4 py-2 flex items-center justify-between text-[11px] font-mono">
        <span className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
          <span className="uppercase tracking-wider">{station.badge} · VISTA ESQUEMÁTICA AO VIVO</span>
        </span>
        <span className="text-sky-300">PASSO {currentStep.num} / {station.steps.length}</span>
      </div>

      <div className="relative h-[260px] sm:h-[300px] w-full">
        <canvas ref={canvasRef} className="w-full h-full block" />
      </div>

      {/* Bottom Live Display Strip (Sensor Gate #ecra style) */}
      <div className="grid grid-cols-3 border-t border-slate-200 bg-slate-50 divide-x divide-slate-200 text-center font-mono">
        <div className="p-2.5">
          <div className="text-[10px] text-slate-400 uppercase">Estado</div>
          <div className="text-xs font-bold text-slate-900 mt-0.5 truncate">{currentStep.estadoLabel}</div>
        </div>
        <div className="p-2.5">
          <div className="text-[10px] text-slate-400 uppercase">Fluxo</div>
          <div className="text-xs font-bold text-sky-600 mt-0.5 truncate">{currentStep.fluxoLabel}</div>
        </div>
        <div className="p-2.5">
          <div className="text-[10px] text-slate-400 uppercase">Regra / SLA</div>
          <div className="text-xs font-bold text-emerald-600 mt-0.5 truncate">{currentStep.regraLabel}</div>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   INTERACTIVE THREE.JS 3D STAGE (Inspired by Sensor Gate #passos stage3d)
   Solid + Blueprint EdgesGeometry 3D station model with smooth step camera lerp
   ============================================================================ */
function ThreeStationStage({
  station,
  stepIdx,
}: {
  station: OnboardingStationDef;
  stepIdx: number;
}) {
  const hostRef = useRef<HTMLDivElement | null>(null);
  const stepRef = useRef(stepIdx);
  const stationRef = useRef(station);
  stepRef.current = stepIdx;
  stationRef.current = station;

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setClearColor(0xffffff, 1);
    host.innerHTML = "";
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 100);
    camera.position.set(4.5, 3.2, 5.4);

    const ambient = new THREE.AmbientLight(0xffffff, 0.92);
    const dirLight = new THREE.DirectionalLight(0xe0f2fe, 0.75);
    dirLight.position.set(5, 8, 6);
    scene.add(ambient, dirLight);

    // Subtle CAD floor grid
    const grid = new THREE.GridHelper(11, 22, 0x0284c7, 0xe2e8f0);
    grid.position.y = -0.02;
    scene.add(grid);

    const group = new THREE.Group();
    scene.add(group);

    // CAD Helpers (Sensor Gate aesthetic: dark navy + blueprint blue EdgesGeometry + crisp white/slate solids)
    const addBox = (
      parent: THREE.Object3D,
      w: number,
      h: number,
      d: number,
      x: number,
      y: number,
      z: number,
      fillHex: number,
      edgeHex: number
    ) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: fillHex }));
      mesh.position.set(x, y, z);
      mesh.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geo),
          new THREE.LineBasicMaterial({ color: edgeHex })
        )
      );
      parent.add(mesh);
      return mesh;
    };

    const addCylinder = (
      parent: THREE.Object3D,
      rTop: number,
      rBot: number,
      h: number,
      x: number,
      y: number,
      z: number,
      fillHex: number,
      edgeHex: number,
      rotZ = 0,
      rotX = 0
    ) => {
      const geo = new THREE.CylinderGeometry(rTop, rBot, h, 16);
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: fillHex }));
      mesh.position.set(x, y, z);
      mesh.rotation.z = rotZ;
      mesh.rotation.x = rotX;
      mesh.add(
        new THREE.LineSegments(
          new THREE.EdgesGeometry(geo),
          new THREE.LineBasicMaterial({ color: edgeHex })
        )
      );
      parent.add(mesh);
      return mesh;
    };

    const buildPerson = (parent: THREE.Object3D, x: number, y: number, z: number, colorHex: number) => {
      const p = new THREE.Group();
      p.position.set(x, y, z);
      // Legs
      addBox(p, 0.1, 0.36, 0.1, -0.08, 0.18, 0, 0x0f172a, 0x0284c7);
      addBox(p, 0.1, 0.36, 0.1, 0.08, 0.18, 0, 0x0f172a, 0x0284c7);
      // Torso
      addBox(p, 0.32, 0.44, 0.18, 0, 0.58, 0, colorHex, 0x0f172a);
      // Arms
      addBox(p, 0.08, 0.34, 0.08, -0.22, 0.56, 0.04, 0xf8fafc, 0x0284c7);
      addBox(p, 0.08, 0.34, 0.08, 0.22, 0.56, 0.04, 0xf8fafc, 0x0284c7);
      // Head
      addCylinder(p, 0.12, 0.12, 0.22, 0, 0.94, 0, 0xffffff, 0x0f172a);
      parent.add(p);
      return p;
    };

    // Live CanvasTexture Display (Sensor Gate signature embedded screen!)
    const screenCanvas = document.createElement("canvas");
    screenCanvas.width = 256;
    screenCanvas.height = 160;
    const screenCtx = screenCanvas.getContext("2d");
    const screenTex = new THREE.CanvasTexture(screenCanvas);
    const drawScreen = (title: string, bigValue: string, sub: string, accent: string) => {
      if (!screenCtx) return;
      screenCtx.fillStyle = "#0f172a";
      screenCtx.fillRect(0, 0, 256, 34);
      screenCtx.fillStyle = "#ffffff";
      screenCtx.font = "bold 14px monospace";
      screenCtx.fillText(title, 12, 22);
      screenCtx.fillStyle = "#ffffff";
      screenCtx.fillRect(0, 34, 256, 126);
      screenCtx.strokeStyle = "#0284c7";
      screenCtx.lineWidth = 3;
      screenCtx.strokeRect(2, 2, 252, 156);
      screenCtx.fillStyle = accent;
      screenCtx.font = "bold 28px monospace";
      screenCtx.fillText(bigValue, 14, 90);
      screenCtx.fillStyle = "#475569";
      screenCtx.font = "bold 13px monospace";
      screenCtx.fillText(sub, 14, 132);
      screenTex.needsUpdate = true;
    };

    const addDisplayUnit = (x: number, y: number, z: number, rotY = 0) => {
      const gate = new THREE.Group();
      gate.position.set(x, y, z);
      gate.rotation.y = rotY;
      addBox(gate, 0.72, 1.15, 0.12, 0, 0.58, 0, 0x0f172a, 0x0284c7);
      const scr = new THREE.Mesh(
        new THREE.PlaneGeometry(0.58, 0.38),
        new THREE.MeshBasicMaterial({ map: screenTex })
      );
      scr.position.set(0, 0.65, 0.07);
      gate.add(scr);
      const led = new THREE.Mesh(
        new THREE.SphereGeometry(0.045, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0x10b981 })
      );
      led.position.set(0, 1.02, 0.07);
      gate.add(led);
      group.add(gate);
      return { gate, led };
    };

    // Build bespoke 3D scene for the active station
    let animUpdate: (t: number, sIdx: number) => void = () => {};

    if (station.id === "clientes") {
      // Supermarket Shelf Gondola + Customer with Trolley + Cafeteria Counter + Checkout
      for (let tier = 0; tier < 3; tier++) {
        addBox(group, 1.8, 0.08, 0.52, -0.3, 0.35 + tier * 0.42, -0.8, 0xf8fafc, 0x0284c7);
        for (let c = 0; c < 4; c++) {
          const col = tier === 1 && c === 2 ? 0xfef3c7 : 0xe0f2fe;
          addBox(group, 0.28, 0.24, 0.28, -0.9 + c * 0.4, 0.52 + tier * 0.42, -0.8, col, 0x0284c7);
        }
      }
      addBox(group, 0.08, 1.4, 0.52, -1.2, 0.7, -0.8, 0x0f172a, 0x0284c7);
      addBox(group, 0.08, 1.4, 0.52, 0.6, 0.7, -0.8, 0x0f172a, 0x0284c7);
      // Cafeteria + Checkout
      addBox(group, 1.1, 0.75, 0.6, 1.5, 0.38, -0.6, 0xf1f5f9, 0x0284c7);
      addDisplayUnit(1.5, 0.75, -0.6, -0.2);

      // Customer + Trolley
      const shopper = new THREE.Group();
      buildPerson(shopper, 0, 0, 0, 0x0ea5e9);
      addBox(shopper, 0.48, 0.34, 0.36, 0.48, 0.38, 0, 0xe0f2fe, 0x0284c7);
      addCylinder(shopper, 0.07, 0.07, 0.04, 0.3, 0.07, 0.16, 0x0f172a, 0x0284c7, 0, Math.PI / 2);
      addCylinder(shopper, 0.07, 0.07, 0.04, 0.66, 0.07, 0.16, 0x0f172a, 0x0284c7, 0, Math.PI / 2);
      shopper.position.set(-1.5, 0, 0.35);
      group.add(shopper);

      animUpdate = (t, sIdx) => {
        const targets = [-1.5, -0.45, 0.85, 1.65];
        shopper.position.x = THREE.MathUtils.lerp(shopper.position.x, targets[sIdx], 0.05);
        shopper.position.y = Math.abs(Math.sin(t * 4)) * 0.03;
        const st = station.steps[sIdx];
        drawScreen("VOC CLIENTE", st.estadoLabel, st.regraLabel, sIdx === 2 ? "#f59e0b" : "#10b981");
      };
    } else if (station.id === "loja") {
      // 3 Retail Bays with 36 SKU blocks + Operator + Kanban Pillar + Flying Kanban
      for (let b = 0; b < 3; b++) {
        const bx = -1.4 + b * 1.1;
        addBox(group, 0.88, 1.45, 0.48, bx, 0.72, -0.6, 0xf8fafc, 0x0284c7);
        for (let r = 0; r < 3; r++) {
          const isAlert = b === 1 && r === 1;
          addBox(group, 0.68, 0.22, 0.36, bx, 0.32 + r * 0.42, -0.52, isAlert ? 0xfee2e2 : 0xdcfce7, isAlert ? 0xef4444 : 0x10b981);
        }
      }
      const { led } = addDisplayUnit(1.75, 0, -0.35, -0.35);
      const op = buildPerson(group, -1.2, 0, 0.35, 0x0284c7);
      const kanbanCard = addBox(group, 0.32, 0.22, 0.06, -0.3, 0.9, 0.1, 0xfef3c7, 0xf59e0b);

      animUpdate = (t, sIdx) => {
        const opTargets = [-1.4, -0.3, 0.4, 0.9];
        op.position.x = THREE.MathUtils.lerp(op.position.x, opTargets[sIdx], 0.05);
        kanbanCard.visible = sIdx >= 2;
        kanbanCard.position.x = -0.3 + ((t * 0.8) % 1) * 1.9;
        kanbanCard.position.y = 0.85 + Math.sin(((t * 0.8) % 1) * Math.PI) * 0.45;
        (led.material as THREE.MeshBasicMaterial).color.setHex(sIdx === 1 ? 0xef4444 : 0x10b981);
        drawScreen("LINEAR LOJA", sIdx === 1 ? "PRÉ-RUTURA" : sIdx >= 2 ? "KANBAN ON" : "36 SKUS OK", station.steps[sIdx].regraLabel, sIdx === 1 ? "#ef4444" : "#0ea5e9");
      };
    } else if (station.id === "cafetaria") {
      // Espresso Bar Counter + Detailed Dual-Group Espresso Machine + Pastry Dome + Barista
      addBox(group, 2.4, 0.78, 0.95, 0, 0.39, 0, 0xf8fafc, 0x0284c7);
      // Espresso Machine
      addBox(group, 0.75, 0.48, 0.45, -0.3, 1.02, 0, 0x0f172a, 0x0ea5e9);
      addCylinder(group, 0.06, 0.06, 0.24, -0.45, 0.9, 0.28, 0x94a3b8, 0x0f172a, Math.PI / 2);
      addCylinder(group, 0.06, 0.06, 0.24, -0.15, 0.9, 0.28, 0x94a3b8, 0x0f172a, Math.PI / 2);
      // Pastry Display
      addBox(group, 0.65, 0.38, 0.45, 0.65, 0.97, 0, 0xe0f2fe, 0x0284c7);
      const barista = buildPerson(group, -0.3, 0, -0.82, 0x10b981);
      addDisplayUnit(1.65, 0, -0.2, -0.35);
      const steamOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.12, 12, 12),
        new THREE.MeshBasicMaterial({ color: 0x0ea5e9, transparent: true, opacity: 0.65 })
      );
      steamOrb.position.set(-0.3, 1.4, 0.15);
      group.add(steamOrb);

      animUpdate = (t, sIdx) => {
        barista.position.x = Math.sin(t * 1.4) * 0.5;
        steamOrb.visible = sIdx === 1;
        steamOrb.position.y = 1.32 + ((t * 0.9) % 1) * 0.45;
        drawScreen("CAFETARIA", sIdx === 1 ? "15s CAFÉ" : station.steps[sIdx].estadoLabel, station.steps[sIdx].regraLabel, "#10b981");
      };
    } else if (station.id === "pizzaria") {
      // Prep Bench + Detailed Arched Pizza Oven + Glowing Heat Chamber + Pizza Peel + Pizzaiolo
      addBox(group, 1.2, 0.74, 0.85, -1.1, 0.37, 0.1, 0xf8fafc, 0x0284c7);
      // Pizza Disc on bench
      addCylinder(group, 0.26, 0.26, 0.04, -1.1, 0.77, 0.1, 0xfef3c7, 0xf59e0b);
      // Oven Body + Chimney + Glowing Mouth
      addBox(group, 1.25, 1.15, 1.1, 0.45, 0.58, -0.2, 0x0f172a, 0x0284c7);
      addCylinder(group, 0.14, 0.16, 0.65, 0.45, 1.45, -0.2, 0x334155, 0x0284c7);
      const heatChamber = addBox(group, 0.68, 0.36, 0.12, 0.45, 0.62, 0.34, 0xef4444, 0xf59e0b);
      const peelPizza = addCylinder(group, 0.22, 0.22, 0.04, -0.35, 0.62, 0.48, 0xfde68a, 0xf59e0b);
      const pizzaiolo = buildPerson(group, -1.0, 0, 0.82, 0xf59e0b);
      addDisplayUnit(1.75, 0, 0.2, -0.4);

      animUpdate = (t, sIdx) => {
        pizzaiolo.position.x = THREE.MathUtils.lerp(pizzaiolo.position.x, sIdx === 1 ? 0.1 : -1.0, 0.05);
        peelPizza.position.z = sIdx === 1 ? 0.25 + Math.sin(t * 2) * 0.15 : 0.65;
        peelPizza.position.x = sIdx >= 2 ? 0.45 : -0.35;
        (heatChamber.material as THREE.MeshLambertMaterial).color.setHex(sIdx === 1 ? 0xef4444 : 0xf59e0b);
        drawScreen("FORNO 20S", sIdx === 1 ? "A COZER" : station.steps[sIdx].estadoLabel, station.steps[sIdx].regraLabel, sIdx === 1 ? "#ef4444" : "#f59e0b");
      };
    } else if (station.id === "armazem") {
      // High-Bay Pallet Racking (3 levels) + Pallet Jack + Loading Dock Cais
      for (let xOff of [-1.45, -0.55, 0.35]) {
        addBox(group, 0.08, 1.75, 0.72, xOff, 0.88, -0.6, 0x0f172a, 0x0284c7);
      }
      for (let r = 0; r < 3; r++) {
        addBox(group, 1.88, 0.07, 0.72, -0.55, 0.45 + r * 0.55, -0.6, 0xe2e8f0, 0x0284c7);
        addBox(group, 0.48, 0.34, 0.48, -1.0, 0.65 + r * 0.55, -0.6, 0xe0f2fe, 0x0284c7);
        addBox(group, 0.48, 0.34, 0.48, -0.1, 0.65 + r * 0.55, -0.6, 0xfef3c7, 0xf59e0b);
      }
      // Dock Cais on right
      addBox(group, 1.15, 0.45, 1.4, 1.55, 0.22, 0, 0xf1f5f9, 0x0f172a);
      // Pallet Jack + Operator
      const jack = new THREE.Group();
      addBox(jack, 0.55, 0.1, 0.4, 0, 0.1, 0, 0x0ea5e9, 0x0f172a);
      addBox(jack, 0.4, 0.32, 0.36, 0.05, 0.31, 0, 0xfef3c7, 0xf59e0b);
      buildPerson(jack, -0.42, 0, 0, 0x0284c7);
      jack.position.set(-0.5, 0, 0.55);
      group.add(jack);

      animUpdate = (t, sIdx) => {
        const targets = [-1.1, -0.35, 0.45, 1.15];
        jack.position.x = THREE.MathUtils.lerp(jack.position.x, targets[sIdx], 0.05);
        drawScreen("ARMAZÉM", station.steps[sIdx].estadoLabel, station.steps[sIdx].regraLabel, "#0284c7");
      };
    } else if (station.id === "entreposto") {
      // Pure Sensor Gate Dock Platform + Gate Pillar + Articulated Delivery Truck/Carrinha with 6 wheels
      addBox(group, 1.65, 0.56, 1.9, -1.35, 0.28, 0, 0xf8fafc, 0x0284c7);
      addDisplayUnit(-0.65, 0.56, 0.72, 0.35);

      const truck = new THREE.Group();
      // Trailer + Cab
      addBox(truck, 1.85, 1.05, 0.96, 0.1, 0.8, 0, 0xffffff, 0x0f172a);
      addBox(truck, 0.65, 0.78, 0.92, 1.36, 0.66, 0, 0xe0f2fe, 0x0284c7);
      // Pallets inside trailer
      addBox(truck, 0.44, 0.42, 0.6, -0.4, 0.55, 0, 0xfef3c7, 0xf59e0b);
      addBox(truck, 0.44, 0.42, 0.6, 0.15, 0.55, 0, 0xfef3c7, 0xf59e0b);
      // 6 Wheels
      [-0.5, 0.2, 1.35].forEach((wx) => {
        addCylinder(truck, 0.2, 0.2, 0.14, wx, 0.2, 0.5, 0x0f172a, 0x0284c7, 0, Math.PI / 2);
        addCylinder(truck, 0.2, 0.2, 0.14, wx, 0.2, -0.5, 0x0f172a, 0x0284c7, 0, Math.PI / 2);
      });
      truck.position.set(0.75, 0, 0);
      group.add(truck);

      animUpdate = (t, sIdx) => {
        const tx = sIdx === 0 ? 0.85 : sIdx === 1 ? 0.55 : sIdx === 2 ? 0.55 + ((t * 0.45) % 1.3) : 1.55;
        truck.position.x = THREE.MathUtils.lerp(truck.position.x, tx, 0.06);
        drawScreen("CAIS ENTREPOSTO", station.steps[sIdx].estadoLabel, station.steps[sIdx].regraLabel, sIdx === 1 ? "#f59e0b" : "#10b981");
      };
    } else if (station.id === "administrativo") {
      // Desk + Monitor + Stamp Block + PO Document Packets
      addBox(group, 1.8, 0.72, 0.95, 0, 0.36, 0, 0xf8fafc, 0x0284c7);
      addDisplayUnit(0, 0.72, -0.25, 0);
      buildPerson(group, 0, 0, -0.82, 0x0f172a);
      const stamp = addCylinder(group, 0.12, 0.16, 0.24, -0.45, 0.86, 0.2, 0xef4444, 0x0f172a);
      const poSheet = addBox(group, 0.34, 0.04, 0.44, -1.1, 0.78, 0.2, 0xfef3c7, 0xf59e0b);

      animUpdate = (t, sIdx) => {
        stamp.position.y = sIdx === 1 ? 0.86 + Math.abs(Math.sin(t * 4)) * 0.22 : 0.88;
        if (sIdx === 3) {
          const u = (t * 0.75) % 1;
          poSheet.position.x = -1.3 + u * 2.6;
          poSheet.position.y = 0.85 + Math.sin(u * Math.PI) * 0.95;
        } else {
          poSheet.position.x = THREE.MathUtils.lerp(poSheet.position.x, sIdx === 0 ? -0.65 : sIdx === 1 ? -0.45 : 0.65, 0.06);
          poSheet.position.y = 0.78;
        }
        drawScreen("ADMIN PO", sIdx === 1 ? "VISTO 10S" : sIdx === 3 ? "0S DIRETO" : "PO EMITIDA", station.steps[sIdx].regraLabel, sIdx === 1 ? "#ef4444" : "#10b981");
      };
    } else if (station.id === "fabrica") {
      // Industrial Conveyor Belt + Gantry Arch + Moving Cartons
      addBox(group, 2.8, 0.22, 0.78, 0, 0.56, 0, 0x0f172a, 0x0284c7);
      [-1.1, 0, 1.1].forEach((lx) => {
        addBox(group, 0.12, 0.56, 0.68, lx, 0.28, 0, 0xf1f5f9, 0x0f172a);
      });
      // Gantry Arch
      addBox(group, 0.24, 0.95, 0.92, -0.2, 1.05, 0, 0xe0f2fe, 0x0284c7);
      addDisplayUnit(1.55, 0, -0.45, -0.35);

      const crates = [0, 1, 2].map((idx) =>
        addBox(group, 0.36, 0.3, 0.36, -1.1 + idx * 0.9, 0.82, 0, 0xdcfce7, 0x10b981)
      );

      animUpdate = (t, sIdx) => {
        crates.forEach((c, idx) => {
          c.position.x = -1.25 + ((t * 0.65 + idx * 0.9) % 2.5);
        });
        drawScreen("FÁBRICA BASES", station.steps[sIdx].estadoLabel, station.steps[sIdx].regraLabel, "#10b981");
      };
    } else {
      // Observadores: Gemba Floor + Auditor with Tablet + Scanning Radar Ring + Muda Alert Cube
      addBox(group, 1.1, 0.8, 0.7, -1.0, 0.4, -0.4, 0xf8fafc, 0x0284c7);
      const mudaCube = addBox(group, 0.42, 0.42, 0.42, -1.0, 1.05, -0.4, 0xfee2e2, 0xef4444);
      const auditor = buildPerson(group, 0.35, 0, 0.35, 0x6366f1);
      addDisplayUnit(1.45, 0, -0.2, -0.35);

      const radar = new THREE.Mesh(
        new THREE.RingGeometry(0.45, 0.52, 32),
        new THREE.MeshBasicMaterial({ color: 0x6366f1, side: THREE.DoubleSide })
      );
      radar.rotation.x = -Math.PI / 2;
      radar.position.set(-1.0, 0.04, -0.4);
      group.add(radar);

      animUpdate = (t, sIdx) => {
        auditor.position.x = 0.25 + Math.sin(t * 1.1) * 0.35;
        mudaCube.rotation.y = t * 1.2;
        const s = 0.9 + ((t * 0.9) % 1) * 0.8;
        radar.scale.set(s, s, 1);
        drawScreen("GEMBA 8 MUDAS", station.steps[sIdx].estadoLabel, station.steps[sIdx].regraLabel, "#6366f1");
      };
    }

    let dragX = 0;
    let dragging = false;
    let lastX = 0;
    const onDown = (e: PointerEvent) => {
      dragging = true;
      lastX = e.clientX;
    };
    const onMove = (e: PointerEvent) => {
      if (!dragging) return;
      dragX += (e.clientX - lastX) * 0.008;
      lastX = e.clientX;
    };
    const onUp = () => {
      dragging = false;
    };
    host.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);

    const targetCam = new THREE.Vector3(4.5, 3.2, 5.4);
    const currentLook = new THREE.Vector3(0, 0.5, 0);
    const targetLook = new THREE.Vector3(0, 0.5, 0);

    let raf = 0;
    const clock = new THREE.Clock();
    const animate = () => {
      raf = requestAnimationFrame(animate);
      const t = clock.getElapsedTime();
      const w = host.clientWidth || 400;
      const h = host.clientHeight || 300;
      if (renderer.domElement.width !== w || renderer.domElement.height !== h) {
        renderer.setSize(w, h, false);
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
      }

      const st = stationRef.current;
      const sIdx = stepRef.current;
      const step = st.steps[sIdx] || st.steps[0];
      targetCam.set(step.camPos[0], step.camPos[1], step.camPos[2]);
      targetLook.set(step.lookAt[0], step.lookAt[1], step.lookAt[2]);

      camera.position.lerp(targetCam, 0.06);
      currentLook.lerp(targetLook, 0.06);
      camera.lookAt(currentLook);

      animUpdate(t, sIdx);
      group.rotation.y = dragX + Math.sin(t * 0.25) * 0.06;

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      screenTex.dispose();
      renderer.dispose();
    };
  }, [station.id]);

  return (
    <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm">
      <div className="bg-slate-50 border-b border-slate-200 px-4 py-2 flex items-center justify-between text-[11px] font-mono text-slate-600">
        <span className="flex items-center gap-1.5 font-bold text-slate-800">
          <Box className="w-3.5 h-3.5 text-sky-600" />
          <span>PALCO 3D INTERATIVO (ARRASTAR PARA RODAR)</span>
        </span>
        <span className="text-sky-600 font-semibold">{station.name}</span>
      </div>
      <div ref={hostRef} className="h-[260px] sm:h-[300px] w-full cursor-grab active:cursor-grabbing" />
      <div className="px-4 py-2.5 border-t border-slate-200 bg-slate-50 text-[11px] font-mono text-slate-500 flex items-center justify-between">
        <span>Câmara sincronizada com o passo {stepIdx + 1}</span>
        <span className="text-emerald-600 font-bold">Three.js CAD + Ecrã ao Vivo</span>
      </div>
    </div>
  );
}

/* ============================================================================
   END-TO-END FLOW DIAGRAM (Between all 9 stations — Workshop Kickoff View)
   ============================================================================ */
function EndToEndFlowDiagram({
  onSelectStation,
}: {
  onSelectStation: (id: OnboardingStationId) => void;
}) {
  const [simRound, setSimRound] = useState<1 | 2>(1);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const roundRef = useRef<1 | 2>(1);
  roundRef.current = simRound;

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let raf = 0;
    const start = performance.now();

    const nodes: {
      id: OnboardingStationId;
      num: string;
      label: string;
      sub: string;
      x: number;
      y: number;
      accent: string;
    }[] = [
      { id: "entreposto", num: "6", label: "Entreposto", sub: "Paletes 4 un.", x: 0.12, y: 0.24, accent: "#0f172a" },
      { id: "armazem", num: "5", label: "Armazém", sub: "Estantes & Cais", x: 0.36, y: 0.24, accent: "#0284c7" },
      { id: "loja", num: "2", label: "Loja", sub: "36 SKUs", x: 0.62, y: 0.24, accent: "#0ea5e9" },
      { id: "clientes", num: "1", label: "Clientes 1 & 2", sub: "20 Listas / VoC", x: 0.88, y: 0.44, accent: "#0284c7" },
      { id: "cafetaria", num: "3", label: "Cafetaria", sub: "Café 15s & Balcão", x: 0.62, y: 0.64, accent: "#10b981" },
      { id: "pizzaria", num: "4", label: "Pizzaria", sub: "Forno 20s", x: 0.36, y: 0.64, accent: "#f59e0b" },
      { id: "fabrica", num: "8", label: "Fábrica", sub: "Bases & Ingr.", x: 0.12, y: 0.64, accent: "#10b981" },
      { id: "administrativo", num: "7", label: "Administrativo", sub: "POs (10s R1)", x: 0.24, y: 0.88, accent: "#ef4444" },
      { id: "observadores", num: "9", label: "Observadores 1–5", sub: "8 Desperdícios", x: 0.62, y: 0.88, accent: "#6366f1" },
    ];

    const render = (now: number) => {
      raf = requestAnimationFrame(render);
      const t = (now - start) / 1000;
      const r = roundRef.current;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const rect = canvas.getBoundingClientRect();
      const W = Math.max(520, Math.floor(rect.width));
      const H = Math.max(360, Math.floor(rect.height));
      if (canvas.width !== W * dpr || canvas.height !== H * dpr) {
        canvas.width = W * dpr;
        canvas.height = H * dpr;
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Blueprint graph-paper grid
      ctx.fillStyle = "#ffffff";
      ctx.fillRect(0, 0, W, H);
      ctx.strokeStyle = "#eef2f7";
      ctx.lineWidth = 1;
      for (let gx = 0; gx < W; gx += 24) {
        ctx.beginPath();
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, H);
        ctx.stroke();
      }
      for (let gy = 0; gy < H; gy += 24) {
        ctx.beginPath();
        ctx.moveTo(0, gy);
        ctx.lineTo(W, gy);
        ctx.stroke();
      }

      const byId = Object.fromEntries(nodes.map((n) => [n.id, n]));

      const drawLink = (
        fromId: OnboardingStationId,
        toId: OnboardingStationId,
        color: string,
        label: string,
        curve = 0,
        dashed = false
      ) => {
        const a = byId[fromId];
        const b = byId[toId];
        const x1 = a.x * W;
        const y1 = a.y * H;
        const x2 = b.x * W;
        const y2 = b.y * H;
        const mx = (x1 + x2) / 2;
        const my = (y1 + y2) / 2 + curve;

        ctx.save();
        ctx.strokeStyle = color;
        ctx.lineWidth = 2.2;
        if (dashed) {
          ctx.setLineDash([6, 5]);
          ctx.lineDashOffset = -t * 26;
        }
        ctx.beginPath();
        ctx.moveTo(x1, y1);
        ctx.quadraticCurveTo(mx, my, x2, y2);
        ctx.stroke();
        ctx.setLineDash([]);

        // Moving animated packet dot along quadratic curve
        const u = (t * 0.45) % 1;
        const px = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * mx + u * u * x2;
        const py = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * my + u * u * y2;
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(px, py, 4.5, 0, Math.PI * 2);
        ctx.fill();

        // Label badge
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = color;
        ctx.lineWidth = 1;
        ctx.font = "bold 9px monospace";
        const tw = ctx.measureText(label).width + 10;
        ctx.fillRect(mx - tw / 2, my - 9, tw, 16);
        ctx.strokeRect(mx - tw / 2, my - 9, tw, 16);
        ctx.fillStyle = color;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(label, mx, my - 0.5);
        ctx.restore();
      };

      // Material & Info flows
      drawLink("entreposto", "armazem", r === 1 ? "#ef4444" : "#0284c7", r === 1 ? "2 Paletes (Espera)" : "Fluxo Contínuo", -16, true);
      drawLink("armazem", "loja", "#0ea5e9", r === 1 ? "Reposição Reativa" : "Kanban Pull", -16, true);
      drawLink("loja", "clientes", "#0284c7", "36 SKUs", -12, false);
      drawLink("fabrica", "pizzaria", "#10b981", "Bases & Ingr.", -16, false);
      drawLink("pizzaria", "cafetaria", "#f59e0b", "Pizzas (20s)", -16, false);
      drawLink("cafetaria", "clientes", "#10b981", "Café & Pizza", 14, false);

      if (r === 1) {
        drawLink("pizzaria", "administrativo", "#ef4444", "Req. Bases", 10, true);
        drawLink("administrativo", "fabrica", "#ef4444", "PO (Visto 10s)", 10, true);
      } else {
        drawLink("pizzaria", "fabrica", "#10b981", "Pull Direto (0s)", 34, true);
      }

      drawLink("observadores", "cafetaria", "#6366f1", "Auditoria Gemba", 0, true);

      // Draw Station Nodes
      nodes.forEach((n) => {
        const nx = n.x * W;
        const ny = n.y * H;
        const bw = 136;
        const bh = 48;
        ctx.save();
        ctx.fillStyle = "#ffffff";
        ctx.strokeStyle = n.accent;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.roundRect(nx - bw / 2, ny - bh / 2, bw, bh, 10);
        ctx.fill();
        ctx.stroke();

        // Number pill
        ctx.fillStyle = n.accent;
        ctx.beginPath();
        ctx.roundRect(nx - bw / 2 + 6, ny - bh / 2 + 6, 20, 18, 5);
        ctx.fill();
        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 10px monospace";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(n.num, nx - bw / 2 + 16, ny - bh / 2 + 15.5);

        // Title & Sub
        ctx.fillStyle = "#0f172a";
        ctx.font = "bold 11px sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(n.label, nx - bw / 2 + 32, ny - 6);
        ctx.fillStyle = "#64748b";
        ctx.font = "10px monospace";
        ctx.fillText(n.sub, nx - bw / 2 + 32, ny + 10);
        ctx.restore();
      });
    };

    raf = requestAnimationFrame(render);
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div className="space-y-4">
      <div className="bg-white rounded-2xl border border-slate-200 overflow-hidden shadow-sm">
        <div className="bg-slate-900 text-white px-4 py-2.5 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
          <span className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
            <span>MAPA DE FLUXO END-TO-END · CADEIA COMPLETA (9 POSTOS)</span>
          </span>
          <div className="inline-flex rounded-lg bg-white/10 p-0.5 text-[11px]">
            <button
              type="button"
              onClick={() => setSimRound(1)}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                simRound === 1 ? "bg-red-500 text-white font-bold" : "text-slate-300 hover:text-white"
              }`}
            >
              Ronda 1 (Push / Silos)
            </button>
            <button
              type="button"
              onClick={() => setSimRound(2)}
              className={`px-2.5 py-1 rounded-md transition-colors ${
                simRound === 2 ? "bg-emerald-500 text-white font-bold" : "text-slate-300 hover:text-white"
              }`}
            >
              Ronda 2 (Pull / Kanban)
            </button>
          </div>
        </div>

        <div className="relative h-[380px] sm:h-[430px] w-full">
          <canvas ref={canvasRef} className="w-full h-full block" />
        </div>

        <div className="px-4 py-3 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="text-slate-600">
            {simRound === 1 ? (
              <span>
                <strong className="text-red-600">Ronda 1 (Push):</strong> Reposição reativa na Loja, lote mínimo de 2 paletes no Entreposto e visto burocrático de 10s no Administrativo.
              </span>
            ) : (
              <span>
                <strong className="text-emerald-700">Ronda 2 (Pull):</strong> Cartões Kanban antecipam ruturas, Entreposto expede peça-a-peça e Pizzaria pede bases direto à Fábrica.
              </span>
            )}
          </div>
          <span className="text-[11px] font-mono text-slate-400">Clique num posto abaixo para ver o detalhe 3D</span>
        </div>
      </div>

      {/* Quick jump cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-2.5">
        {ONBOARDING_STATIONS.map((st, idx) => (
          <button
            key={st.id}
            type="button"
            onClick={() => onSelectStation(st.id)}
            className="p-3 rounded-xl border border-slate-200 bg-white hover:border-sky-400 hover:bg-sky-50/40 text-left transition-all group"
          >
            <div className="flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span>POSTO {idx + 1}</span>
              <ArrowRight className="w-3 h-3 text-sky-600 opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
            <div className="text-xs font-bold text-slate-900 mt-0.5">{st.name}</div>
            <div className="text-[11px] text-slate-500 mt-0.5 truncate">{st.subtitle}</div>
          </button>
        ))}
      </div>
    </div>
  );
}

/* ============================================================================
   MAIN ONBOARDING COCKPIT
   ============================================================================ */
export function OnboardingCockpit({
  initialStation,
  onEnterStation,
}: {
  initialStation?: OnboardingStationId;
  onEnterStation?: (stationId: OnboardingStationId) => void;
}) {
  const [selectedTab, setSelectedTab] = useState<"flow" | OnboardingStationId>(initialStation || "flow");
  const [stepIdx, setStepIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [viewMode, setViewMode] = useState<"dual" | "blueprint" | "3d">("dual");

  const selectedId: OnboardingStationId = selectedTab === "flow" ? "clientes" : selectedTab;
  const station = ONBOARDING_STATIONS.find((s) => s.id === selectedId) || ONBOARDING_STATIONS[0];
  const currentStep = station.steps[stepIdx] || station.steps[0];

  useEffect(() => {
    if (!autoPlay) return;
    const id = setInterval(() => {
      setStepIdx((prev) => (prev + 1) % station.steps.length);
    }, 4000);
    return () => clearInterval(id);
  }, [autoPlay, station.steps.length, selectedId]);

  const handleSelectStation = (id: OnboardingStationId) => {
    setSelectedTab(id);
    setStepIdx(0);
  };

  return (
    <div data-component="Cockpit Onboarding 3D" className="space-y-4">
      {/* Top Header Banner */}
      <div className="bg-white rounded-2xl border border-slate-200/80 p-4 sm:p-5 shadow-sm flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-2 text-[11px] font-mono font-bold text-sky-600 uppercase tracking-wider">
            <Compass className="w-3.5 h-3.5" />
            <span>Onboarding Interativo de Participantes · Passo a Passo</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-heading font-bold text-slate-900 tracking-tight">
            Como funciona cada posto no Supermarket Play
          </h2>
          <p className="text-xs sm:text-sm text-slate-500">
            Selecione um posto abaixo para visualizar a dinâmica operacional animada e as regras Lean de cada momento.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-xl border border-slate-200 bg-slate-100 p-1 text-xs font-mono">
            <button
              type="button"
              onClick={() => setViewMode("dual")}
              className={`px-2.5 py-1.5 rounded-lg flex items-center gap-1.5 transition-colors ${
                viewMode === "dual" ? "bg-white text-slate-900 font-bold shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Vista Dupla</span>
            </button>
            <button
              type="button"
              onClick={() => setViewMode("blueprint")}
              className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                viewMode === "blueprint" ? "bg-white text-slate-900 font-bold shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              Blueprint
            </button>
            <button
              type="button"
              onClick={() => setViewMode("3d")}
              className={`px-2.5 py-1.5 rounded-lg transition-colors ${
                viewMode === "3d" ? "bg-white text-slate-900 font-bold shadow-sm" : "text-slate-500 hover:text-slate-800"
              }`}
            >
              3D
            </button>
          </div>

          <button
            type="button"
            onClick={() => setAutoPlay((p) => !p)}
            className={`px-3 py-2 rounded-xl text-xs font-mono font-bold flex items-center gap-1.5 border transition-colors ${
              autoPlay
                ? "bg-emerald-50 border-emerald-300 text-emerald-700"
                : "bg-slate-100 border-slate-200 text-slate-700 hover:bg-slate-200"
            }`}
          >
            {autoPlay ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
            <span>{autoPlay ? "Auto-Play Ativo" : "Auto-Play Pausado"}</span>
          </button>
        </div>
      </div>

      {/* Station Pills Selector */}
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => setSelectedTab("flow")}
          className={`px-3 py-2 rounded-xl border text-left transition-all text-xs font-mono flex items-center gap-2 ${
            selectedTab === "flow"
              ? "bg-sky-600 text-white border-sky-600 shadow-sm"
              : "bg-sky-50 text-sky-800 border-sky-200 hover:bg-sky-100"
          }`}
        >
          <span
            className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold ${
              selectedTab === "flow" ? "bg-white text-sky-700" : "bg-sky-200 text-sky-900"
            }`}
          >
            0
          </span>
          <span className="font-semibold">Fluxo Geral do Jogo</span>
        </button>

        {ONBOARDING_STATIONS.map((st, idx) => {
          const active = selectedTab === st.id;
          return (
            <button
              key={st.id}
              type="button"
              onClick={() => handleSelectStation(st.id)}
              className={`px-3 py-2 rounded-xl border text-left transition-all text-xs font-mono flex items-center gap-2 ${
                active
                  ? "bg-slate-900 text-white border-slate-900 shadow-sm"
                  : "bg-white text-slate-700 border-slate-200 hover:border-sky-400 hover:bg-sky-50/40"
              }`}
            >
              <span
                className={`w-5 h-5 rounded-md flex items-center justify-center text-[10px] font-bold ${
                  active ? "bg-sky-500 text-white" : "bg-slate-100 text-slate-600"
                }`}
              >
                {idx + 1}
              </span>
              <span className="font-semibold">{st.name}</span>
            </button>
          );
        })}
      </div>

      {selectedTab === "flow" ? (
        <EndToEndFlowDiagram onSelectStation={handleSelectStation} />
      ) : (
      /* Main Split Stage + Interactive Steps (Sensor Gate Layout) */
      <div className="grid lg:grid-cols-12 gap-5 items-start">
        {/* Left/Center: Animated Blueprint + 3D Stage */}
        <div className="lg:col-span-8 space-y-4">
          <div className={`grid gap-4 ${viewMode === "dual" ? "md:grid-cols-2" : "grid-cols-1"}`}>
            {(viewMode === "dual" || viewMode === "blueprint") && (
              <BlueprintLiveCanvas station={station} stepIdx={stepIdx} />
            )}
            {(viewMode === "dual" || viewMode === "3d") && (
              <ThreeStationStage station={station} stepIdx={stepIdx} />
            )}
          </div>

          {/* Active Step Detail Card */}
          <div className="bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1.5">
              <div className="flex items-center gap-2">
                <span className="px-2 py-0.5 rounded-full bg-sky-100 text-sky-800 text-[11px] font-mono font-bold">
                  {station.badge} · Passo {currentStep.num}/{station.steps.length}
                </span>
                <span className="text-xs font-mono text-slate-400">{station.subtitle}</span>
              </div>
              <h3 className="text-lg font-heading font-bold text-slate-900">{currentStep.title}</h3>
              <p className="text-sm text-slate-600">{currentStep.desc}</p>
              <div className="pt-1 flex items-start gap-2 text-xs text-emerald-700 bg-emerald-50 border border-emerald-200/80 rounded-lg px-3 py-2">
                <Sparkles className="w-4 h-4 shrink-0 mt-0.5 text-emerald-600" />
                <span>
                  <strong>Ronda 1 vs. Ronda 2:</strong> {currentStep.rondaDiff}
                </span>
              </div>
            </div>

            <div className="flex sm:flex-col gap-2 shrink-0">
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setStepIdx((p) => (p - 1 + station.steps.length) % station.steps.length);
                  }}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700"
                  title="Passo anterior"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setStepIdx((p) => (p + 1) % station.steps.length);
                  }}
                  className="p-2 rounded-xl border border-slate-200 hover:bg-slate-100 text-slate-700"
                  title="Próximo passo"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
              {onEnterStation && (
                <button
                  type="button"
                  onClick={() => onEnterStation(selectedId)}
                  className="px-3.5 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-xs font-mono font-bold inline-flex items-center justify-center gap-1.5 transition-colors"
                >
                  <span>Abrir Cockpit</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Right: Numbered Interactive Steps List (Sensor Gate 1..4 style) */}
        <div className="lg:col-span-4 bg-white rounded-2xl border border-slate-200 p-4 sm:p-5 shadow-sm space-y-3">
          <div className="pb-2 border-b border-slate-200">
            <div className="text-[11px] font-mono font-bold text-slate-400 uppercase">Missão do Posto</div>
            <div className="text-sm font-medium text-slate-800 mt-1">{station.mission}</div>
          </div>

          <div className="divide-y divide-slate-100">
            {station.steps.map((step, idx) => {
              const isActive = idx === stepIdx;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => {
                    setAutoPlay(false);
                    setStepIdx(idx);
                  }}
                  className={`w-full text-left py-3 px-2.5 rounded-xl transition-all flex items-start gap-3 ${
                    isActive ? "bg-sky-50/90" : "hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`w-6 h-6 rounded-full shrink-0 flex items-center justify-center text-xs font-mono font-bold mt-0.5 ${
                      isActive ? "bg-sky-600 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {step.num}
                  </span>
                  <div className="min-w-0">
                    <div className={`text-sm font-bold ${isActive ? "text-sky-900" : "text-slate-800"}`}>
                      {step.title}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 line-clamp-2">{step.desc}</div>
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pt-2 border-t border-slate-100 flex items-center justify-between text-[11px] font-mono text-slate-500">
            <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Clique nos passos 1–4 para interagir</span>
            </span>
            <span className="inline-flex items-center gap-1 text-amber-600">
              <AlertTriangle className="w-3.5 h-3.5" />
              <span>Foco Lean</span>
            </span>
          </div>
        </div>
      </div>
      )}
    </div>
  );
}
