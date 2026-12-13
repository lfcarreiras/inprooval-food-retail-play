import { ListaCliente, PostoId, ProdutoSKU } from "@/types/lean-lab";

export const PRODUTOS_DB: ProdutoSKU[] = [
  { id: 'p1', codigo: 'P1', nome: 'Água', familia: 'mercearia_seca', cor: 'Transparente/Azul', preco: 1000 },
  { id: 'p2', codigo: '', nome: 'Arroz carolino', familia: 'mercearia_seca', cor: 'Tan', preco: 1000 },
  { id: 'p3', codigo: 'P2', nome: 'Camisa', familia: 'eletro_vestuario', cor: 'Azul Retangular', preco: 1000 },
  { id: 'p4', codigo: '', nome: 'Leite', familia: 'mercearia_seca', cor: 'Branco', preco: 1000 },
  { id: 'p5', codigo: '', nome: 'Cerveja', familia: 'mercearia_seca', cor: 'Amarelo', preco: 1000 },
  { id: 'p6', codigo: '', nome: 'Esparguete', familia: 'mercearia_seca', cor: 'Tan', preco: 1000 },
  { id: 'p7', codigo: 'P3', nome: 'Telemovel', familia: 'eletro_vestuario', cor: 'Preto Retangular', preco: 1000 },
  { id: 'p8', codigo: '', nome: 'Massa macarrão', familia: 'mercearia_seca', cor: 'Tan', preco: 1000 },
  { id: 'p9', codigo: '', nome: 'Arroz agulha', familia: 'mercearia_seca', cor: 'Tan', preco: 1000 },
  { id: 'p10', codigo: '', nome: 'Iogurte líquido', familia: 'frio_fruta', cor: 'Azul Claro', preco: 1000 },
  { id: 'p11', codigo: 'P4', nome: 'Maçã', familia: 'frio_fruta', cor: 'Vermelho', preco: 1000 },
  { id: 'p12', codigo: '', nome: 'Arroz basmati', familia: 'mercearia_seca', cor: 'Tan', preco: 1000 },
  { id: 'p13', codigo: 'P5', nome: 'Massa espiral', familia: 'mercearia_seca', cor: 'Tan', preco: 1000 },
  { id: 'p14', codigo: '', nome: 'Banana', familia: 'frio_fruta', cor: 'Amarelo', preco: 1000 },
  { id: 'p15', codigo: '', nome: 'T-shirt', familia: 'eletro_vestuario', cor: 'Cinzento Retangular', preco: 1000 },
  { id: 'p16', codigo: '', nome: 'Máquina de café', familia: 'eletro_vestuario', cor: 'Preto', preco: 1000 },
  { id: 'p17', codigo: '', nome: 'Pêssego', familia: 'frio_fruta', cor: 'Laranja', preco: 1000 },
  { id: 'p18', codigo: '', nome: 'Massa integral', familia: 'mercearia_seca', cor: 'Castanho', preco: 1000 },
  { id: 'p19', codigo: 'P6', nome: 'Cola', familia: 'mercearia_seca', cor: 'Vermelho', preco: 1000 },
  { id: 'p20', codigo: '', nome: 'Batata frita', familia: 'mercearia_seca', cor: 'Amarelo', preco: 1000 },
  { id: 'p21', codigo: '', nome: 'Snacks Fritos', familia: 'mercearia_seca', cor: 'Laranja', preco: 1000 },
  { id: 'p22', codigo: '', nome: 'Máquina fotográfica', familia: 'eletro_vestuario', cor: 'Preto', preco: 1000 },
  { id: 'p23', codigo: '', nome: 'Camisola', familia: 'eletro_vestuario', cor: 'Vermelho Retangular', preco: 1000 },
  { id: 'p24', codigo: '', nome: 'Iogurte Skyr', familia: 'frio_fruta', cor: 'Branco', preco: 1000 },
  { id: 'p25', codigo: 'P7', nome: 'Laranja', familia: 'frio_fruta', cor: 'Laranja', preco: 1000 },
  { id: 'p26', codigo: '', nome: 'Auscultadores', familia: 'eletro_vestuario', cor: 'Preto', preco: 1000 },
  { id: 'p27', codigo: '', nome: 'Bebida de soja', familia: 'frio_fruta', cor: 'Verde', preco: 1000 },
  { id: 'p28', codigo: '', nome: 'Abacate', familia: 'frio_fruta', cor: 'Verde Escuro', preco: 1000 },
  { id: 'p29', codigo: '', nome: 'Calções', familia: 'eletro_vestuario', cor: 'Azul', preco: 1000 },
  { id: 'p30', codigo: '', nome: 'Refrigerante', familia: 'mercearia_seca', cor: 'Laranja', preco: 1000 },
  { id: 'p31', codigo: 'P8', nome: 'Sumo natural', familia: 'frio_fruta', cor: 'Laranja', preco: 1000 },
  { id: 'p32', codigo: '', nome: 'Massa cotovelos', familia: 'mercearia_seca', cor: 'Tan', preco: 1000 },
  { id: 'p33', codigo: '', nome: 'Casaco', familia: 'eletro_vestuario', cor: 'Azul Escuro', preco: 1000 },
  { id: 'p34', codigo: '', nome: 'Iogurte natural', familia: 'frio_fruta', cor: 'Branco', preco: 1000 },
  { id: 'p35', codigo: '', nome: 'Batata frita palha', familia: 'mercearia_seca', cor: 'Amarelo', preco: 1000 },
  { id: 'p36', codigo: '', nome: 'Micro-ondas', familia: 'eletro_vestuario', cor: 'Preto Retangular', preco: 1000 },
];

