# Comece aqui: sua primeira caça

Aqui você vai entender o que é o GameBug, achar seus primeiros bugs e escrever um reporte. Não precisa saber programar nem ter experiência com testes.

São oito missões, e não precisa fazer tudo de uma vez:

- **Partes 1 a 3, o essencial:** achar três bugs e reportar. Dá para parar aqui e já sair caçando.
- **Partes 4 a 7, as ferramentas:** a API, o relógio, os incidentes e a seed.
- **Parte 8, só para quem quer testar app:** o GameBug no Android. Se não é o seu caso, pule sem medo.

## 1. O que é o GameBug

O GameBug é um **jogo dos sete erros**. Existe uma loja de jogos em duas versões: uma certa e outra com defeitos colocados de propósito. **O usuário com que você entra decide qual delas você vê.**

O treino é sempre o mesmo:

1. Faça algo com o usuário **certo** e repare no que acontece.
2. Repita, igual, com um usuário **com bugs**.
3. Procure a diferença. A diferença é o bug.

### No trabalho, não existe usuário com bugs

Numa empresa, ninguém entrega a você um usuário "com bugs" para comparar com um "sem bugs". Existe um site só, e quem usa **não espera encontrar erro nenhum**. Quem precisa encontrar antes é você.

O GameBug simula problemas que podem acontecer em sites de verdade, para você treinar esse olhar sem risco. Os usuários com bugs são só o jeito de ligar os problemas. O que você leva para o trabalho são as habilidades de QA: ler a regra, desconfiar, testar, comparar com o esperado e reportar bem.

### O jeito recomendado de treinar

1. **Comece pelo `qa_user`.** Leia a regra na documentação e monte os seus testes com ele, manuais ou automatizados. Aqui, todos devem **passar**.
2. **Depois, rode os mesmos testes com os outros usuários.** Agora, alguns devem **falhar**, mostrando o erro.

| Com o `qa_user` | Com um usuário com bugs | O que isso diz                                                      |
| --------------- | ----------------------- | ------------------------------------------------------------------- |
| Passa           | Falha                   | O seu teste funciona: ele encontrou um bug                          |
| Passa           | Passa                   | O bug está em outro lugar, ou o seu teste não confere o que deveria |
| Falha           | Tanto faz               | Reveja o seu teste: o `qa_user` segue a documentação                |

> As primeiras missões mostram a diferença entre os dois usuários só para você pegar o jeito. Depois, a sua referência passa a ser a **regra**, como no trabalho.

### As peças

| Peça                       | Para que serve                                                           | Precisa agora? |
| -------------------------- | ------------------------------------------------------------------------ | -------------- |
| `qa_user`                  | A loja certa. É a sua referência                                         | Sim            |
| `tutorial_user`            | A mesma loja com **3 bugs**, um para cada missão da parte 2              | Sim            |
| Documentação               | Diz como cada tela deve funcionar. Serve para tirar a dúvida             | Sim            |
| Usuários com `bug` no nome | A loja com bugs numa área. O `checkout_bug_user`, por exemplo, na compra | Depois         |
| `chaos_user` e seed        | Bugs sorteados. A seed é o código que repete o mesmo sorteio             | Na parte 7     |
| Relógio de teste           | Adianta os dias, para um aluguel vencer na hora                          | Na parte 4     |
| Incidentes                 | Simulam queda, lentidão e manutenção                                     | Na parte 6     |
| App Android                | A mesma loja, no celular                                                 | Na parte 8     |

Pode mexer à vontade: jogos, pagamentos e dados são fictícios. Cada login começa do zero, com o carrinho vazio, então nada do que você fizer estraga o próximo teste.

## 2. As missões

### Missão 1: compare lado a lado

Primeiro, veja o certo:

1. Abra a página [Entrar](/login) e entre com o usuário `qa_user` e a senha `gamebug123`.
2. Abra o jogo [Cidadela Sombria](/jogos/cidadela-sombria) e leia a página.

Agora, abra a versão com bugs **ao lado**, sem fechar a primeira:

