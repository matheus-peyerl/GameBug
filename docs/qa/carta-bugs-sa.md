# Bugs S.A. — Contratação de QA para o GameBug

Olá,

É com satisfação que a Bugs S.A. contrata você como analista de QA do **GameBug**, nossa nova loja de jogos digitais.

O time de desenvolvimento diz que o site está pronto. Nós queremos acreditar, mas não vamos abrir as portas só com a palavra de quem construiu. Precisamos de alguém de fora do time que use o site como cliente, desconfie dele e nos diga a verdade. Essa pessoa é você.

Nesta carta contamos o que é o GameBug, como queremos que ele funcione e o que esperamos do seu trabalho. Não mandamos uma lista de testes: decidir o que testar, e em que ordem, é parte do que estamos contratando.

## O que é o GameBug

O GameBug tem 40 jogos. O cliente pode comprar um jogo e ficar com ele para sempre, alugar por alguns dias ou assinar um plano mensal. Tudo o que ele tem fica na biblioteca, de onde ele joga. Atendemos pelo site, no computador e no celular, e também por um aplicativo Android.

Ainda não existe nenhum teste feito. Você começa do zero.

## Como queremos que funcione

### A entrada na loja

Qualquer pessoa pode olhar o catálogo sem se identificar. Para comprar, alugar ou ver a própria conta, precisa entrar e, depois disso, voltar para a página em que queria estar.

Quem cria uma conta só entra depois de confirmar o e-mail, com um código que vale 24 horas. A senha tem de 8 a 64 caracteres, com pelo menos uma letra e um número. Quem esquece a senha recebe outro código, que vale 15 minutos. Trocada a senha, a antiga para de funcionar e quem estava conectado naquela conta é desconectado.

Levamos segurança a sério. Se o login falhar, o site não pode contar se o errado foi o usuário ou a senha. A sessão termina depois de 30 minutos sem uso e nunca passa de 2 horas. E quem clica em “Sair” saiu de verdade.

### O catálogo

Queremos que o cliente ache o jogo sem esforço. A busca olha o nome e a descrição, e não se importa com acento nem com letra maiúscula: “acao” encontra “Ação”. Os filtros precisam obedecer ao que o cliente pediu. Se ele escolhe “até R$ 100,00”, um jogo de exatamente R$ 100,00 tem que aparecer. A lista mostra 12 jogos por vez, sem repetir nem pular nenhum.

O preço normal de um jogo não pode ser menor que R$ 19,90 nem maior que R$ 299,90. Quando há promoção, o cliente vê o preço novo e o antigo riscado. Quando a promoção acaba, o preço volta ao normal na mesma hora, em todos os lugares.

O cliente avalia cada jogo uma única vez, com nota de 1 a 5 e um comentário de até 500 caracteres. E quem escolheu esconder jogos para maiores de 18 anos não deve encontrá-los na página inicial, na lista nem na busca.

### O carrinho e os cupons

O carrinho aceita no máximo 10 jogos, sem repetição, e não deixa comprar de novo um jogo que o cliente já tem.

Trabalhamos com quatro cupons, e cada compra aceita um só:

- **BEMVINDO10** dá 10% de desconto.
- **MENOS20** tira R$ 20,00, desde que a parte da compra que aceita cupom some pelo menos R$ 100,00.
- **UMAVEZ** dá 15% e só pode ser usado uma vez por cliente. Se o pagamento não der certo, o cliente não perde o cupom.
- **VERAO2025** já venceu e deve ser recusado.

Cupom não vale para jogo em promoção nem para aluguel. Se o carrinho tem um jogo de R$ 100,00 sem promoção e outro em promoção, o BEMVINDO10 desconta R$ 10,00: só o primeiro conta.

### O pagamento

É aqui que menos toleramos erro. **O cliente paga exatamente o valor que viu na tela, uma vez só.** Se ele clicar duas vezes em “Pagar”, ou se a internet cair no meio, continua existindo um único pedido e uma única cobrança. Se o preço mudou enquanto ele preenchia os dados, o site avisa e mostra o novo total antes de cobrar.