export const LISTAS_CLIENTES: ListaCliente[] = [
  { id: 1, itens: [{ tipo: 'loja', id: 'p1', qtd: 2 }, { tipo: 'loja', id: 'p11', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'cafe', qtd: 1, nome: 'Café Espresso' }, { tipo: 'loja', id: 'p7', qtd: 3 }, { tipo: 'loja', id: 'p19', qtd: 1 }, { tipo: 'loja', id: 'p12', qtd: 2 }, { tipo: 'loja', id: 'p20', qtd: 1 }, { tipo: 'loja', id: 'p3', qtd: 4 }] },
  { id: 2, itens: [{ tipo: 'loja', id: 'p1', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'pizza_margarita', qtd: 1, nome: 'Pizza Margarita' }, { tipo: 'cafetaria', id: 'pizza_pepperoni', qtd: 1, nome: 'Pizza Pepperoni' }, { tipo: 'loja', id: 'p8', qtd: 3 }, { tipo: 'loja', id: 'p21', qtd: 1 }, { tipo: 'loja', id: 'p13', qtd: 2 }, { tipo: 'loja', id: 'p4', qtd: 4 }, { tipo: 'loja', id: 'p18', qtd: 2 }, { tipo: 'loja', id: 'p22', qtd: 1 }] },
  { id: 3, itens: [{ tipo: 'loja', id: 'p6', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'cafe', qtd: 1, nome: 'Café Espresso' }, { tipo: 'loja', id: 'p9', qtd: 3 }, { tipo: 'loja', id: 'p23', qtd: 1 }, { tipo: 'cafetaria', id: 'pastel', qtd: 2, nome: 'Pastel de Nata' }, { tipo: 'loja', id: 'p14', qtd: 2 }, { tipo: 'loja', id: 'p24', qtd: 1 }, { tipo: 'loja', id: 'p33', qtd: 1 }] },
  { id: 4, itens: [{ tipo: 'loja', id: 'p6', qtd: 1 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'pizza_margarita', qtd: 1, nome: 'Pizza Margarita' }, { tipo: 'loja', id: 'p25', qtd: 1 }, { tipo: 'loja', id: 'p26', qtd: 1 }, { tipo: 'loja', id: 'p15', qtd: 2 }, { tipo: 'loja', id: 'p5', qtd: 4 }, { tipo: 'loja', id: 'p27', qtd: 1 }, { tipo: 'loja', id: 'p30', qtd: 2 }] },
  { id: 5, itens: [{ tipo: 'loja', id: 'p1', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'cafe', qtd: 1, nome: 'Café Espresso' }, { tipo: 'loja', id: 'p10', qtd: 3 }, { tipo: 'loja', id: 'p28', qtd: 1 }, { tipo: 'loja', id: 'p16', qtd: 2 }, { tipo: 'loja', id: 'p17', qtd: 2 }, { tipo: 'loja', id: 'p32', qtd: 1 }, { tipo: 'loja', id: 'p29', qtd: 1 }] },
  { id: 6, itens: [{ tipo: 'loja', id: 'p1', qtd: 2 }, { tipo: 'loja', id: 'p11', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'cafe', qtd: 1, nome: 'Café Espresso' }, { tipo: 'loja', id: 'p7', qtd: 3 }, { tipo: 'loja', id: 'p19', qtd: 1 }, { tipo: 'loja', id: 'p12', qtd: 2 }, { tipo: 'loja', id: 'p20', qtd: 1 }, { tipo: 'loja', id: 'p3', qtd: 4 }] },
  { id: 7, itens: [{ tipo: 'loja', id: 'p6', qtd: 1 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'pizza_margarita', qtd: 1, nome: 'Pizza Margarita' }, { tipo: 'cafetaria', id: 'pizza_pepperoni', qtd: 1, nome: 'Pizza Pepperoni' }, { tipo: 'loja', id: 'p8', qtd: 3 }, { tipo: 'loja', id: 'p21', qtd: 1 }, { tipo: 'loja', id: 'p13', qtd: 2 }, { tipo: 'loja', id: 'p4', qtd: 4 }, { tipo: 'loja', id: 'p22', qtd: 1 }, { tipo: 'loja', id: 'p30', qtd: 1 }] },
  { id: 8, itens: [{ tipo: 'loja', id: 'p6', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'pizza_pepperoni', qtd: 1, nome: 'Pizza Pepperoni' }, { tipo: 'cafetaria', id: 'pastel', qtd: 2, nome: 'Pastel de Nata' }, { tipo: 'loja', id: 'p9', qtd: 3 }, { tipo: 'loja', id: 'p23', qtd: 1 }, { tipo: 'loja', id: 'p14', qtd: 2 }, { tipo: 'loja', id: 'p24', qtd: 1 }, { tipo: 'loja', id: 'p36', qtd: 1 }] },
  { id: 9, itens: [{ tipo: 'loja', id: 'p1', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'cafe', qtd: 1, nome: 'Café Espresso' }, { tipo: 'loja', id: 'p25', qtd: 1 }, { tipo: 'loja', id: 'p26', qtd: 1 }, { tipo: 'loja', id: 'p15', qtd: 2 }, { tipo: 'loja', id: 'p5', qtd: 4 }, { tipo: 'loja', id: 'p27', qtd: 1 }, { tipo: 'loja', id: 'p34', qtd: 2 }] },
  { id: 10, itens: [{ tipo: 'loja', id: 'p1', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'pizza_margarita', qtd: 2, nome: 'Pizza Margarita' }, { tipo: 'loja', id: 'p10', qtd: 3 }, { tipo: 'loja', id: 'p28', qtd: 1 }, { tipo: 'loja', id: 'p16', qtd: 2 }, { tipo: 'loja', id: 'p17', qtd: 2 }, { tipo: 'loja', id: 'p29', qtd: 1 }, { tipo: 'loja', id: 'p34', qtd: 1 }] },
  { id: 11, itens: [{ tipo: 'loja', id: 'p1', qtd: 2 }, { tipo: 'loja', id: 'p11', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'cafe', qtd: 1, nome: 'Café Espresso' }, { tipo: 'loja', id: 'p7', qtd: 2 }, { tipo: 'loja', id: 'p19', qtd: 2 }, { tipo: 'loja', id: 'p35', qtd: 1 }] },
  { id: 12, itens: [{ tipo: 'loja', id: 'p6', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 2 }, { tipo: 'cafetaria', id: 'pizza_margarita', qtd: 1, nome: 'Pizza Margarita' }, { tipo: 'loja', id: 'p8', qtd: 2 }, { tipo: 'loja', id: 'p21', qtd: 1 }, { tipo: 'loja', id: 'p13', qtd: 2 }, { tipo: 'loja', id: 'p4', qtd: 2 }] },
  { id: 13, itens: [{ tipo: 'loja', id: 'p1', qtd: 3 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'cafe', qtd: 2, nome: 'Café Espresso' }, { tipo: 'loja', id: 'p9', qtd: 2 }, { tipo: 'loja', id: 'p14', qtd: 2 }, { tipo: 'loja', id: 'p24', qtd: 2 }, { tipo: 'loja', id: 'p31', qtd: 1 }] },
  { id: 14, itens: [{ tipo: 'loja', id: 'p6', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'pizza_pepperoni', qtd: 1, nome: 'Pizza Pepperoni' }, { tipo: 'loja', id: 'p25', qtd: 2 }, { tipo: 'loja', id: 'p15', qtd: 2 }, { tipo: 'loja', id: 'p5', qtd: 3 }] },
  { id: 15, itens: [{ tipo: 'loja', id: 'p1', qtd: 2 }, { tipo: 'loja', id: 'p11', qtd: 1 }, { tipo: 'cafetaria', id: 'pastel', qtd: 2, nome: 'Pastel de Nata' }, { tipo: 'loja', id: 'p10', qtd: 2 }, { tipo: 'loja', id: 'p28', qtd: 1 }, { tipo: 'loja', id: 'p16', qtd: 1 }, { tipo: 'loja', id: 'p17', qtd: 2 }] },
  { id: 16, itens: [{ tipo: 'loja', id: 'p1', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 2 }, { tipo: 'cafetaria', id: 'cafe', qtd: 1, nome: 'Café Espresso' }, { tipo: 'loja', id: 'p7', qtd: 3 }, { tipo: 'loja', id: 'p12', qtd: 2 }, { tipo: 'loja', id: 'p20', qtd: 2 }] },
  { id: 17, itens: [{ tipo: 'loja', id: 'p6', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'pizza_margarita', qtd: 1, nome: 'Pizza Margarita' }, { tipo: 'loja', id: 'p8', qtd: 2 }, { tipo: 'loja', id: 'p13', qtd: 2 }, { tipo: 'loja', id: 'p4', qtd: 3 }] },
  { id: 18, itens: [{ tipo: 'loja', id: 'p1', qtd: 2 }, { tipo: 'loja', id: 'p11', qtd: 2 }, { tipo: 'cafetaria', id: 'cafe', qtd: 1, nome: 'Café Espresso' }, { tipo: 'loja', id: 'p9', qtd: 2 }, { tipo: 'loja', id: 'p14', qtd: 1 }, { tipo: 'loja', id: 'p36', qtd: 1 }] },
  { id: 19, itens: [{ tipo: 'loja', id: 'p6', qtd: 1 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'pizza_pepperoni', qtd: 1, nome: 'Pizza Pepperoni' }, { tipo: 'loja', id: 'p25', qtd: 1 }, { tipo: 'loja', id: 'p15', qtd: 2 }, { tipo: 'loja', id: 'p5', qtd: 4 }] },
  { id: 20, itens: [{ tipo: 'loja', id: 'p1', qtd: 2 }, { tipo: 'loja', id: 'p2', qtd: 1 }, { tipo: 'cafetaria', id: 'cafe', qtd: 1, nome: 'Café Espresso' }, { tipo: 'cafetaria', id: 'pastel', qtd: 1, nome: 'Pastel de Nata' }, { tipo: 'loja', id: 'p10', qtd: 2 }, { tipo: 'loja', id: 'p28', qtd: 1 }, { tipo: 'loja', id: 'p16', qtd: 1 }, { tipo: 'loja', id: 'p34', qtd: 1 }] },
];

