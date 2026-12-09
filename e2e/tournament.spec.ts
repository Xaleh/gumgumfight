// Torneio do começo ao fim pela tela: o organizador cria, dois jogadores se inscrevem pelo link de convite,
// a rodada abre, a partida é jogada na sala online do torneio, o resultado entra sozinho e o torneio termina
// com a classificação para os dois.

import { login } from './support/accounts';
import { openHome } from './support/app';
import { expect, test } from './support/fixtures';
import { label, t } from './support/i18n';
import { concede, expectResult, playToFirstTurn } from './support/online';
import { createTournament, inviteUrl, openLiveMatch, openLobbyChat, register, seatFirstRound } from './support/tournament';

test('torneio suíço: criar, inscrever, jogar a rodada e encerrar @iphone', async ({ page: organizer, newPlayer }) => {
  test.setTimeout(3 * 60_000);
  const ana = await newPlayer();
  const bia = await newPlayer();
  await login(organizer, 'Org E2E', 'organizer');
  await login(ana, 'Ana Torneio');
  await login(bia, 'Bia Torneio');

  // O organizador cria o torneio (suíço, Standard, sem data: começa à mão).
  await openHome(organizer);
  const id = await createTournament(organizer, `Torneio E2E ${Date.now()}`);
  // A página do torneio diz o tempo de cada jogador (o ⏱ do texto fica na coluna do ícone).
  await expect(organizer.getByText(t('tour.clockInfo', { clock: t('tour.clockMinSec', { m: 17, s: '30' }) }).replace(/^⏱\uFE0F?\s*/u, ''), { exact: true })).toBeVisible();

  // Os jogadores entram pelo link de convite e se inscrevem, o organizador começa e abre a rodada, e cada um entra
  // na sala da mesa. Eles jogam; quem não começou desiste.
  await seatFirstRound(organizer, [ana, bia], id);
  const [winner, loser] = await playToFirstTurn(ana, bia);

  // Quem assiste à mesa pela página do torneio volta a ela pelo botão à vista na mesa (sem procurar no menu ☰).
  await organizer.goto(inviteUrl(id));
  await organizer.getByRole('button', { name: label('tour.watch'), exact: true }).click();
  // No celular o texto é o curto ("← Torneio"); a dica traz o completo nos dois.
  const leave = organizer.locator('.spectator-bar').getByTitle(label('game.exitToTournament'), { exact: true });
  await expect(leave).toBeVisible();
  await leave.click();
  await expect(organizer.getByRole('button', { name: label('tour.watch'), exact: true })).toBeVisible();

  await concede(loser);
  await expectResult(winner, 'victory', 'game.backToTournament');
  await expectResult(loser, 'defeat', 'game.backToTournament');

  // O resultado entra sozinho no torneio (sem o organizador lançar o placar).
  for (const p of [winner, loser]) await p.getByRole('button', { name: label('game.backToTournament'), exact: true }).click();
  await expect(winner.locator('.tour-my-result')).toHaveText(`${label('tour.resultWin')} ${label('tour.waitNextRound')}`, { timeout: 20_000 });
  await expect(loser.locator('.tour-my-result')).toHaveText(`${label('tour.resultLoss')} ${label('tour.waitNextRound')}`);

  // Última rodada: o organizador encerra e a classificação final aparece para os dois.
  const finish = organizer.getByRole('button', { name: label('tour.nextFinish'), exact: true });
  organizer.once('dialog', (d) => d.accept());
  await finish.click();
  for (const [p, rank, wins, losses] of [
    [winner, 1, 1, 0],
    [loser, 2, 0, 1],
  ] as const) {
    await p.goto(inviteUrl(id));
    await expect(p.getByText(t('tour.finishedPlaceSwiss', { rank: t('tour.ordinal', { n: rank }), wins, losses }), { exact: true })).toBeVisible();
  }
});