No cartão, parcelamos em até 6 vezes sem juros, e nenhuma parcela pode ser menor que R$ 10,00. Uma compra de R$ 25,00, por exemplo, só pode ser feita em 1 ou 2 vezes. Quando a divisão não é exata, os centavos que sobram vão na primeira: R$ 100,00 em 3 vezes são R$ 33,34, R$ 33,33 e R$ 33,33. Se o cartão for recusado, o carrinho continua como estava.

No Pix, o cliente tem 30 minutos para pagar. Passado o prazo, o pedido expira. O jogo só é liberado depois do pagamento, nunca antes.

### O aluguel

Alugamos por 3, 7 ou 14 dias, com início hoje ou em até 30 dias. Não há outro período.

O dia do início conta. Quem aluga por 3 dias a partir do dia 5 joga nos dias 5, 6 e 7 e perde o acesso à meia-noite, na virada para o dia 8. Isso vale também na virada do mês e do ano, sempre pelo horário de Brasília, esteja o cliente onde estiver.

Dá para renovar antes de vencer, e os dias novos se somam ao vencimento atual: quem renova cedo não perde nada. Só não aceitamos que o aluguel vá além de 60 dias a partir de hoje. Depois de vencido, não se renova: aluga-se de novo.

Quem está alugando pode comprar o jogo pelo preço normal. O aluguel se encerra, sem reembolso, e o jogo passa a ser do cliente.

### A assinatura

Temos dois planos. O **Básico** custa R$ 29,90 por mês e dá acesso a 10 jogos. O **Premium** custa R$ 49,90 por mês e dá acesso a 20, incluindo os do Básico.

Quem nunca assinou pode testar por 7 dias sem pagar, uma única vez. A primeira cobrança vem quando o teste termina. Depois, cobramos todo mês no mesmo dia. Quem assinou no dia 31 paga no último dia dos meses mais curtos e volta ao dia 31 quando ele existir.

Sobre mudanças de plano e pagamento:

- **Do Básico para o Premium:** vale na hora, e o cliente paga só a diferença proporcional aos dias que faltam. Com 10 dias restantes num mês de 30, são R$ 6,67.
- **Do Premium para o Básico:** vale na próxima cobrança. Até lá, ele aproveita o Premium que já pagou.
- **Durante o teste grátis:** a troca vale na hora, nos dois sentidos, sem cobrança.
- **Cancelamento:** o cliente mantém o acesso até o fim do período e pode voltar atrás enquanto ele não terminar.
- **Cobrança recusada:** o acesso aos jogos do plano para, e o cliente tem 7 dias para resolver. Depois disso, a assinatura se encerra.

Em nenhum desses casos o cliente pode perder um jogo que comprou ou um aluguel em dia.

### A conta do cliente

Na biblioteca, o cliente encontra separado o que comprou, o que alugou e o que vem do plano, e só joga aquilo a que tem direito naquele momento.

No perfil, ele muda o nome, escreve uma apresentação de até 160 caracteres, troca a foto (PNG, JPEG ou WebP, de até 1 MB), escolhe quais avisos quer receber e consulta seu histórico. A lista de desejos guarda até 30 jogos, na ordem que ele preferir, e essa ordem não pode se perder. Quando ele compra um jogo da lista, o jogo sai dela.

### Os avisos e os dias ruins

O cliente é avisado, sem precisar recarregar a página, quando o pedido é confirmado, quando o aluguel ou o teste grátis está para acabar, quando a assinatura é cobrada ou recusada e quando há manutenção. Cada aviso chega uma vez. Ninguém gosta de receber o mesmo recado três vezes.

Sabemos que um dia o site vai cair, ficar lento ou perder a conexão. Quando isso acontecer, queremos uma mensagem clara, uma forma de tentar de novo e nada perdido: nem o que o cliente digitou, nem o carrinho, nem dinheiro. Se só o pagamento estiver fora, o resto da loja continua funcionando.

