# Etapa 11: app Android (design)

Base: design geral (`2026-11-28-site-jogos-qa-design.md`), principalmente o "Leia antes de tudo" e as seções 6, 7 e 12. As etapas 0 a 9 e o polimento já estão na `main`. A Etapa 10 (placar) continua reservada para o futuro.

> **Para o construtor:** o GameBug é um ambiente de treino de QA. O app é **mais um alvo de teste**, agora para **automação mobile**. Valem todas as regras do `CLAUDE.md`: bugs intencionais, `qa_user` como verdade, nenhuma suíte de teste do produto neste repositório e **toda alteração local, nunca global**.

## 1. Intenção

O Matheus quer treinar **automação de testes mobile** no GameBug, além de web e API. No trabalho ele não consegue praticar isso, e uma tentativa anterior de automação Android não foi para frente. O app também entra no portfólio, ao lado do site.

O app **aproveita tudo o que já existe**: a mesma API, os mesmos usuários (`qa_user`, os usuários fixos com bugs, `chaos_user`, `unstable_user`), a seed, o relógio de teste, os incidentes, as notificações e a documentação oficial. Só as telas são novas.

**Sucesso:** o Matheus instala o `.apk` num emulador Android e entra com `qa_user`, e tudo funciona conforme a documentação oficial. Entrando com `checkout_bug_user`, os bugs de compra aparecem no app do mesmo jeito que no site. Ele consegue automatizar o app com a ferramenta que escolher (Appium, Maestro etc.), e alguns bugs **só existem no celular**.

## 2. Decisões do Matheus

- **Só Android.** Ele não trabalha com iOS, e testar no iPhone exigiria um Mac.
- **No mesmo projeto:** o app entra como `apps/mobile` no monorepo, aproveitando a API e o `packages/shared`.
- **Tecnologia a critério do Claude.** O Claude escolheu **React Native** (seção 4).
- Mesmas áreas do site, bugs exclusivos de celular, identificadores de automação em algumas telas e não em outras, `.apk` gerado pelo projeto e ferramenta de teste livre. Tudo isso foi proposto pelo Claude e aprovado pelo Matheus.

## 3. Objetivos, não objetivos e antiobjetivos

### Objetivos
1. App Android nativo com as áreas do site (seção 6).
2. Mesmo comportamento correto do site para o `qa_user`, descrito na documentação oficial.
3. Bugs do servidor aparecendo no app automaticamente, mais bugs exclusivos do celular (seção 8).
4. Política de identificadores por tela, como no site (seção 7).
5. `.apk` gerado sem instalar nada no sistema do Matheus (seção 10).
6. Guia de teste atualizado com a parte mobile (seção 11).

### Não objetivos
- iOS (o código não deve impedir que ele entre um dia, mas nada é feito para ele agora).
- Publicar na Google Play.
- Push notification de verdade pelo Firebase (FCM). As notificações chegam com o app aberto, pelo mesmo canal em tempo real do site (seção 6.7).
- Painel admin no app. O admin continua só no site.
- Suíte de testes do app (Appium, Maestro, Espresso) neste repositório. Esse é o exercício do Matheus.

### Antiobjetivos
- **Mudar o comportamento do site ou da API para quem já usa.** Toda mudança na API para o app é **aditiva**, o site continua idêntico, e as suítes do Matheus para web e API não podem quebrar.
- **Bug do app vazando para o `qa_user`.**
- **Gabarito visível no app:** nenhum código de bug no `.apk`, no armazenamento local ou nos logs.
- **Exigir instalação global** para gerar o `.apk` (seção 10).
- **App "embrulhando" o site** (WebView). As telas precisam ser nativas, senão o treino de mobile perde o sentido.

## 4. Abordagens consideradas

| Abordagem | Prós | Contras |
|--|--------|--------|
| **React Native (Expo, com prebuild)** ✅ escolhida | Telas nativas de verdade, que Appium, Maestro e UIAutomator enxergam; mesma linguagem do projeto (TypeScript); reaproveita `packages/shared` (tipos, schemas Zod, textos); deixa o iOS possível no futuro | Telas refeitas com componentes nativos; build Android pesado (resolvido na seção 10) |
| Kotlin (Android nativo puro) | O mais "raiz"; permite testar com Espresso | Outra linguagem, sem reaproveitar nada do projeto |
| Capacitor/WebView (o site dentro de um app) | O mais rápido de fazer | Por dentro continua sendo web; treina pouco do que é mobile (contraria a intenção) |