test('torneio no desktop: quem assiste vê as mãos de verso; oponente desconectado, o jogador chama o Judge, que aplica a derrota', async ({ page: organizer, newPlayer }) => {
  test.setTimeout(4 * 60_000);
  const ana = await newPlayer();
  const bia = await newPlayer();
  const viewer = await newPlayer();
  await login(organizer, 'Org Judge', 'organizer');
  await login(ana, 'Ana Mesa');
  await login(bia, 'Bia Mesa');
  await openHome(organizer);
  const id = await createTournament(organizer, `Torneio Judge ${Date.now()}`);
  // Sem a opção de derrota automática, a página do torneio diz que é o Judge quem decide.
  await expect(organizer.getByText(label('tour.disconnectInfoJudge'), { exact: true })).toBeVisible();
  await seatFirstRound(organizer, [ana, bia], id);
  const [stay, leave] = await playToFirstTurn(ana, bia);

  // Quem assiste (sem conta), na mesa lateral: a mão de cada jogador num leque de cartas de verso, uma por carta, e
  // nenhuma carta de frente nem botão para virá-las.
  await openHome(viewer);
  await openLiveMatch(viewer);
  const fans = viewer.locator('.hand-fan.watch');
  await expect(fans).toHaveCount(2);
  for (const side of ['left', 'right']) await expect(viewer.locator(`.hand-fan.watch.${side} .hand-card .card.back`)).toHaveCount(5);
  await expect(viewer.locator('.hand-fan.watch .card:not(.back)')).toHaveCount(0);
  await expect(viewer.locator('.mini-hand-btn')).toHaveCount(0);

  // O oponente sai da mesa: primeiro só o aviso; sem a volta dele em 30 s, o aviso ganha o botão de chamar o Judge.
  await leave.goto('about:blank');
  const away = stay.locator('.online-toast');
  await expect(away).toContainText(t('online.tourOpponentLeft', { name: '', s: 30 }).trim(), { timeout: 15_000 });
  const call = stay.locator('.away-call').getByRole('button', { name: label('judge.call'), exact: true });
  await expect(call).toBeVisible({ timeout: 45_000 });
  await call.click();
  await expect(stay.getByText(label('judge.paused'), { exact: true })).toBeVisible();

  // O organizador entra na mesa como Judge: vê quem está fora, o chamado com o motivo, e aplica a derrota.
  await organizer.goto('/');
  await openLiveMatch(organizer);
  await organizer.getByRole('button', { name: label('tour.watchAsJudge'), exact: true }).click();
  await expect(organizer.getByText(label('judge.reason.disconnect'), { exact: true })).toBeVisible();
  const loss = organizer.locator('.judge-away').getByRole('button');
  await expect(loss).toBeVisible();
  organizer.once('dialog', (d) => d.accept());
  await loss.click();

  // O jogo termina a favor de quem ficou, e o resultado entra no torneio.
  await expectResult(stay, 'victory', 'game.backToTournament');
  await stay.getByRole('button', { name: label('game.backToTournament'), exact: true }).click();
  await expect(stay.locator('.tour-my-result')).toHaveText(`${label('tour.resultWin')} ${label('tour.waitNextRound')}`, { timeout: 20_000 });
});

