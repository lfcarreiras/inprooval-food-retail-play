export type PostoId =
  | 'gestao_licencas'
  | 'ranking_global'
  | 'avaliacao'
  | 'onboarding'
  | 'facilitador'
  | 'cliente_1'
  | 'cliente_2'
  | 'loja'
  | 'cafetaria'
  | 'pizzaria'
  | 'armazem'
  | 'entreposto'
  | 'administrativo'
  | 'fabrica'
  | 'observador_1'
  | 'observador_2'
  | 'observador_3'
  | 'observador_4'
  | 'observador_5';

export type ObserverKey = 'obs1' | 'obs2' | 'obs3' | 'obs4' | 'obs5';
export type UserRole = 'admin' | 'trainer' | 'participant';
export type ScenarioType = 'tipico' | 'worst' | 'best';
export type VocColor = 'verde' | 'amarelo' | 'vermelho';
export type ProductFamily = 'mercearia_seca' | 'frio_fruta' | 'eletro_vestuario';

export interface ProdutoSKU {
  id: string;
  codigo: string;
  nome: string;
  familia: ProductFamily;
  cor: string;
  preco: number;
}

export interface ListaItem {
  tipo: 'loja' | 'cafetaria';
  id: string;
  qtd: number;
  nome?: string;
}

export interface ListaCliente {
  id: number;
  itens: ListaItem[];
}

export interface TelemetryPoint {
  minuto: number;
  vendasReais: number;
  vendasPerdidas: number;
  nivelServico: number;
  ruturasLoja: number;
  listasConcluidas: number;
  burocraciaAdmin: number;
  filaPizzaria: number;
  reclamacoesCaf: number;
}

export interface AgentStatus {
  id: string;
  name: string;
  label: string;
  state: 'idle' | 'busy';
  task: string;
  timer: number;
  total: number;
}

export interface PedidoReposicao {
  id: string;
  prodId: string;
  prodNome: string;
  qtd: number;
  timestamp: string;
}

export interface EntregaPizzaria {
  id: string;
  qtd: number;
  faturaId: string;
  valor: number;
}

export interface EncomendaAdmin {
  id: string;
  tipo: 'armazem' | 'pizzaria_bases' | 'pizzaria_ing';
  prodId?: string;
  prodNome: string;
  qtd: number;
  tempoAprovacao: number;
}

export interface FaturaAdmin {
  id: string;
  origem: string;
  valorSemIva: number;
  valorComIva: number;
}

export interface POItem {
  id: string;
  prodId?: string;
  prodNome: string;
  qtd: number;
  origem: string;
}

export interface PaleteCais {
  id: string;
  prodId: string;
  prodNome: string;
  qtd: number;
}

export interface ClienteState {
  listaIdx: number;
  satisfacaoTemp: VocColor;
  status: string;
  itensPendentes: ListaItem[] | null;
  itensConcluidosIdx: number[];
  itensFaltaIdx: number[];
  prontoParaCheckOut: boolean;
  ruturasNestaLista: number;
  esperasCafetaria: number;
}

export interface MudaCounts {
  espera: number;
  transporte: number;
  sobreprocessamento: number;
  defeitos: number;
  inventario: number;
  movimento: number;
  sobreproducao: number;
  talento: number;
}

export interface EventLicenseRecord {
  id: string;
  eventCode: string;
  clientName: string;
  validFrom: number;
  validUntil: number;
  isLocked: boolean;
  trainerPin: string;
  trainerName?: string;
  trainerEmail?: string;
  participantPinRequired: boolean;
  participantPin: string;
  activeObserversCount: number; // 1 to 5
  licenseType?: 'workshop' | 'trial';
  trialContactName?: string;
  trialContactEmail?: string;
}

export interface AccessRegistry {
  adminPin: string;
  events: EventLicenseRecord[];
  trainers: { id: string; name: string; pin: string; active: boolean }[];
}

export interface SessionLicense {
  isAuthenticated: boolean;
  userName: string;
  clientName: string;
  eventCode: string;
  role: UserRole;
  assignedPosto: PostoId;
  validFrom: number;
  validUntil: number;
  isLocked: boolean;
  adminPasscode: string;
}

export interface StationNotification {
  id: string;
  posto: PostoId | 'all';
  postoLabel: string;
  titulo: string;
  mensagem: string;
  tipo: 'info' | 'aviso' | 'alerta' | 'sucesso';
  hora: string;
  createdAt: number;
  dismissed?: boolean;
}

export interface LeanLabState {
  round: 1 | 2;
  companyName: string;
  timerSeconds: number;
  timerRunning: boolean;
  scenario: ScenarioType;
  simulationSpeed: number;
  swarmRunning: boolean;
  swarmPanelOpen: boolean;
  alarmActive: boolean;
  alarmMessage: string;
  telemetriaMinuto: TelemetryPoint[];
  respostasReuniao: { q1: string; q2: string; q3: string; q4: string };
  stocksLoja: Record<string, number>;
  stocksArmazem: Record<string, number>;
  vendasReais: number;
  vendasPerdidas: number;
  listasConcluidas: number;
  nextListaSeq: number;
  clientes: Record<1 | 2, ClienteState>;
  pizzaria: {
    bases: number;
    queijo: number;
    tomate: number;
    salame: number;
    cogumelo: number;
    entregasRecebidas: EntregaPizzaria[];
  };
  fabrica: {
    bufferBases: number;
    posPendentes: POItem[];
  };
  reposicaoLoja: {
    pedidosPendentes: PedidoReposicao[];
    entregasEmTransito: PedidoReposicao[];
  };
  armazem: {
    paletesCais: PaleteCais[];
  };
  entreposto: {
    posPendentes: POItem[];
  };
  admin: {
    encomendasPendentes: EncomendaAdmin[];
    faturasPendentes: FaturaAdmin[];
  };
  balcao: {
    margarita: number;
    pepperoni: number;
    pasteis: number;
  };
  coffeeSlots: number[];
  ovenTimer: number;
  ovenPizzaType: 'margarita' | 'pepperoni' | null;
  voc: { verde: number; amarelo: number; vermelho: number };
  voe: { verde: number; amarelo: number; vermelho: number };
  mudas: MudaCounts;
  mudasByObserver: Record<ObserverKey, MudaCounts>;
  stats: { cafes: number; pizzas: number; faturas: number };
  cockpitStats: {
    cli1: { listasConcluidas: number; itensComprados: number; ruturas: number; totalGasto: number };
    cli2: { listasConcluidas: number; itensComprados: number; ruturas: number; totalGasto: number };
    loja: { kanbansEmitidos: number; caixasRepostas: number; unidadesVendidas: number };
    caf: { cafesServidos: number; pizzasServidas: number; reclamacoes: number; receitaBalcao: number };
    piz: { pizzasConfeccionadas: number; basesPedidas: number };
    arm: { caixasDespachadas: number; paletesDescarregadas: number; encomendasAdmin: number };
    ent: { viagensCarrinha: number; paletesExpedidas: number; posAtendidas: number };
    adm: { posEmitidas: number; tempoBurocraciaPerdido: number; faturasConferidasValor: number };
    fab: { basesFabricadas: number; valorFaturadoTotal: number; posCumpridas: number };
  };
  agents: Record<string, AgentStatus>;
  auditLogs: string[];
  notifications: StationNotification[];
  stationNicknames: Partial<Record<PostoId, string>>;
  session: SessionLicense;
  registry: AccessRegistry;
}