## 5. Organização no monorepo

- **`apps/mobile`**: o app React Native com Expo (TypeScript strict, mesmas regras de lint e formatação do workspace).
- **`packages/shared`**: o app importa daqui os tipos, os schemas e os textos. *(Escolha do Claude)* Se os textos em pt-BR do site ainda estiverem dentro de `apps/web`, a parte comum vai para `packages/shared`, sem mudar o que o site mostra.
- **Mesma API**, sem fork. O que o app precisar e ainda não existir entra como rota ou opção **nova** e documentada no Swagger.

## 6. Telas e comportamento

As áreas são as mesmas do site, com o comportamento descrito na documentação oficial (`docs/produto`). Onde o celular exigir algo diferente, a documentação ganha uma seção "No app", escrita **antes** do código, como sempre.

1. **Configuração do servidor** (primeira tela, também acessível depois): campo com o endereço da API, que por padrão aponta para o GameBug local do emulador (`http://10.0.2.2:8180`), botão "Testar conexão" e opção de apontar para um servidor publicado. *(Escolha do Claude: é o que permite usar o mesmo `.apk` localmente e no portfólio.)*
2. **Login e cadastro**, com a lista dos usuários de teste e a senha, como no site; recuperação de senha e confirmação de cadastro pela caixa de e-mail simulada (uma tela "Caixa de e-mail" no app).
3. **Catálogo**: busca, filtros (gênero com checkboxes, plataforma com seletor, faixa de preço com slider), ordenação, **rolagem infinita** e "puxar para atualizar".
4. **Detalhe do jogo**: galeria que se arrasta para os lados, avaliações e botões de comprar, alugar e "incluso no plano".
5. **Carrinho e checkout**: formulário com teclado numérico nos campos de cartão, CPF e CEP, seletor de data nativo para o aluguel e pagamento simulado.
6. **Aluguel, assinatura e biblioteca**, com as mesmas regras e usando o relógio de teste.
7. **Notificações e incidentes**: as notificações chegam com o app aberto, pelo mesmo canal em tempo real do site, e aparecem como aviso no topo e numa central. O app **pede permissão de notificação** do Android (13+) na primeira vez. Durante os incidentes, o app mostra o comportamento correto documentado (mensagem amigável, "tentar de novo", nada perdido).
8. **Perfil e lista de desejos**: perfil com troca de avatar (galeria ou câmera do emulador, com pedido de permissão) e lista de desejos reordenável **arrastando**.
9. Aviso fixo de ambiente de treino, como no site, na tela de login e em "Sobre".
10. Navegação com abas embaixo e botão "voltar" do Android funcionando corretamente em todas as telas.

**Componentes que precisam aparecer em algum lugar** (para treinar automação mobile): lista com rolagem infinita, "puxar para atualizar", galeria deslizante, arrastar para reordenar, deslizar para remover (no carrinho), bottom sheet (nos filtros), modal, toast/snackbar, seletor de data nativo, switch, teclado de tipos diferentes, diálogo de permissão do sistema e WebView em **uma** tela (os termos de uso), para treinar a troca entre contexto nativo e web. *(A WebView é escolha do Claude e é proposital: o caso híbrido é clássico em Appium.)*

## 7. Identificadores para automação

- Como no site: cada tela é classificada como **"com identificador"** ou **"sem nada"**. A classificação fica registrada no código e no gabarito do admin, nunca na documentação pública.
- Nas telas "com identificador", os elementos têm `testID`, que no Android vira `resource-id` e é usado por Appium e UIAutomator. O construtor confirma que o `resource-id` aparece no Appium Inspector ou no `uiautomator dump`.
- As telas "sem nada" continuam acessíveis: `accessibilityLabel` (o `content-desc`) e textos visíveis corretos. O treino aqui é localizar por texto ou acessibilidade, e não deixar a tela impossível de testar.
- *(Escolha do Claude)* Proposta inicial: login, carrinho e checkout com identificador; catálogo, detalhe e biblioteca sem nada. O construtor equilibra as demais.

