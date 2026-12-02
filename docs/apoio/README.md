# Apoio ao projeto

O GumGum Fight aceita doação avulsa pelo Pix ("Doe um Cafezim") e apoio mensal na **Apoia.se**, em três planos (cada um inclui os de baixo).
Nenhum plano dá vantagem dentro da partida: jogar, montar decks e entrar em torneios continua grátis para todo mundo.
Nada da Bandai, da Toei ou da Shueisha aparece em recompensas, banners ou divulgação.

A Apoia.se foi escolhida porque o público é brasileiro: aceita Pix, boleto e cartão, em reais, numa página em
português. O Ko-fi continua no código, desligado, para quando houver público de fora do Brasil (variável
`KOFI_WEBHOOK_TOKEN`).

## Planos

| Plano | Valor | O que libera |
|---|---|---|
| Grumete | R$ 5/mês | Libera o uso de cartas de arte alternativa (AA) nos decks; nome na lista de Apoiadores (se a pessoa quiser) e badge no Discord |
| Capitão | R$ 10/mês | Tudo do Grumete, Estatísticas Pro (ranqueada, torneios e filtro por faixa de recompensa) e detalhamento dos decks (taxa de vitória por carta e contra cada Líder, no modo "Detalhes" do construtor; a curva de custo continua livre) |
| Almirante | R$ 15/mês | Tudo do Capitão e participação no torneio mensal, premiado com o pote dos apoiadores (R$ 10 de cada apoio) |

Os planos antigos de R$ 30 (Capitão) e R$ 50 (Almirante) deixaram de existir, com os benefícios deles (organizar torneios
pela cota de apoiador, voto no roadmap, nome nos créditos, prioridade de inscrição e destaque na lista). Os ids dos planos
continuam os mesmos no banco; só o preço e o que cada um libera mudaram. Quem já tinha plano mantém o nível até o
vencimento e, na renovação, o plano passa a ser o do valor pago.

### Para onde vai o dinheiro de cada plano (taxa da Apoia.se: 13%)

| Plano | Líquido | Pote do torneio | Fica para o app |
|---|---|---|---|
| Grumete (R$ 5) | R$ 4,35 | – | R$ 4,35 |
| Capitão (R$ 10) | R$ 8,70 | – | R$ 8,70 |
| Almirante (R$ 15) | R$ 13,05 | R$ 10,00 | R$ 3,05 |

A tela de apoio deve mostrar essa divisão. O servidor e o domínio saem principalmente dos planos de R$ 5 e R$ 10.

Os valores ficam em `apps/server/src/support/tiers.ts`; os textos da tela, em `apps/web/src/i18n/support/`.

## Como o plano chega na conta (Apoia.se)

A Apoia.se tem uma API pública, mas não avisa o site quando alguém apoia (não tem webhook). Por isso é o site que
pergunta, pelo e-mail da conta Google, se a pessoa apoia a campanha e quanto pagou no mês:

```
GET https://api.apoia.se/backers/charges/<e-mail>
x-api-key: <APOIASE_API_KEY>
Authorization: Bearer <APOIASE_API_SECRET>
→ { "isBacker": true, "isPaidThisMonth": true, "thisMonthPaidValue": 30 }
```

- **Quando o site pergunta:** no login, quando a pessoa toca em "Já apoio: verificar" no "Apoiar o projeto" (no
  máximo uma vez a cada 30 segundos) e, a cada 6 horas, para quem já tem plano da Apoia.se (`APOIASE_SYNC`).
- **Qual plano:** o do valor pago no mês (R$ 5 Grumete, R$ 10 Capitão, R$ 15 Almirante; valores
  acima de um plano contam como esse plano).
- **Até quando:** até o dia 10 do mês seguinte, às 23:59 de Brasília. A folga cobre o cartão, que é cobrado no 1º
  dia útil, e o boleto, que leva até 3 dias para compensar. No começo do mês a API pode responder "não pago" sem que o
  apoio tenha parado; por isso uma resposta "não pago" não tira o plano. Quem cancela perde o plano sozinho no dia 10.
- **E-mail:** só e-mails confirmados pelo Google. Quem apoia na Apoia.se com outro e-mail recebe o plano à mão.
- **Registro:** cada mês pago aparece em Administração → Apoios recebidos.
- **Plano manual:** Pix mensal, parceria ou cortesia: o admin dá o plano em Administração → Perfis das contas → Apoio,
  com ou sem data de fim. Um plano manual maior não é rebaixado pela Apoia.se.

## Arquivos desta pasta

- [`textos-apoiase.md`](textos-apoiase.md): texto da campanha na Apoia.se, as 3 recompensas e a mensagem de agradecimento.
- [`regulamento-torneio-da-tripulacao.md`](regulamento-torneio-da-tripulacao.md): modelo do regulamento do torneio premiado do mês.
- [`proposta-lojas.md`](proposta-lojas.md): proposta para lojas patrocinadoras, com as regras dos banners.
- [`discord.md`](discord.md): como os planos viram cargos no Discord.

