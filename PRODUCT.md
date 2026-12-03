# Product

<!-- impeccable:product-schema 1 -->

> Registro do produto para trabalhos de design. Os itens marcados com **(confirmado)** foram respondidos pelo dono do
> projeto em 2026-12-03; o restante vem dos documentos do próprio repositório, citados ao lado. Decisões em aberto
> estão marcadas como **(em aberto)** e não devem ser preenchidas por suposição.

## Platform

web

## Users

**Principal (confirmado):** a comunidade e quem organiza. São as pessoas que criam e conduzem torneios, as lojas
parceiras, os Judges, os streamers, os espectadores e os capitães de bandos e ligas. Quando duas necessidades
disputam a mesma tela, é esse público que as decisões favorecem primeiro.

Situação típica: dia de torneio. O organizador cria o torneio, distribui o convite, acompanha as mesas pelo lobby,
resolve chamados com os Judges e divulga o resultado. O streamer assiste às mesas vendo as mãos, com atraso. O
espectador abre uma partida ao vivo pelo link.

**Também atendidos:** jogadores de One Piece Card Game que treinam contra o bot, jogam online (casual e ranqueada) e
montam decks, e quem está aprendendo o jogo pelo tutorial. O público hoje é brasileiro (`docs/apoio/README.md`).

Os perfis de conta são Player, Streamer, Organizador, Admin e Dev (README, "Perfis").

## Product Purpose

O GumGum Fight é um simulador de One Piece Card Game que roda no navegador, feito por fã. Existe para que a
comunidade jogue, assista e organize o jogo sem depender das cartas físicas nem de um programa instalado.

Sucesso é a comunidade conseguir fazer o ciclo inteiro dentro do site: aprender, montar o deck, treinar, jogar
online, disputar e organizar torneios, assistir e rever as partidas.

## Positioning

**Tudo num lugar só (confirmado).** Regras automáticas, ranqueada, torneios, modo espectador, replays com análise da
partida, estatísticas do meta e modos como Selado, Draft e Yonko ficam no mesmo site e conversam entre si: o torneio
usa a mesa, a mesa gera o replay, o replay alimenta as estatísticas e a análise.

Rodar no navegador e no celular, ser feito para o Brasil e ser gratuito são fatos do produto (veja abaixo), mas não
são o diferencial central.

## Operating Context

- **Aparelhos:** celular primeiro, incluindo o Safari do iPhone, e desktop. O site instala como app (PWA) e manda
  notificações pelo Web Push (`docs/roadmap.md`, regra 9; README, "No celular").
- **Dia de torneio:** suíço com top cut e eliminação simples, melhor de 3 e de 5, torneio privado e torneio com
  ingresso. O lobby tem chat, filtro de mesas e chamados de Judge. Não há desfazer: jogada feita não volta, e o Judge
  decide o desfecho (README, "Torneios").
- **Transmissão:** o Streamer vê as mãos com o atraso escolhido e troca a logo do playmat; quem decide liberar as
  mãos é o organizador (README, "Modo espectador").
- **Comunidade:** Discord, grupos de WhatsApp das lojas e Instagram. O Torneio da Tripulação é mensal, aberto e
  gratuito. A página do torneio gera o kit de divulgação (`docs/apoio`, `marketing/instagram/planejamento.md`).