## 8. Bugs

### 8.1 Bugs que já existem
- **Bugs do servidor** (cálculo, regra, status da API, intermitentes, lentidão) aparecem no app **automaticamente**, porque ele usa a mesma API. Nada a fazer além de o app exibir os dados como o servidor manda.
- **Bugs de interface do site** (`frontend: true`) **não** viram bugs do app automaticamente: eles são do navegador. *(Escolha do Claude)* O construtor avalia cada um. Quando fizer sentido no celular (ex.: imagem trocada, texto cortado), cria um bug equivalente **novo** para o app, com código e sintoma próprios.

### 8.2 Plataforma do bug
- *(Escolha do Claude)* O catálogo ganha a informação de **plataforma** de cada bug de interface: `web`, `mobile` ou ambos. Os bugs de servidor valem para os dois.
- O `chaos_user` sorteia, como sempre, do catálogo inteiro. Um bug de interface só do site, sorteado numa sessão do app, simplesmente não aparece no app. Isso é esperado e o gabarito do admin mostra a plataforma de cada bug.
- O mesmo esconderijo do site vale para o app: os tokens opacos de `GET /api/session/flags`. Nenhum código de bug no `.apk`, no AsyncStorage ou em logs.

### 8.3 Bugs exclusivos do celular
Meta de **cerca de 10**, nos pacotes e usuários fixos que fizerem sentido e disponíveis para o `chaos_user`. Proposta *(escolha do Claude; o construtor ajusta)*:

- girar a tela no checkout apaga o formulário;
- o teclado cobre o botão "Finalizar compra" e não dá para rolar;
- o app perde o carrinho ao voltar do segundo plano;
- o botão "voltar" do Android no checkout sai do app em vez de voltar ao carrinho;
- "puxar para atualizar" duplica itens na lista;
- a rolagem infinita para de carregar depois da segunda página;
- negar a permissão de notificação trava a tela de notificações;
- sem internet (modo avião), o app mostra tela branca em vez do aviso;
- o gesto de deslizar para remover remove o item errado;
- o toque duplo rápido em "Comprar" cria dois pedidos.

Cada bug segue o padrão do `bugs/README.md`: definido no catálogo, ativado só pelo motor de bugs, reproduzível pela seed e com teste interno que prova que ele aparece quando está ativo e some quando não está.

## 9. Ajustes na API (aditivos)

- **Renovação de sessão no app.** Hoje o token de renovação viaja só no cookie `gb_refresh`. O app precisa poder recebê-lo e enviá-lo **no corpo** da requisição, guardando-o no armazenamento seguro do Android (`expo-secure-store`). *(Escolha do Claude)* O app se identifica (ex.: cabeçalho `X-GameBug-Client: mobile`), e então o login e o `refresh` devolvem os tokens no corpo, com as mesmas regras de duração, rotação, inatividade e logout. O comportamento por cookie do site continua **idêntico**.
- **Registro da plataforma na sessão:** cada sessão grava se veio do site ou do app (para o gabarito do admin e para a seção 8.2).
- Qualquer outro ajuste segue a mesma regra: aditivo, no Swagger e coberto por teste interno. O `openapi.json` é atualizado.

## 10. Gerar o `.apk` sem nada global

- O build Android exige Java e o Android SDK. Pela regra 7 do `CLAUDE.md`, **nada disso é instalado no sistema**. *(Escolha do Claude)* O `.apk` é gerado **dentro de um container Docker** com o SDK, num comando do projeto (ex.: `pnpm mobile:apk`), e sai em `apps/mobile/dist/gamebug.apk`.
- O CI do GitLab ganha um job que gera o mesmo `.apk` como artefato, para baixar.
- Build de **debug** (sem assinatura da Play Store). Sobre a chave de assinatura, o construtor documenta a escolha; nenhum segredo entra no repositório.
- **Emulador:** é o Android Studio na máquina do Matheus, e a instalação é dele. O construtor **não** instala nada; ele documenta o passo a passo (instalar o Android Studio, criar um emulador com Android 13 ou mais e instalar o `.apk` com `adb install` ou arrastando o arquivo).
- Para desenvolver, o construtor pode usar o Expo dev server, sempre com dependências locais do workspace.

