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
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(4.2, 3.0, 5.2);

    const ambient = new THREE.AmbientLight(0xffffff, 0.9);
    const dirLight = new THREE.DirectionalLight(0xe0f2fe, 0.7);
    dirLight.position.set(4, 7, 5);
    scene.add(ambient, dirLight);

    // Subtle CAD floor grid
    const grid = new THREE.GridHelper(10, 20, 0x0284c7, 0xe2e8f0);
    grid.position.y = -0.02;
    scene.add(grid);

    const group = new THREE.Group();
    scene.add(group);

    const addWireBox = (w: number, h: number, d: number, x: number, y: number, z: number, fillHex: number, edgeHex: number) => {
      const geo = new THREE.BoxGeometry(w, h, d);
      const mesh = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: fillHex }));
      mesh.position.set(x, y, z);
      const edges = new THREE.LineSegments(
        new THREE.EdgesGeometry(geo),
        new THREE.LineBasicMaterial({ color: edgeHex })
      );
      mesh.add(edges);
      group.add(mesh);
      return mesh;
    };

    // Build modular 3D station geometry
    const actor = addWireBox(0.36, 0.85, 0.36, -1.2, 0.42, 0.2, 0x0ea5e9, 0x0f172a);
    const unitA = addWireBox(1.1, 1.35, 0.7, -0.3, 0.67, -0.4, 0xf8fafc, 0x0284c7);
    const unitB = addWireBox(1.0, 0.9, 0.85, 1.25, 0.45, 0.1, 0xf1f5f9, 0x0f172a);
    const signalOrb = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 16, 16),
      new THREE.MeshBasicMaterial({ color: 0x10b981 })
    );
    signalOrb.position.set(0.35, 1.55, 0);
    group.add(signalOrb);

    // Flow packet moving between units
    const packet = addWireBox(0.28, 0.28, 0.28, 0, 0.5, 0.55, 0xfef3c7, 0xf59e0b);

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

    const targetCam = new THREE.Vector3(4.2, 3.0, 5.2);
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
      const step = st.steps[stepRef.current] || st.steps[0];
      targetCam.set(step.camPos[0], step.camPos[1], step.camPos[2]);
      targetLook.set(step.lookAt[0], step.lookAt[1], step.lookAt[2]);

      camera.position.lerp(targetCam, 0.06);
      currentLook.lerp(targetLook, 0.06);
      camera.lookAt(currentLook);

      // Animate actor & packet based on active step
      const stepFraction = stepRef.current / Math.max(1, st.steps.length - 1);
      actor.position.x = THREE.MathUtils.lerp(actor.position.x, -1.2 + stepFraction * 2.2, 0.05);
      actor.position.y = 0.42 + Math.abs(Math.sin(t * 3.5)) * 0.06;
      packet.position.x = -0.8 + ((t * 0.7) % 1) * 2.1;
      packet.rotation.y = t * 1.4;
      signalOrb.position.y = 1.5 + Math.sin(t * 2.5) * 0.08;
      unitA.rotation.y = Math.sin(t * 0.4) * 0.03;
      unitB.rotation.y = -Math.sin(t * 0.4) * 0.03;
      group.rotation.y = dragX + Math.sin(t * 0.25) * 0.08;

      renderer.render(scene, camera);
    };
    raf = requestAnimationFrame(animate);

    return () => {
      cancelAnimationFrame(raf);
      host.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerup", onUp);
      renderer.dispose();
    };
  }, []);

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
        <span className="text-emerald-600 font-bold">Three.js Wireframe + Sólido</span>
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
  const [selectedId, setSelectedId] = useState<OnboardingStationId>(initialStation || "clientes");
  const [stepIdx, setStepIdx] = useState(0);
  const [autoPlay, setAutoPlay] = useState(true);
  const [viewMode, setViewMode] = useState<"dual" | "blueprint" | "3d">("dual");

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
    setSelectedId(id);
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
        {ONBOARDING_STATIONS.map((st, idx) => {
          const active = st.id === selectedId;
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

      {/* Main Split Stage + Interactive Steps (Sensor Gate Layout) */}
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
    </div>
  );
}