test('torneio em melhor de 3: o Judge aplica a derrota na partida inteira a um jogador na mesa, com o motivo, e o organizador vê nas Ocorrências', async ({
  page: organizer,
  newPlayer,
}) => {
  test.setTimeout(3 * 60_000);
  const ana = await newPlayer();
  const bia = await newPlayer();
  await login(organizer, 'Org Decisão', 'organizer');
  await login(ana, 'Ana Decisão');
  await login(bia, 'Bia Decisão');
  // O apelido é o nome que a mesa mostra (sem ele, o jogador aparece como "Pirata …").
  for (const [p, name] of [
    [ana, 'Ana Decisão'],
    [bia, 'Bia Decisão'],
  ] as const) {
    expect((await p.request.put('/api/players/me', { data: { name } })).ok()).toBe(true);
  }
  await openHome(organizer);
  const id = await createTournament(organizer, `Torneio Decisão ${Date.now()}`, { bestOf3: true });
  await seatFirstRound(organizer, [ana, bia], id, { bestOf3: true });
  const [first, second] = await playToFirstTurn(ana, bia);
  const loser = first === ana ? 'Ana Decisão' : 'Bia Decisão';

  // O organizador entra na mesa como Judge: com os dois conectados, a derrota pede o motivo antes de valer. Numa
  // série, o Judge escolhe se vale só o jogo (o padrão) ou a partida inteira.
  await organizer.goto('/');
  await openLiveMatch(organizer);
  await organizer.getByRole('button', { name: label('tour.watchAsJudge'), exact: true }).click();
  await organizer.getByRole('button', { name: t('judge.gameLossBtn', { name: loser }), exact: true }).click();
  await expect(organizer.getByRole('button', { name: t('judge.gameLossConfirm', { name: loser }), exact: true })).toBeVisible();
  await organizer.getByRole('radio', { name: t('judge.lossScopeMatch', { n: 3 }), exact: true }).check();
  const apply = organizer.getByRole('button', { name: t('judge.matchLossConfirm', { name: loser }), exact: true });
  await expect(apply).toBeDisabled();
  await organizer.getByPlaceholder(label('judge.gameLossPlaceholder'), { exact: true }).fill('Ofensas no chat');
  await organizer.locator('.judge-panel').screenshot({ path: test.info().outputPath('painel-derrota.png') });
  organizer.once('dialog', (d) => d.accept());
  await apply.click();

  // O jogo termina na hora, a favor do oponente, e a série acaba: sem "próximo jogo", só a volta ao torneio.
  await expectResult(second, 'victory', 'game.backToTournament');
  await expectResult(first, 'defeat', 'game.backToTournament');
  await expect(first.getByText(label('online.seriesOver'))).toBeVisible();

  // O rastro para o organizador: quem decidiu, a quem, em qual jogo e o motivo.
  await organizer.goto(inviteUrl(id));
  await organizer.getByRole('button', { name: label('tour.tabIncidents'), exact: true }).click();
  const row = organizer.locator('.tour-incident-list li').filter({ hasText: t('tour.intervention.match_loss', { name: loser, game: 1 }) });
  await expect(row).toBeVisible({ timeout: 20_000 });
  await expect(row).toContainText('Ofensas no chat');
  await organizer.locator('.tour-incidents').screenshot({ path: test.info().outputPath('ocorrencias.png') });
});

test('inscrição pelo link de convite no celular @iphone', async ({ page: organizer, newPlayer }) => {
  const player = await newPlayer();
  await login(organizer, 'Org Celular', 'organizer');
  await login(player, 'Caio Celular');
  await openHome(organizer);
  const id = await createTournament(organizer, `Torneio Celular ${Date.now()}`);
  await register(player, id, 'Luffy Roxo/Vermelho (ST10)');
  // O deck inscrito aparece para o jogador; o organizador vê o inscrito.
  await expect(player.getByText('Luffy Roxo/Vermelho (ST10)').first()).toBeVisible();
  await organizer.goto(inviteUrl(id));
  await expect(organizer.getByRole('button', { name: label('tour.tabPlayers', { n: 1 }), exact: true })).toBeVisible();
});