export const POSTOS_OPTIONS: { value: PostoId; label: string; short: string }[] = [
  { value: 'gestao_licencas', label: 'Administração & Licenças', short: 'Admin & Licenças' },
  { value: 'ranking_global', label: 'Ranking Global (Empresas Fictícias)', short: 'Ranking Global' },
  { value: 'avaliacao', label: 'Avaliação da Formação (1–10)', short: 'Avaliação' },
  { value: 'onboarding', label: 'Onboarding & Guia Visual dos Postos', short: 'Onboarding' },
  { value: 'facilitador', label: 'Torre de Controlo', short: 'Torre de Controlo' },
  { value: 'cliente_1', label: 'Cliente 1', short: 'Cliente 1' },
  { value: 'cliente_2', label: 'Cliente 2', short: 'Cliente 2' },
  { value: 'loja', label: 'Loja', short: 'Loja' },
  { value: 'cafetaria', label: 'Cafetaria', short: 'Cafetaria' },
  { value: 'pizzaria', label: 'Pizzaria', short: 'Pizzaria' },
  { value: 'armazem', label: 'Armazém', short: 'Armazém' },
  { value: 'entreposto', label: 'Entreposto', short: 'Entreposto' },
  { value: 'administrativo', label: 'Técnico Administrativo', short: 'Administrativo' },
  { value: 'fabrica', label: 'Fábrica', short: 'Fábrica' },
  { value: 'observador_1', label: 'Observador 1', short: 'Observador 1' },
  { value: 'observador_2', label: 'Observador 2', short: 'Observador 2' },
  { value: 'observador_3', label: 'Observador 3', short: 'Observador 3' },
  { value: 'observador_4', label: 'Observador 4', short: 'Observador 4' },
  { value: 'observador_5', label: 'Observador 5', short: 'Observador 5' },
];