1. Abra uma **janela anônima** do navegador (no Chrome, `Ctrl` + `Shift` + `N`). Ela permite usar os dois usuários ao mesmo tempo.
2. Nela, abra o mesmo endereço do site e entre com o usuário `tutorial_user` e a mesma senha.
3. Procure o jogo **Cidadela Sombria** em **Jogos** e abra.

Coloque as duas janelas lado a lado e compare. Uma coisa está errada. Qual?

> A janela do `qa_user` mostra o **resultado esperado**, e a do `tutorial_user`, o **resultado obtido**. Comparar os dois é o centro do trabalho de QA.

Se não achou, abra uma dica por vez:

<details>
<summary>Missão 1, dica 1</summary>

Não olhe só preços e botões. Leia os textos.

</details>

<details>
<summary>Missão 1, dica 2</summary>

A capa e o gênero dizem que é um jogo de terror. O resto da página combina com isso?

</details>

<details>
<summary>Missão 1, resposta (abra só depois de tentar)</summary>

A **descrição** é de outro jogo. A Cidadela Sombria é um jogo de terror, mas o texto fala de uma corrida de kart.

Repare que dava para desconfiar mesmo sem comparar: o texto não combina com a capa nem com o gênero. Quando duas informações da mesma tela se contradizem, uma delas está errada.

</details>

### Missão 2: não confie no número, faça a conta

1. Na janela do `tutorial_user`, volte a esta página (ou procure os jogos pelo nome).
2. Abra o jogo [Vale dos Ecos](/jogos/vale-dos-ecos) e clique em **Comprar**.
3. Abra o jogo [Eco do Oceano](/jogos/eco-do-oceano) e clique em **Comprar**.
4. Clique no ícone do carrinho, no topo da página.
5. No campo **Cupom**, digite `BEMVINDO10` e clique em **Aplicar**. Ele dá 10% de desconto.

Desta vez, não compare ainda com o `qa_user`. Pegue uma calculadora e confira cada valor da tela.

<details>
<summary>Missão 2, dica 1</summary>

São três contas: a soma dos jogos, os 10% e o total.

</details>

<details>
<summary>Missão 2, dica 2</summary>

A soma e o desconto estão certos. Falta uma conta.

</details>

<details>
<summary>Missão 2, resposta (abra só depois de tentar)</summary>

O **total** não desconta o cupom.

| Valor    | Certo        | Na tela       |
| -------- | ------------ | ------------- |
| Subtotal | R$ 104,80    | R$ 104,80     |
| Desconto | R$ 10,48     | R$ 10,48      |
| Total    | **R$ 94,32** | **R$ 104,80** |

A tela diz que deu o desconto e cobra o valor cheio. Agora repita com o `qa_user`: o total sai R$ 94,32.

</details>

### Missão 3: consulte a regra

Nas outras missões, dava para perceber que algo estava errado. Nesta, a tela parece normal, e só a regra diz se é bug.

1. Saia e entre de novo com o `tutorial_user`, para começar com o carrinho vazio.
2. Abra o jogo [Vale dos Ecos](/jogos/vale-dos-ecos) e clique em **Comprar**.
3. No carrinho, aplique o cupom `MENOS20`.

O desconto entrou e a conta fecha. Está certo? Leia a parte "Cupons" da página [Carrinho e compra](/docs/05-carrinho-e-compra) e decida.

<details>
<summary>Missão 3, dica</summary>

Leia a linha do `MENOS20` e olhe o valor do jogo que está no carrinho.

</details>

<details>
<summary>Missão 3, resposta (abra só depois de tentar)</summary>

O cupom **não podia ser aceito**. A regra do `MENOS20` diz: "Só quando a base do cupom for **R$ 100,00 ou mais**". O carrinho tem R$ 79,90.

Confirme com o `qa_user`: ele recusa o cupom e explica o motivo.

Quer ir além? Ainda com o `qa_user`, remova o Vale dos Ecos do carrinho e tente o mesmo cupom só com o jogo [Estrela de Ferro](/jogos/estrela-de-ferro), que custa exatamente R$ 100,00. Testar bem no limite da regra se chama **valor limite**, e é onde muitos bugs se escondem.

