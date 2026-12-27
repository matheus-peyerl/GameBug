# Comece aqui: sua primeira caça

Em cerca de 15 minutos você vai entender o que é o GameBug, achar um bug de verdade e escrever o reporte dele. Não precisa saber programar nem ter experiência com testes.

## 1. O que é o GameBug

O GameBug é um **jogo dos sete erros**. Existe uma loja de jogos em duas versões: uma certa e outra com defeitos colocados de propósito. **O usuário com que você entra decide qual delas você vê.**

O treino é sempre o mesmo:

1. Faça algo com o usuário **certo** e repare no que acontece.
2. Repita, igual, com um usuário **com bugs**.
3. Procure a diferença. A diferença é o bug.

### As peças

| Peça                       | Para que serve                                                                 | Precisa agora? |
| -------------------------- | ------------------------------------------------------------------------------ | -------------- |
| `qa_user`                  | A loja certa. É a sua referência                                               | Sim            |
| Usuários com `bug` no nome | A mesma loja com bugs numa área. O `checkout_bug_user`, por exemplo, na compra | Sim            |
| Documentação               | Diz como cada tela deve funcionar. Serve para tirar a dúvida                   | Sim            |
| `chaos_user` e seed        | Bugs sorteados. A seed é o número que repete o mesmo sorteio                   | Depois         |
| Relógio de teste           | Adianta os dias, para um aluguel vencer na hora                                | Depois         |
| Incidentes                 | Simulam queda, lentidão e manutenção                                           | Depois         |

Pode mexer à vontade: jogos, pagamentos e dados são fictícios. Cada login começa do zero, com o carrinho vazio, então nada do que você fizer estraga o próximo teste.

## 2. Sua primeira caça

### Passo 1: veja o certo

1. Abra a página [Entrar](/login) e entre com o usuário `qa_user` e a senha `gamebug123`.
2. Abra o jogo [Vale dos Ecos](/jogos/vale-dos-ecos) e clique em **Comprar**.
3. Abra o jogo [Eco do Oceano](/jogos/eco-do-oceano) e clique em **Comprar**.
4. Clique no ícone do carrinho, no topo da página.
5. No Vale dos Ecos, clique em **Remover**.

A cada passo, olhe a **página inteira**, não só o lugar em que você clicou. Anote o que mudou: mensagens, valores, botões e números.

> Em QA, isso se chama levantar o **resultado esperado**: o que deve acontecer quando tudo está certo.

### Passo 2: repita com o usuário com bugs

1. Abra o menu da conta, no topo, e clique em **Sair**.
2. Entre com o usuário `checkout_bug_user` e a mesma senha.
3. Refaça os passos 2 a 5, na mesma ordem.

Compare com as suas anotações. Alguma coisa ficou diferente. O que foi?

Se não achou, abra uma dica por vez:

<details>
<summary>Dica 1: quando olhar</summary>

A diferença aparece no último passo, depois de clicar em **Remover**.

</details>

<details>
<summary>Dica 2: onde olhar</summary>

A lista do carrinho e o total estão certos. Olhe para o topo da página.

</details>

<details>
<summary>Resposta (abra só depois de tentar)</summary>

O número no ícone do carrinho continua em **2**, mas só sobrou **1** jogo. Com o `qa_user`, ele muda para 1 na hora.

Recarregue a página: o número se corrige. Essa informação ajuda quem vai consertar, porque mostra que o servidor removeu o jogo e que só a tela não se atualizou.

</details>

### Passo 3: confirme que é bug

Antes de reportar, responda a duas perguntas:

- **Acontece de novo?** Repita os passos. Um bug que você sabe repetir é muito mais fácil de consertar.
- **O que diz a regra?** Procure na documentação. Aqui, a página é [Carrinho e compra](/docs/05-carrinho-e-compra), na parte "Carrinho".

<details>
<summary>O que a regra diz</summary>

Sobre a quantidade no ícone do carrinho: "Ela atualiza na hora ao adicionar ou remover." O site fez diferente do que está escrito, então é bug.

</details>

## 3. Como reportar o que achou

Um bom reporte deixa outra pessoa ver o mesmo bug **sem precisar perguntar nada a você**. Copie o modelo e preencha com o que achou:

```text
Título:
Severidade: Crítica | Alta | Média | Baixa
Usuário:
Passos:
1.
2.
3.
Resultado esperado:
Resultado obtido:
Reprodução: sempre | às vezes
```

**Severidade** é o tamanho do estrago: cobrar duas vezes é crítica; um detalhe visual é baixa.

Depois de escrever o seu, compare:

<details>
<summary>Exemplo preenchido (abra só depois de escrever o seu)</summary>

```text
Título: [Carrinho] Número no ícone não muda depois de remover um jogo
Severidade: Baixa
Usuário: checkout_bug_user (com o qa_user funciona)
Passos:
1. Entrar com checkout_bug_user.
2. Comprar "Vale dos Ecos" e "Eco do Oceano".
3. Abrir o carrinho.
4. Remover "Vale dos Ecos".
Resultado esperado: o ícone do carrinho muda de 2 para 1 na hora.
Resultado obtido: o ícone continua em 2. Só muda ao recarregar a página.
Reprodução: sempre
```

O que faz este reporte ser bom:

- o título diz **onde** e **o quê**, sem "não funciona";
- os passos são poucos, em ordem, e com os nomes dos jogos;
- o esperado e o obtido estão separados, e dá para comparar os dois;
- a severidade é baixa porque o total cobrado está certo.

</details>

## Agora é com você

O `checkout_bug_user` tem outros bugs na compra. Continue a caça do mesmo jeito: primeiro com o `qa_user`, depois com ele. Bons lugares para mexer são os cupons e o pagamento, e as regras dos dois estão em [Carrinho e compra](/docs/05-carrinho-e-compra).

Quando quiser ir além:

- [Guia de teste](/docs/90-guia-de-teste): todos os usuários, a seed, o relógio, os incidentes e o app Android.
- [Carta da Bugs S.A.](/docs/comece-aqui): o desafio completo. Você é contratado para dizer se o GameBug pode ir para produção.