test('chat do lobby: inscrito e organizador conversam, o visitante só lê e o organizador apaga @iphone', async ({ page: organizer, newPlayer }) => {
  const ana = await newPlayer();
  const visitor = await newPlayer();
  await login(organizer, 'Org Chat', 'organizer');
  await login(ana, 'Ana Chat');
  await openHome(organizer);
  const id = await createTournament(organizer, `Torneio Chat ${Date.now()}`);
  await register(ana, id, 'Luffy Roxo/Vermelho (ST10)');

  const send = async (chat: Awaited<ReturnType<typeof openLobbyChat>>, text: string) => {
    await chat.getByLabel(label('lobbyChat.messageLabel'), { exact: true }).fill(text);
    await chat.getByRole('button', { name: label('online.send'), exact: true }).click();
    // Quem manda vê a mensagem na hora (a resposta do envio já traz a conversa).
    await expect(chat.locator('.lobby-chat-msg.mine').filter({ hasText: text })).toBeVisible();
  };

  // A inscrita escreve; o organizador, que abre o lobby depois, encontra a mensagem e responde.
  const anaChat = await openLobbyChat(ana, id);
  await expect(anaChat.getByText(label('lobbyChat.empty'), { exact: true })).toBeVisible();
  await send(anaChat, 'Oi, que horas começa?');
  const orgChat = await openLobbyChat(organizer, id);
  await expect(orgChat.locator('.lobby-chat-msg').filter({ hasText: 'Oi, que horas começa?' })).toBeVisible();
  await send(orgChat, 'Em dez minutos!');
  // A resposta chega para ela sozinha (o lobby consulta o chat de poucos em poucos segundos), com o papel de quem escreveu.
  const reply = anaChat.locator('.lobby-chat-msg').filter({ hasText: 'Em dez minutos!' });
  await expect(reply).toBeVisible();
  await expect(reply.locator('.lobby-chat-role')).toHaveText(label('tour.interventionRole.organizer'));

  // Quem não tem conta lê a conversa e não tem onde escrever.
  const visitorChat = await openLobbyChat(visitor, id);
  await expect(visitorChat.locator('.lobby-chat-msg')).toHaveCount(2);
  await expect(visitorChat.getByText(label('lobbyChat.loginHint'), { exact: true })).toBeVisible();
  await expect(visitorChat.getByLabel(label('lobbyChat.messageLabel'), { exact: true })).toHaveCount(0);

  // A inscrita só apaga a própria mensagem; o organizador apaga a dela, e ela some para todos.
  await expect(anaChat.getByRole('button', { name: label('lobbyChat.remove'), exact: true })).toHaveCount(1);
  organizer.once('dialog', (d) => d.accept());
  await orgChat.locator('.lobby-chat-msg').filter({ hasText: 'Oi, que horas começa?' }).getByRole('button', { name: label('lobbyChat.remove'), exact: true }).click();
  for (const chat of [orgChat, anaChat, visitorChat]) {
    await expect(chat.locator('.lobby-chat-msg')).toHaveCount(1);
    await expect(chat.locator('.lobby-chat-msg')).toContainText('Em dez minutos!');
  }
});

test('primeira inscrição: nada travado sem deck, e montar o deck deixa a inscrição pendente até voltar @iphone', async ({ page: organizer, newPlayer }) => {
  const ana = await newPlayer();
  await login(organizer, 'Org Passo', 'organizer');
  await login(ana, 'Ana Passo');
  await openHome(organizer);
  const name = `Torneio Passo ${Date.now()}`;
  const id = await createTournament(organizer, name);

  // Sem deck escolhido, "Inscrever-se" não fica travado: abre a escolha do deck.
  await ana.goto(inviteUrl(id));
  await ana.getByRole('button', { name: label('tour.register'), exact: true }).click();
  const picker = ana.getByRole('dialog', { name: label('decks.choose'), exact: true });
  await expect(picker).toBeVisible();
  await ana.keyboard.press('Escape');
  await expect(picker).toBeHidden();

  // Ir montar um deck: o construtor diz para que torneio é e leva de volta para ele.
  await ana.getByRole('button', { name: label('tour.buildNewDeck') }).click();
  const goal = ana.locator('.tour-goal');
  await expect(goal).toContainText(label('tour.goal.title', { name }));
  await goal.getByRole('button', { name: label('tour.goal.back'), exact: true }).click();
  await expect(ana.getByRole('button', { name: label('tour.register'), exact: true })).toBeVisible();

  // A inscrição ficou pendente: o menu lembra e leva de volta ao torneio; inscrever-se tira o lembrete.
  await openHome(ana);
  const banner = ana.locator('.home-banner.pending');
  await expect(banner).toContainText(label('home.pendingTour', { name }));
  await banner.getByRole('button', { name: label('home.pendingTourContinue'), exact: true }).click();
  await ana.getByRole('button', { name: label('tour.step.deck', { format: 'Standard' }), exact: true }).click();
  await picker.getByRole('button', { name: 'Luffy Roxo/Vermelho (ST10)' }).dblclick();
  await expect(picker).toBeHidden();
  await ana.getByRole('button', { name: label('tour.register'), exact: true }).click();
  await expect(ana.getByRole('button', { name: label('tour.cancelRegistration'), exact: true })).toBeVisible();
  await openHome(ana);
  await expect(ana.getByRole('button', { name: label('home.pendingTourContinue'), exact: true })).toHaveCount(0);
});