</details>

### Antes de reportar

Responda a duas perguntas:

- **Acontece de novo?** Repita os passos. Um bug que você sabe repetir é muito mais fácil de consertar.
- **O que diz a regra?** Compare com o `qa_user` e com a documentação. Se o site faz diferente deles, é bug.

## 3. Como reportar o que achou

Um bom reporte deixa outra pessoa ver o mesmo bug **sem precisar perguntar nada a você**. Copie o modelo e preencha com o bug da missão 2:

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
Título: [Carrinho] Total não desconta o cupom BEMVINDO10
Severidade: Crítica
Usuário: tutorial_user (com o qa_user funciona)
Passos:
1. Entrar com tutorial_user.
2. Comprar "Vale dos Ecos" (R$ 79,90) e "Eco do Oceano" (R$ 24,90).
3. Abrir o carrinho e aplicar o cupom BEMVINDO10.
Resultado esperado: total de R$ 94,32 (R$ 104,80 menos R$ 10,48).
Resultado obtido: o desconto de R$ 10,48 aparece, mas o total continua em R$ 104,80.
Reprodução: sempre
```

O que faz este reporte ser bom:

- o título diz **onde** e **o quê**, sem "não funciona";
- os passos são poucos, em ordem, e com os nomes e os preços dos jogos;
- o esperado e o obtido estão separados, e dá para comparar os dois;
- a severidade é crítica porque o cliente paga mais do que devia.

</details>

## 4. O Swagger e o relógio

Um aluguel dura dias. Para saber se ele vence na hora certa, você teria que esperar. O GameBug tem um **relógio de teste** que adianta o tempo **só para você**, sem mexer no computador nem nos outros usuários.

O relógio não tem botão no site. Você mexe nele pelo **Swagger**, então vale conhecer os dois juntos.

### O que é o Swagger

Quando você clica em **Comprar**, o site manda um pedido ao servidor, e o servidor responde. Essa conversa acontece pela **API**. A tela só mostra o resultado.

O [Swagger](/api/docs) é uma página com a lista de todos os pedidos que o servidor aceita, e deixa você enviar cada um **sem usar a tela e sem programar**. Para quem testa, ele serve para duas coisas:

- **Testar a API:** mandar o pedido direto e conferir a resposta. Ajuda a descobrir **onde está o bug**: se a resposta vem certa e a tela mostra errado, o problema é da tela; se a resposta já vem errada, é do servidor.
- **Preparar o teste:** fazer o que a tela não faz, como avançar o relógio ou simular uma queda.

### Como ele ajuda no dia a dia

| Situação                                 | O que você faz no Swagger                                                                                |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Achou um bug na tela                     | Envia o mesmo pedido e descobre se o erro é da tela ou do servidor. O reporte já sai com essa informação |
| A tela ainda não ficou pronta            | Testa a API antes, sem esperar por ela                                                                   |
| Precisa de dados para testar             | Cria tudo em segundos, sem clicar tela por tela. Você vai fazer isso na parte 5                          |
| A tela não deixa digitar um valor errado | Manda o valor errado direto e vê se o servidor também recusa                                             |
| Vai automatizar                          | Consulta ali quais pedidos existem, o que enviar e o que esperar                                         |

### Como ler uma linha do Swagger

Cada linha tem três partes. Por exemplo:

| Tipo  | Caminho        | Nome                   |
| ----- | -------------- | ---------------------- |
| `GET` | `/api/rentals` | **Listar os aluguéis** |

**Guie-se pelo nome**, à direita: ele diz o que o pedido faz. O caminho é o endereço do pedido, e serve para confirmar que você abriu a linha certa. Neste tutorial, o nome vem sempre primeiro, com o tipo e o caminho entre parênteses.

O tipo diz se o pedido só olha ou se muda alguma coisa:

| Tipo            | O que faz                     | Exemplo                        |
| --------------- | ----------------------------- | ------------------------------ |
| `GET`           | Só consulta, não muda nada    | Ver os seus aluguéis           |
| `POST`          | Cria algo ou executa uma ação | Pagar, avançar o relógio       |
| `PUT` e `PATCH` | Altera algo que já existe     | Trocar o período de um aluguel |
| `DELETE`        | Remove                        | Tirar um jogo do carrinho      |

E toda resposta traz um número de três dígitos, o **status**. Não precisa decorar: olhe o **primeiro dígito**, que diz a família.

| Família                         | Quer dizer                                                                            | De quem é o problema                                 |
| ------------------------------- | ------------------------------------------------------------------------------------- | ---------------------------------------------------- |
| **200** (200, 201, 204...)      | O pedido seguiu o **caminho esperado**: o `GET` trouxe o registro, o `POST` cadastrou | De ninguém                                           |
| **400** (400, 401, 404, 422...) | O servidor funcionou, mas **recusou** o pedido, porque algo nele não está certo       | De quem enviou: dá para corrigir e tentar de novo    |
| **500** (500, 503...)           | O servidor **falhou** ao atender                                                      | Do servidor: quem está usando não tem o que corrigir |

Os outros dois dígitos dão o detalhe:

- **200:** o servidor fez o que foi pedido, como trazer os seus aluguéis. **201:** cadastrou algo novo, como um pedido. **204:** fez, e não tem nada para mostrar, como ao encerrar um incidente.
- **400:** o pedido foi escrito errado. **401:** você não está logado. **404:** não existe. **422:** um valor não é aceito, como uma data no passado.
- **500:** erro inesperado. **503:** fora do ar por um tempo, como numa manutenção.

**Qual número é o certo?** O que está no **contrato**, a lista de respostas que o próprio Swagger mostra em cada pedido. Se o contrato diz 201 e veio 200, é bug, mesmo que o cadastro tenha sido feito.

> **Um 200 não garante que está tudo certo.** Ele diz que o pedido seguiu o caminho esperado, mas os dados podem vir errados: o `GET` traz o registro com o preço trocado, por exemplo. Confira sempre o status **e** o conteúdo.

> Um 400 nem sempre é bug. Se você tenta pagar com um cartão vencido, o certo é o servidor recusar. O bug seria ele aceitar.

### Missão 4: faça um aluguel vencer

Esta missão não tem bug: você vai usar o `qa_user` para aprender as ferramentas.

1. Entre com o `qa_user`, na janela normal do navegador.
2. Abra a **Biblioteca** e clique na aba **Alugados**.
3. Ache o jogo **Noite sem Lua**. Ele está **Ativo**, com 2 dias restantes. Anote a data em "Vence em".

Agora, faça o seu primeiro pedido no Swagger, só de consulta:

1. Em outra aba da **mesma janela**, abra o [Swagger](/api/docs). Ele usa o login que você fez no site.
2. Procure a parte **Ferramentas de teste** e clique em **Hora atual da sessão** (`GET /api/test/clock`).
3. Clique em **Try it out** e depois em **Execute**.
4. Em **Server response**, veja o status **200** e, em `agora`, a hora do seu relógio. Ela está no horário universal, 3 horas à frente do de Brasília.

Depois, avance um dia:

1. Clique em **Avança o relógio da sessão** (`POST /api/test/clock/advance`) e em **Try it out**.
2. Apague o que está na caixa de texto e escreva `{ "dias": 1 }`.
3. Clique em **Execute** e confira: status **200** e a data de amanhã em `agora`.
4. Volte à aba da Biblioteca e **recarregue a página**.

Antes de continuar, tente adivinhar: se você avançar **mais um dia**, o que vai mudar? Clique em **Execute** de novo, recarregue a Biblioteca e confira.

<details>
<summary>Missão 4, o que deve acontecer</summary>

| Quando                   | O que aparece em Noite sem Lua |
| ------------------------ | ------------------------------ |
| No começo                | Ativo, faltam 2 dias           |
| Depois de avançar 1 dia  | Ativo, **último dia**          |
| Depois de avançar 2 dias | **Expirado**                   |

O aluguel vence à meia-noite do dia que aparece em "Vence em". Por isso, vale testar **um dia antes** e **o próprio dia**: é o valor limite de novo, agora com datas.

</details>

<details>
<summary>Não funcionou?</summary>

- **Apareceu 401:** o Swagger não achou o seu login. Abra-o na mesma janela do site e com o mesmo começo de endereço (`localhost` ou `127.0.0.1`, igual ao do site).
- **Apareceu 400 ou 422:** o texto da caixa está diferente. Copie exatamente `{ "dias": 1 }`.
- **A Biblioteca não mudou:** recarregue a página.
- **Avancei demais:** o relógio não volta aos poucos. Saia e entre de novo, e tudo recomeça.

</details>

## 5. Testes de API

Testar a API é conversar direto com o servidor, sem passar pela tela. Para quem testa, isso ajuda de dois jeitos:

- **Achar bugs:** conferir se a resposta do servidor está certa, e se a tela mostra o mesmo.
- **Ganhar tempo:** deixar tudo pronto pela API, e usar a tela só para o que você quer testar.

### Compare a tela com a API

Você já preparou um teste com o Swagger, na missão 4. Agora, confira a resposta da API:

1. No Swagger, procure a parte **Aluguel** e clique em **Listar os aluguéis** (`GET /api/rentals`).
2. Clique em **Try it out** e em **Execute**.
3. Ache o jogo Noite sem Lua na resposta e compare `status`, `vence_em` e `dias_restantes` com o que a Biblioteca mostra.

<details>
<summary>O que comparar</summary>

O `status` diz `expirado`, como na tela, e `dias_restantes` é 0. O `vence_em` parece diferente, mas é a mesma hora: `03:00` no horário universal é meia-noite em Brasília. As duas pontas contam a mesma história, então está certo. Se contassem histórias diferentes, você teria achado um bug.

</details>

### Missão 5: o mesmo teste, em menos tempo

Teste de tela demora: entrar, procurar o jogo, abrir a página, comprar, ir ao carrinho... e só então testar o que você queria. Nesta missão, você faz o mesmo teste de dois jeitos e compara. Separe um cronômetro.

O teste é: **o cupom BEMVINDO10 dá 10% de desconto?**

**1ª rodada: tudo pela tela**

1. Saia da conta e ligue o cronômetro.
2. Entre com o `qa_user`, abra **Jogos**, procure o Vale dos Ecos, abra a página dele e clique em **Comprar**.
3. Abra o carrinho, aplique o cupom e confira a conta.
4. Pare o cronômetro e anote.

Repare: só o passo 3 era o teste. O resto foi **caminho até lá**.

**2ª rodada: o caminho pela API**

1. Saia e entre de novo com o `qa_user`, para começar com o carrinho vazio.
2. No Swagger, procure a parte **Carrinho e Checkout**, clique em **Adicionar um jogo (compra ou aluguel)** (`POST /api/cart/items`) e em **Try it out**.
3. Na caixa de texto, deixe `{ "jogo_id": 3 }`, que é o Vale dos Ecos, e clique em **Execute**. O status é **201**.
4. Ligue o cronômetro e abra o [carrinho](/carrinho): o jogo **já está lá**.
5. Aplique o cupom, confira a conta e pare o cronômetro.

Aqui você digitou o pedido à mão, e isso também leva tempo. Num teste automatizado, quem envia é o programa, em menos de um segundo. Por isso o cronômetro só começa no passo 4.

**3ª rodada: mais testes, sem repetir o caminho**

Continue no mesmo carrinho. Antes de cada teste, clique em **Remover** ao lado do cupom anterior, se houver um.

| Teste                            | Prepare pela API                                                | Na tela, aplique | O que você espera? |
| -------------------------------- | --------------------------------------------------------------- | ---------------- | ------------------ |
| Compra abaixo do mínimo do cupom | Nada, o carrinho já serve                                       | `MENOS20`        | ?                  |
| Compra acima do mínimo do cupom  | Mais um jogo: `{ "jogo_id": 5 }`. Depois, recarregue o carrinho | `MENOS20`        | ?                  |

Decida o que espera **antes** de aplicar. A regra está em [Carrinho e compra](/docs/05-carrinho-e-compra).

<details>
<summary>Missão 5, o que deve acontecer</summary>

- **BEMVINDO10, nas duas rodadas:** R$ 79,90 menos R$ 7,99, total de **R$ 71,91**. O resultado é o mesmo; só o caminho mudou.
- **MENOS20 abaixo do mínimo:** recusado, porque R$ 79,90 é menos que R$ 100,00.
- **MENOS20 acima do mínimo:** com a Cidadela Sombria, o subtotal é R$ 209,80. Com R$ 20,00 de desconto, o total é **R$ 189,80**.

</details>

<details>
<summary>Deu 409 ou 422 no Swagger?</summary>

- **409:** o jogo já está no carrinho. Pode seguir para o próximo passo.
- **422:** o texto da caixa não ficou igual ao do passo. Apague tudo e escreva só aquilo.

</details>

### O que isso muda no seu dia

Imagine **20 testes** parecidos com esses:

| Como você prepara                        | Cada teste  | Os 20 testes           |
| ---------------------------------------- | ----------- | ---------------------- |
| Tudo pela tela                           | 1 minuto    | **20 minutos**         |
| O caminho pela API, só o teste pela tela | 20 segundos | **menos de 7 minutos** |

_Os tempos são um exemplo: troque pelos que você anotou._

E isso é só uma parte do sistema. Além de rápido, o teste fica mais **confiável**: se a busca de jogos quebrar, o teste do cupom continua funcionando, e só falha quando o problema é mesmo no cupom.

> **Não pule a tela sempre.** Comprar pela tela também precisa ser testado, só que em testes próprios, e não repetido em cada um dos 20. O que você está testando, faça pela tela; o resto, pela API.

### Use o que aprendeu

Entre com o `rental_bug_user`, que tem bugs de aluguel, e repita a missão 4. Compare as datas e o status com o que você viu no `qa_user`, na tela **e** no Swagger: às vezes o bug só aparece em um dos dois. Desta vez não há resposta aqui: a regra está na página [Aluguel](/docs/06-aluguel), e o que você achar vira um reporte.

## 6. Derrube o site: os incidentes

Todo site cai um dia. O que separa um site bom de um ruim é **o que ele faz quando isso acontece**: avisa a pessoa? Perde o carrinho? Volta sozinho?

Para testar isso, você precisaria esperar o servidor cair. No GameBug, você derruba quando quiser, pelo Swagger. É um **incidente**, e só atinge o seu login.

> A queda em si não é bug: foi você que pediu. O bug seria o site **reagir mal** a ela.

### Missão 6: tire o site do ar

De novo com o `qa_user`, para ver o jeito certo.

1. Compre o jogo [Vale dos Ecos](/jogos/vale-dos-ecos) e abra o carrinho.
2. Em outra aba da mesma janela, abra o [Swagger](/api/docs). Em **Ferramentas de teste**, clique em **Dispara um incidente agora** (`POST /api/test/incident`) e em **Try it out**.
3. Na caixa de texto, escreva `{ "tipo": "fora_do_ar", "segundos": 60 }` e clique em **Execute**. O status é **201**: o incidente foi criado, e você tem um minuto.
4. Volte à aba do carrinho e clique em **Jogos**, no topo.
5. Observe até o site voltar, sem clicar em nada.
6. Quando voltar, abra o carrinho.

Enquanto espera, responda: a mensagem explica o que houve? Diz o que vai acontecer? E o seu carrinho, será que sobreviveu?

<details>
<summary>Missão 6, o que deve acontecer</summary>

- Um aviso cobre a página: "O GameBug está fora do ar", com uma contagem para tentar de novo.
- O site **volta sozinho**, com a mensagem "Conexão restabelecida.".
- O carrinho **continua com o Vale dos Ecos**.

Se você usar o Swagger durante a queda, em **Ver o carrinho** (`GET /api/cart`), a resposta é **503**: a família 500, um problema do servidor que quem está usando não tem como resolver.

</details>

### Teste os outros incidentes

Um de cada vez, sempre com o carrinho aberto. Se aparecer **409**, ainda há um incidente em andamento: espere acabar, ou encerre com **Encerra o incidente atual** (`DELETE /api/test/incident`).

| O que escrever na caixa                                          | O que fazer no site                             | O que observar                                                        |
| ---------------------------------------------------------------- | ----------------------------------------------- | --------------------------------------------------------------------- |
| `{ "tipo": "lentidao", "atraso_ms": 7000, "segundos": 60 }`      | Aplicar o cupom `BEMVINDO10`                    | O botão mostra que está trabalhando? O site avisa que está demorando? |
| `{ "tipo": "manutencao", "aviso_segundos": 30, "segundos": 20 }` | Esperar a contagem acabar e clicar em **Jogos** | O site avisa **antes** de parar? E depois, volta sozinho?             |

<details>
<summary>O que deve acontecer em cada um</summary>

- **Lentidão:** o botão muda para "Aplicando...". Depois de 5 segundos aparece "Isso está demorando mais que o normal.", e no fim o cupom entra.
- **Manutenção:** uma faixa no topo conta os segundos até começar, e chega um aviso no sino. Quando você clica em **Jogos** durante a manutenção, um aviso cobre a página; no fim, ele some sozinho.

</details>

### Agora com bugs

Entre com o `resilience_bug_user`, que tem bugs nessa área, e repita a missão 6 e os outros incidentes. Compare com o que você viu no `qa_user`: o aviso, a volta e o carrinho. De novo, sem resposta aqui. A regra está em [Notificações e incidentes](/docs/09-notificacoes-e-incidentes).

## 7. "Aqui funciona": a seed

Esta cena acontece toda semana em qualquer equipe:

> **Você:** achei um bug, a lista de jogos está estranha.
>
> **Dev:** abri aqui e está normal. Não consegui reproduzir.

O bug existe, mas só aparece em **certas condições**. Se você não disser quais, ninguém consegue ver o que você viu, e o bug não é corrigido.

O `chaos_user` serve para treinar isso. A cada login ele recebe **5 bugs sorteados**. Você acha um, sai, entra de novo, e ele sumiu: foi feito outro sorteio.

### O que é a seed

A **seed** é um código que **repete o sorteio**. Se você já jogou Minecraft, é a mesma ideia: quem digita a mesma seed recebe o mesmo mundo. Aqui, quem digita a mesma seed recebe os **mesmos bugs**.

### Missão 7: faça o bug voltar

Olhe só uma coisa: a página **Jogos**.

1. Na página [Entrar](/login), escreva `chaos_user` e a senha de sempre. Abra **Opções de teste**, preencha **Seed** com `treino-339` e entre.
2. Abra **Jogos** e anote o que está estranho na lista.
3. Saia e entre de novo, com a **mesma** seed. Olhe a lista.
4. Saia e entre com **outra** seed: `treino-480`. Olhe a lista.

<details>
<summary>Missão 7, o que deve acontecer</summary>

- **Passo 3:** o problema que você anotou está lá de novo.
- **Passo 4:** ele sumiu, porque o sorteio é outro.

Foi isso que o dev da conversa viu: a lista normal. Com a seed `treino-339` no reporte, ele veria o mesmo que você.

Quer um desafio? A lista da `treino-480` também tem um problema, só que diferente e mais escondido.

</details>

### No dia a dia

**Um reporte que ninguém consegue repetir:** "a lista de jogos está estranha".

**Um reporte que qualquer pessoa repete:** "com o `chaos_user`, seed `treino-339`, abra Jogos e veja...".

Num site de verdade, não há um campo de seed na tela de login. O que você anota são as condições em que o bug apareceu, e a ideia é a mesma:

| No GameBug       | No trabalho, você anota                                                         |
| ---------------- | ------------------------------------------------------------------------------- |
| Usuário e seed   | A conta usada e o que ela tem de especial: plano, permissões, itens no carrinho |
| Site ou app      | O navegador ou o aparelho, e a versão                                           |
| Relógio de teste | O dia e a hora em que aconteceu                                                 |

A palavra seed também aparece na automação: ferramentas que criam nomes, preços e endereços ao acaso para os testes costumam aceitar uma. Quando um teste falha, você usa a mesma seed para receber os mesmos dados e investigar.

### Para saber mais

- **Entrou sem seed e achou um bug?** O site criou uma para você. No Swagger, ela aparece em **Usuário e sessão atuais** (`GET /api/auth/me`), no campo `seed`.
- **O site caiu sozinho?** O `chaos_user` também recebe incidentes de surpresa, alguns minutos depois do login. Para desligar, use no Swagger **Cancela as surpresas agendadas** (`DELETE /api/test/incident/surpresas`).

## 8. No celular: o app Android

> **Esta parte não é obrigatória.** O GameBug foi pensado para testar **sites**. O app existe para quem precisa, ou quer, treinar testes de **aplicativo**. Se não é o seu caso, ou se você não tem como rodar o app, vá direto para "Agora é com você", no fim da página: o seu treino está completo sem ela.

Se você quer testar o app, precisa de um celular Android simulado no computador, o **emulador**. O app usa o mesmo servidor do site, com os mesmos usuários e a mesma senha.

Para preparar, siga a parte **App Android** do README do projeto, que ensina a criar o emulador e a conseguir o app. Ao abrir, confira o endereço do servidor: dentro do emulador, o seu computador é `http://10.0.2.2:8180`.