### 10.1 Tudo o que precisar ser instalado na máquina é informado ao Matheus (pedido do Matheus)

- O construtor **nunca** instala nada na máquina por conta própria. Antes de qualquer passo que dependa de algo que não está no projeto, ele **para e informa** ao Matheus:
  - o que é e para que serve;
  - a versão mínima;
  - como instalar (link oficial e passos);
  - como conferir que funcionou (ex.: `adb --version`).

  Depois disso, ele espera a confirmação do Matheus para continuar.
- No começo da subetapa 11.1, o construtor entrega uma **lista de pré-requisitos** e grava a mesma lista no `README.md`, na parte do app. A previsão de hoje:

| O quê | Para quê | Necessário para |
|--|--------|------|
| Docker (já usado no projeto) | Gerar o `.apk` dentro de um container | Gerar o `.apk` |
| Node 22 com Corepack (já usado no projeto) | Rodar o workspace e o Expo | Desenvolver o app |
| **Android Studio** (com Android SDK, `adb` e Emulator) | Criar e rodar o emulador Android 13+ e instalar o `.apk` | Usar e testar o app |
| **Virtualização ativada na BIOS** (Intel VT-x ou AMD-V; no Windows, também o Windows Hypervisor Platform) | Fazer o emulador rodar com velocidade aceitável | Usar o emulador |

- Java (JDK) e Android SDK para **build não** entram na lista, porque o build roda no Docker. Se em algum momento isso não for possível, o construtor informa antes, conforme a regra acima.
- As ferramentas de teste (Appium, Maestro etc.) **não** são instaladas pelo construtor. Elas fazem parte do exercício do Matheus, e o guia de teste só indica as opções.

## 11. Documentação

- `docs/produto`: seções "No app" onde o celular muda algo (permissões, gestos, segundo plano, sem internet), escritas antes do código.
- `docs/produto/90-guia-de-teste.md`: parte mobile, com como instalar, como apontar para o servidor, usuários e seeds (iguais) e dicas de ferramentas (Appium, Maestro, UIAutomator), sem entregar bugs.
- `docs/qa/requisitos-gamebug.md`: requisitos do app.
- `README.md`: o app na lista de partes do projeto e o comando para gerar o `.apk`.
- Gabarito (admin e `bugs/README.md`): bugs mobile, plataforma de cada bug e classificação de identificadores por tela.

## 12. Subetapas

O app é grande, então segue a regra de construir uma área de cada vez. Cada subetapa termina com o `qa_user` funcionando 100% no app conforme a documentação, os bugs da parte reproduzíveis, o `.apk` gerado e o site e a API sem regressão. A próxima só começa com a aprovação do Matheus.

| # | Subetapa | O que entra |
|--|--------|--------------------------|
| 11.1 | **Fundação mobile** | `apps/mobile`, build do `.apk` em Docker e no CI, tela de servidor, navegação, aviso de treino, ajuste de tokens no corpo, plataforma na sessão, plataforma no catálogo de bugs, login, cadastro, caixa de e-mail e recuperação de senha |
| 11.2 | **Catálogo e compra** | Catálogo, detalhe, carrinho e checkout, com os primeiros bugs mobile (teclado, girar, voltar, duplo toque, rolagem) |
| 11.3 | **Aluguel, assinatura e biblioteca** | As três formas de acesso e a biblioteca, usando o relógio |
| 11.4 | **Usuário, tempo real e resiliência** | Perfil, avatar (permissões), lista de desejos (arrastar), notificações (permissão), incidentes, modo avião, segundo plano, WebView dos termos e o restante dos bugs mobile |

Cada subetapa tem o próprio plano de implementação, feito a partir deste documento.

## 13. Deixado para o construtor

- Bibliotecas do app (navegação, estado, componentes), desde que sejam padrão de mercado e locais ao workspace.
- Visual do app, que deve lembrar o site.
- Lista final dos bugs mobile e em quais pacotes ou usuários entram.
- Imagem Docker do build Android e detalhes do job de CI.
- Como a plataforma do bug é guardada no catálogo, mantendo os bugs existentes intactos (nenhum muda de comportamento).