test('chat do lobby no celular: a barra de baixo conta as mensagens que chegam com ele fechado @iphone', async ({ page: organizer, newPlayer }, testInfo) => {
  test.skip(testInfo.project.name !== 'iphone', 'na tela larga o chat é uma coluna sempre aberta');
  const ana = await newPlayer();
  await login(organizer, 'Org Barra', 'organizer');
  await login(ana, 'Ana Barra');
  await openHome(organizer);
  const id = await createTournament(organizer, `Torneio Barra ${Date.now()}`);
  await register(ana, id, 'Luffy Roxo/Vermelho (ST10)');

  await ana.goto(`${inviteUrl(id)}&lobby=1`);
  const bar = ana.getByRole('complementary', { name: label('lobbyChat.title'), exact: true }).getByRole('button', { name: label('lobbyChat.title') });
  await expect(bar).toContainText(label('lobbyChat.empty'));
  const orgChat = await openLobbyChat(organizer, id);
  await orgChat.getByLabel(label('lobbyChat.messageLabel'), { exact: true }).fill('Check-in aberto!');
  await orgChat.getByRole('button', { name: label('online.send'), exact: true }).click();
  // A barra mostra a última mensagem e quantas chegaram; abrir a conversa zera a contagem.
  await expect(bar).toContainText('Check-in aberto!');
  await expect(ana.getByLabel(label('lobbyChat.unread', { n: 1 }), { exact: true })).toHaveText('1');
  await bar.click();
  await expect(ana.locator('.lobby-chat-msg')).toContainText('Check-in aberto!');
  await ana.getByRole('button', { name: label('online.closeChatLabel'), exact: true }).click();
  await expect(bar).toBeVisible();
  await expect(ana.locator('.lobby-chat-badge')).toHaveCount(0);
});

test('premiação: tocar na foto do prêmio abre a foto ampliada no app, e dá para fechar e voltar ao torneio @iphone', async ({ page: organizer }) => {
  await login(organizer, 'Org Premiação', 'organizer');
  await openHome(organizer);
  const id = await createTournament(organizer, `Torneio Premiação ${Date.now()}`);

  // O organizador cadastra um prêmio com foto (um PNG de 1 × 1).
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8DwHwAFBQIAX8jx0gAAAABJRU5ErkJggg==', 'base64');
  await organizer.getByRole('button', { name: label('tour.prizeAdd'), exact: true }).click();
  await organizer.getByLabel(label('tour.prizeTitle'), { exact: true }).fill('Booster box OP-10');
  await organizer.locator('.tour-prize-form input[type="file"]').setInputFiles({ name: 'premio.png', mimeType: 'image/png', buffer: png });
  await expect(organizer.locator('.tour-prize-form .tour-prize-photo img')).toBeVisible();
  await organizer.locator('.tour-prize-form').getByRole('button', { name: label('common.save'), exact: true }).click();

  // A foto abre ampliada na própria página (antes ela abria a imagem sozinha numa aba, e no app instalado não
  // havia como voltar); o ✕ fecha e o jogador continua no torneio.
  await organizer.getByRole('button', { name: `${label('tour.prizePhoto')}: Booster box OP-10`, exact: true }).click();
  const view = organizer.getByRole('dialog', { name: 'Booster box OP-10', exact: true });
  await expect(view.locator('img')).toBeVisible();
  await expect(organizer).toHaveURL(new RegExp(`\\?torneio=${id}$`));
  await view.getByRole('button', { name: label('common.close'), exact: true }).click();
  await expect(view).toHaveCount(0);
  await expect(organizer.getByRole('button', { name: label('tour.start'), exact: true })).toBeVisible();
});