- **Bandos e liga:** times de jogadores, liga por pontos, torneio da semana e liga de loja (README, "Bandos e liga
  por pontos").
- **Apoio:** doação avulsa pelo Pix ("Doe um Cafezim") e apoio mensal na Apoia.se em três planos: Grumete, Capitão e
  Almirante (`docs/apoio/README.md`).
- **Parceiros:** lojas patrocinam o prêmio do torneio e aparecem na faixa "Lojas parceiras"; há uma API para apps de
  parceiros e replay embutido por iframe (`docs/apoio/proposta-lojas.md`; README, "API para parceiros").

## Capabilities and Constraints

**O que existe hoje** (README):

- Partidas contra o bot, multiplayer online (salas privadas, fila casual e ranqueada com bounty) e modo espectador.
- Torneios, bandos e liga por pontos.
- Construtor de decks com formatos, versões, sugestões pelas estatísticas e mão de teste.
- Selado, Pack Rush, Draft, Draft Cubo, All Blue e Yonko (mesa de 4).
- Replays com análise da partida, estatísticas, perfil público e meta global.
- Tutorial, sandbox de regras e desafio do dia.
- Interface em seis idiomas: pt-BR, en, es, ja, fr e de.

**Restrições que todo trabalho preserva** (`docs/roadmap.md`, "Regras para todo item"):

- O servidor é a autoridade: o navegador nunca decide resultado, sorteio, embaralhamento nem recompensa.
- Nenhuma informação escondida vaza: mão, deck e Vida virada só chegam a quem pode vê-las, inclusive no espectador,
  no replay e nas análises.
- Todo texto novo entra nos seis idiomas. Nomes de cartas e termos do jogo (DON!!, Blocker, Rush, Counter, Trigger,
  K.O.) não se traduzem.
- Telas novas funcionam no celular e no desktop.
- Projeto de fã: nada de material da Bandai, da Toei ou da Shueisha fora das imagens das cartas que o projeto já
  usa. Cosméticos e artes geradas são originais.
- Jogar, montar decks e entrar em torneios é grátis. Nenhum plano de apoio dá vantagem dentro da partida
  (`docs/apoio/README.md`).
- Não há servidor de homologação: o merge na `main` publica em produção.

**Em aberto:**

- Público fora do Brasil: os idiomas existem, mas o apoio internacional (Ko-fi) está desligado até haver esse público.

## Brand Commitments

- **Voz de pirata informal (confirmado).** Texto informal com o vocabulário do tema: Grumete, Capitão, Almirante,
  bounty, tripulação, "Doe um Cafezim".
- **pt-BR como origem (confirmado).** O texto nasce em português do Brasil; os outros cinco idiomas são traduções.
- **Aviso de projeto de fã:** "Projeto de fã, sem fins lucrativos e sem vínculo com Bandai, Toei Animation ou
  Shueisha" (README, "Aviso").
- **Nome, logo e ícones (em aberto):** o nome GumGum Fight e a marca em `apps/web/public/brand/` existem e estão em
  uso, mas não foram marcados como compromisso. Um trabalho que queira mexer neles pergunta antes.

## Evidence on Hand

- Telas reais do app: `docs/screenshots/` e `docs/mockups/`.
- Marca: `apps/web/public/brand/` (logo para fundo claro e escuro, ícones) e `apps/web/public/icons/`.
- Kit de Instagram com posts, stories e Reels gravados no app de verdade: `marketing/instagram/`.
- Textos de apoio, proposta para lojas e regulamento do Torneio da Tripulação: `docs/apoio/`.
- Regras oficiais resumidas e catálogo de interações: `docs/rules/`.
- Arte original dos boosters dos modos próprios: `apps/web/art/boosters/`.

**Não existe no repositório, e não deve ser inventado:**

- Números de público. A proposta para lojas tem os campos em branco, para preencher com o que as telas mostram no mês.
- Depoimentos de jogadores, de lojas ou de organizadores.
- Prêmios: só se anuncia prêmio com o patrocínio da loja confirmado.

## Product Principles

1. **Quem organiza e acompanha vem primeiro.** Quando o jogador, o organizador e o espectador pedem coisas
   diferentes da mesma tela, o desenho serve primeiro a quem conduz e acompanha o evento.
2. **Tudo num lugar só.** Uma função nova se liga ao que já existe (mesa, torneio, replay, estatísticas) em vez de
   mandar a pessoa para outro lugar.
3. **O jogo é justo e ninguém espia.** O servidor decide, e a informação escondida fica escondida, inclusive de quem
   assiste.
4. **De graça, sem vantagem paga.** O apoio libera conforto e estatísticas, nunca vantagem na partida.
5. **Fala como a tripulação.** Português do Brasil primeiro, informal, com o vocabulário de pirata, e os termos do
   jogo como o jogador os conhece.

## Accessibility & Inclusion

- **Animações:** o jogador escolhe entre completas, suaves e desligadas (`settings.animations`, em
  `apps/web/src/settings.tsx`). Toda animação nova obedece a essa opção; desligadas, nada se move. É regra do dono do
  projeto.
- **Tema:** claro, escuro ou o do aparelho.
- **Celular primeiro,** incluindo o Safari do iPhone.
- **Planejado, ainda não feito** (`docs/roadmap.md`, item G1): modo para daltonismo (as cores das cartas são centrais
  no jogo, então cada cor ganha também um símbolo ou padrão), escala de fonte e navegação por teclado fora da partida.
- **Padrão formal (em aberto):** nenhum padrão, como o WCAG, foi estabelecido.
