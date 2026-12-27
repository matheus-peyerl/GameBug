import { TEXTOS_COMUNS } from "@gamebug/shared";

/** Textos visíveis do app. Os iguais aos do site vêm de `TEXTOS_COMUNS`. */
export const t = {
  ...TEXTOS_COMUNS,
  app: { nome: "GameBug", slogan: "Jogos fictícios, bugs de verdade: o seu campo de treino de QA." },
  servidor: {
    titulo: "Servidor",
    instrucao:
      "Endereço do GameBug que o app vai usar. No emulador, http://10.0.2.2:8180 é o GameBug do seu computador.",
    endereco: "Endereço",
    testar: "Testar conexão",
    testando: "Testando...",
    continuar: "Continuar",
    funcionando: "Conexão funcionando.",
    invalido: "Informe um endereço válido, como http://10.0.2.2:8180.",
    mudou: (url: string) => `O servidor mudou para ${url}. Use esse endereço na tela Servidor.`,
    naoEGamebug: "Este endereço não parece ser um GameBug.",
    bancoFora: "O servidor respondeu, mas o banco de dados está fora do ar.",
  },
  inicio: {
    titulo: "Início",
    ola: (nome: string) => `Olá, ${nome}!`,
  },
  conta: {
    titulo: "Conta",
    usuario: "Usuário",
    nome: "Nome",
    inicio: "Início da sessão",
    fim: "Fim da sessão",
    relogio: "Relógio do produto",
    seed: "Seed",
  },
  detalhe: {
    ...TEXTOS_COMUNS.detalhe,
    posicao: (n: number, total: number) => `Imagem ${n} de ${total}`,
    classificacaoRotulo: "Classificação indicativa",
    anos: (c: string) => `${c} anos`,
  },
  biblioteca: {
    ...TEXTOS_COMUNS.biblioteca,
    alugarJogoDeNovo: (nome: string) => `Alugar ${nome} de novo`,
  },
  jogar: {
    ...TEXTOS_COMUNS.jogar,
    minigame: { ...TEXTOS_COMUNS.jogar.minigame, pontuar: "Toque para pontuar" },
  },
  assinatura: { ...TEXTOS_COMUNS.assinatura, fechar: "Fechar" },
  carrinho: {
    ...TEXTOS_COMUNS.carrinho,
    removido: (nome: string) => `${nome} removido do carrinho.`,
  },
  checkout: {
    ...TEXTOS_COMUNS.checkout,
    /** A pessoa saiu do checkout antes de a resposta chegar. */
    concluidoFora: (numero: string, pago: boolean) =>
      pago
        ? `Compra concluída: pedido ${numero}.`
        : `Pedido ${numero} criado. O código Pix está em Meus pedidos.`,
  },
  jogos: { ...TEXTOS_COMUNS.jogos, aplicar: "Aplicar" },
  sobre: { titulo: "Sobre", versao: "Versão", servidor: "Servidor" },
  calendario: { ok: "OK", cancelar: "Cancelar", dica: "Abre o calendário" },
  perfil: {
    ...TEXTOS_COMUNS.perfil,
    galeria: "Escolher da galeria",
    camera: "Tirar foto",
    semCamera: "Sem permissão para usar a câmera. Você pode liberar nas configurações do Android.",
    membroDesde: (dia: string) => `Membro desde ${dia}`,
    naBiblioteca: "Jogos na biblioteca",
    pedidos: "Pedidos",
    publico: "Perfil público",
    salvo: "Salvo",
    naoSalvo: "Não foi possível salvar.",
    contador: (n: number) => `${n}/160`,
  },
  desejos: {
    ...TEXTOS_COMUNS.desejos,
    moverCima: "Mover para cima",
    moverBaixo: "Mover para baixo",
    jogoAoCarrinho: (nome: string) => `Adicionar ${nome} ao carrinho`,
    jogoNoCarrinho: (nome: string) => `${nome}: No carrinho`,
    removerJogo: (nome: string) => `Remover ${nome} da lista de desejos`,
  },
  notificacoes: {
    ...TEXTOS_COMUNS.notificacoes,
    carregando: "Carregando...",
    erro: "Não foi possível carregar as notificações.",
    com: (n: number) => `Notificações (${n > 9 ? "9+" : n})`,
    semPermissao: "As notificações do Android estão desligadas.",
    abrirConfiguracoes: "Abrir configurações",
    naoLida: "Não lida",
  },
  incidentes: { ...TEXTOS_COMUNS.incidentes, semInternet: "Sem conexão com a internet." },
  termos: {
    titulo: "Termos de uso",
    erro: "Não foi possível abrir os termos de uso.",
  },
  tentarDeNovo: "Tentar de novo",
  voltar: "Voltar",
} as const;