export const QUESTOES_REFLEXAO = [
  {
    key: 'q1' as const,
    titulo: '1. Por que tivemos vendas perdidas com stock presente no armazém?',
    sub: 'Analise como o sinal de necessidade viajou entre o linear e o armazém e se o operador de loja teve visibilidade em tempo útil.',
    pista: 'Pista Lean: Na Ronda 1 o operador de loja só descobre ruturas quando o cliente toca a campainha (gestão reativa). Na Ronda 2, o cartão Kanban visual no linear dispara reposição antes de atingir zero (supermercado regulado).'
  },
  {
    key: 'q2' as const,
    titulo: '2. O que causou a paragem na confeção de pizzas e reclamações no balcão?',
    sub: 'Observe o ciclo de aprovação das requisições de bases de pizza e a complexidade da montagem manual na fábrica.',
    pista: 'Pista Lean: O visto burocrático de 10s no Administrativo + montagem dupla demorada na Fábrica quebraram o fluxo contínuo da Pizzaria. A eliminação de desperdício administrativo (Desperdício 3) e peças pré-montadas estabilizam o Takt Time.'
  },
  {
    key: 'q3' as const,
    titulo: '3. Qual o impacto da regra das 2 paletes no Entreposto e do Lead Time burocrático?',
    sub: 'Avalie o lote económico fixo vs. tempo de espera da carrinha e o inventário imobilizado na cadeia logística.',
    pista: 'Pista Lean: Esperar por lotes mínimos de 2 paletes cria atrasos em cascata e picos de trabalho no Cais do Armazém. O fluxo peça-a-peça (ou reposição frequente de pequenos lotes) reduz o Lead Time e elimina ruturas.'
  },
  {
    key: 'q4' as const,
    titulo: '4. Que desperdícios prioritários foram identificados pelo Observador?',
    sub: 'Considere os 8 desperdícios observados: Esperas, Movimentações desnecessárias, Sobreprodução e Defeitos.',
    pista: 'Pista Lean: Priorize eliminar Esperas (clientes no balcão, aprovação do gestor), Transporte em vazio e Sobreprocessamento burocrático antes de acelerar postos individuais.'
  }
];