## Passo a passo (o que é feito à mão)

1. Criar uma **chave Pix aleatória** no banco (não use CPF nem telefone: a chave fica pública no site).
2. Criar a campanha **recorrente** na Apoia.se com as 3 recompensas de [`textos-apoiase.md`](textos-apoiase.md).
3. Pedir a **chave da API** na Central de Ajuda da Apoia.se (artigo "API Pública da APOIA.se"). Ela chega no e-mail
   principal da campanha: `APOIASE_API_KEY` e `APOIASE_API_SECRET`.
4. Preencher o `deploy.env` da produção e recarregar o pm2: seção 7 de
   [`deploy/HOSTINGER.md`](../../deploy/HOSTINGER.md).
5. Testar: apoiar com o próprio e-mail, entrar no site e tocar em "Já apoio: verificar". Conferir em Administração →
   Apoios recebidos.
6. No celular, abrir "Apoiar o projeto" e ler o QR do "Doe um Cafezim" com o app do banco.
7. Discord: seguir [`discord.md`](discord.md).
8. Lojas: mandar a [proposta](proposta-lojas.md), cadastrar a loja em Administração → Lojas parceiras e escolher a loja
   no formulário do torneio, na parte "Prêmio e loja" (só o admin vê).
9. Conferir com um contador: apoios recebidos por pessoa física (Carnê-Leão quando houver imposto; a Apoia.se emite
   informe dos repasses) e nota fiscal do patrocínio das lojas (o MEI resolve).

## Torneio premiado do mês

O Torneio da Tripulação é um torneio público comum, criado pelo admin com o prêmio e a loja patrocinadora na parte
"Prêmio e loja" do formulário. É aberto e gratuito para todos e decidido por habilidade, sem vantagem para nenhum plano:
a opção "Torneio do time" e a inscrição antecipada de 48 horas dos Almirantes deixaram de existir em dezembro de 2026
(os torneios antigos guardam o selo ⚓). Isso mantém o torneio fora da
exigência de autorização da Lei 5.768/71, que vale quando há pagamento para concorrer ao prêmio. O prêmio vem da loja
patrocinadora; sem patrocínio fechado, o torneio acontece com prêmio simbólico (destaque no site e cargo "Campeão do
mês" no Discord). Nunca anuncie uma box sem o patrocínio confirmado.

### Torneio mensal dos Almirantes

O torneio premiado com o pote dos apoiadores (código em `apps/server/src/support/pot.ts`; tela pública no "Apoiar o
projeto"; painel do admin em Administração → Apoios recebidos):

- **Pote do mês:** R$ 10 × apoiadores ativos do plano Almirante. O pote fica separado do caixa do app, e a tela de
  apoio mostra, por mês, quanto entrou (bruto e líquido), quanto foi pago e quanto acumulou.
- **Premiação pelo número de inscritos:** de 8 a 15, 1º e 2º lugares (60% / 40%); 16 ou mais, do 1º ao 4º lugar
  (50% / 30% / 15% / 5%).
- **Acúmulo limitado:** com menos de 8 inscritos o pote acumula, por um prazo que depende do torneio que começou o
  acúmulo: de 4 a 7 inscritos, acumula 1 mês e sai no mês seguinte; com menos de 4, acumula 2 meses e sai no terceiro.
  No mês do pagamento obrigatório, o pote sai com quem se inscrever (1º e 2º, 60% / 40%; com 1 inscrito, tudo para
  ele; sem inscritos, segue acumulando). Meses sem torneio ligado não contam no prazo.
- **Quem entra:** o admin liga um torneio ao mês (Administração → Apoios recebidos → Pote do torneio mensal); a inscrição
  desse torneio passa a ser só de Almirantes ativos (e admins). O que entra no pote vem dos apoios Almirante registrados
  em `supporter_payments` (um por conta e mês, por mês de Brasília); plano dado à mão não põe dinheiro no pote.
- **Pagamento:** com o torneio terminado, o admin escolhe quem ficou em cada colocação e registra o prêmio pago por Pix.
  O valor vem do plano do pote, não de digitação; só dá para pagar o que está no pote, e o que sobra (inclusive os
  centavos) acumula. A taxa de 13% é calculada só sobre os apoios da Apoia.se.
- **Atenção (jurídico e fiscal):** este torneio tem pagamento ligado ao prêmio, que é justamente o caso que a Lei 5.768/71
  cita para exigir autorização. Antes do primeiro pagamento, consultar um advogado (enquadramento e termos da Apoia.se
  sobre repasse) e um contador (tributação do prêmio).