As missões 1 a 3 também funcionam no app. Mas o que vale treinar aqui é o que **só acontece num celular**.

### Missão 8: atrapalhe o app

Quem usa um celular é interrompido o tempo todo. O app precisa aguentar. Entre com o `qa_user` e coloque um jogo no carrinho.

| Atrapalhe               | Como fazer no emulador                                                                        | O que observar                  |
| ----------------------- | --------------------------------------------------------------------------------------------- | ------------------------------- |
| Saia no meio            | No carrinho, toque no botão de início do Android. Depois, abra o app de novo                  | O carrinho continua igual?      |
| Gire o aparelho         | Toque em "Finalizar compra", preencha o nome completo e gire pela barra lateral do emulador   | O que você digitou continua lá? |
| Use o Voltar do Android | No pagamento, com o teclado fechado, volte pelo gesto ou botão do aparelho, e não pelo do app | Para onde ele vai?              |
| Corte a internet        | Puxe o painel do topo e ligue o modo avião. Depois, desligue                                  | O app avisa? E volta sozinho?   |

<details>
<summary>Missão 8, o que deve acontecer</summary>

- **Sair e voltar:** o carrinho está igual.
- **Girar:** o que você digitou continua lá.
- **Voltar:** abre o carrinho, sem fechar o app.
- **Sem internet:** aparece a faixa "Sem conexão com a internet." no topo, e a tela continua lá. Quando a conexão volta, a faixa some.

</details>

### Agora com bugs, no app

Repita a missão 8 com o `checkout_bug_user` e depois com o `resilience_bug_user`. Eles têm bugs que **só existem no app**: no site, você não os encontraria. No reporte, escreva sempre se foi no site ou no app, porque até a mesma seed sorteia bugs diferentes em cada um.

## Agora é com você

Você já tem o método e as ferramentas. O que falta é caçar **sem roteiro**.

1. Escolha uma área e leia a regra dela na documentação.
2. Entre com o usuário dela: `checkout_bug_user` na compra, `rental_bug_user` no aluguel, `subscription_bug_user` na assinatura. Um bom começo é a compra, com a regra em [Carrinho e compra](/docs/05-carrinho-e-compra).
3. Compare com o `qa_user` e escreva um reporte para cada bug.

O `tutorial_user` pode descansar: ele só serve para esta página.

Quando quiser ir além:

- [Guia de teste](/docs/90-guia-de-teste): todos os usuários e atalhos, para consultar.
- [Carta da Bugs S.A.](/docs/comece-aqui): o desafio completo. Você é contratado para dizer se o GameBug pode ir para produção.
