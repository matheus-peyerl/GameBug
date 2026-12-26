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
    emBreve: "O catálogo, o carrinho e a biblioteca chegam ao app nas próximas versões.",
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
  sobre: { titulo: "Sobre", versao: "Versão", servidor: "Servidor" },
  tentarDeNovo: "Tentar de novo",
  voltar: "Voltar",
} as const;