### O aplicativo Android

O aplicativo segue as mesmas regras do site. Além disso, esperamos que ele mantenha o cliente conectado enquanto a sessão valer, não perca o que foi preenchido quando a tela gira ou quando o cliente troca de aplicativo, avise quando estiver sem internet e continue útil para quem negar o uso da câmera ou das notificações.

### O que vale para tudo

- **Privacidade.** Um cliente nunca vê nem altera nada de outro.
- **Português claro.** Todas as telas e mensagens de erro ficam em português do Brasil, e os valores aparecem como R$ 1.234,56.
- **Para todos.** Deve ser possível usar o site só com o teclado, com leitor de tela e em um celular pequeno, de 360 px de largura.
- **Navegadores.** O site funciona nas versões atuais do Chrome, do Edge e do Firefox.

## O que esperamos de você

1. **Questione.** Se algo nesta carta estiver confuso, incompleto ou contraditório, aponte. É mais barato descobrir isso agora.
2. **Planeje e teste.** Transforme o que pedimos em casos de teste, pela tela e pela API, manuais ou automatizados. Comece por onde o prejuízo seria maior.
3. **Registre cada defeito.** Conte o que você fez, o que esperava, o que aconteceu e a gravidade, com uma evidência. Quem ler precisa conseguir repetir.
4. **Dê o seu parecer.** No fim, diga se o GameBug pode ou não ir para produção, e por quê.

Não meça seu trabalho pela quantidade de defeitos. O que queremos é saber em que podemos confiar. Também não esperamos que você conserte nada: isso é com o time de desenvolvimento.

Ficam fora deste contrato o painel administrativo interno, os testes de carga e os testes de invasão.

## Quando aceitamos lançar

Só abrimos a loja se tudo o que está nesta carta tiver sido testado e não restar nenhum defeito grave aberto. Grave, para nós, é o que faz alguém perder dinheiro, mostra dados de outra pessoa, libera jogo sem pagamento, impede uma compra ou quebra uma regra importante, como o preço ou a data de um aluguel. Defeitos menores podem ficar para depois, desde que estejam registrados, tenham um jeito de contornar e o time de produto concorde.

Se o seu parecer for “não”, a loja não abre.

## Para começar

O ambiente de testes roda no seu computador, em `http://127.0.0.1:8180`. Nada do que você fizer nele afeta clientes, e nenhum pagamento é real. Use só dados fictícios.

Entre com o usuário `qa_user` e a senha `gamebug123`. Nessa conta, o time garante que tudo funciona como pedimos: ela é a sua referência. As outras contas de teste, que usam a mesma senha, não têm essa garantia. Compare o que você vê nelas com o que vê na `qa_user`.

Consulte a nossa documentação sempre que precisar: tudo o que você precisa para os seus testes de API e para tirar dúvidas está lá.

- **As regras de cada área**, com todos os detalhes: a começar por `/docs/01-autenticacao`.
- **A API**, com todas as rotas, campos e respostas: `http://127.0.0.1:8180/api/docs`.
- **As outras contas, os cartões de teste e o jeito de adiantar o relógio:** `/docs/90-guia-de-teste`.

Você não precisa ler tudo antes de começar. Consulte conforme for testando.

Para a automação, a escolha é sua: use a sua ferramenta favorita. O que nos importa é o resultado, não a ferramenta.

Sabemos que você vem de outra empresa e que leva um tempo para se adaptar ao nosso jeito de trabalhar. Por isso, preparamos um tutorial: `/docs/tutorial`. Se quiser, comece por ele antes de partir para os testes. Ele não é obrigatório.

Contamos com o seu olhar crítico. Seja bem-vindo(a) à Bugs S.A. e bom trabalho!

Atenciosamente,

**Diretoria de Produto**
Bugs S.A.
