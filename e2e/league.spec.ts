// Bandos e liga por pontos (roadmap E5): criar um bando, entrar pelo convite, o admin criar a liga e dar
// pontos, e a classificação de jogadores e de bandos com a mini logo na frente do nome.

import { expect, test } from './support/fixtures';
import { login } from './support/accounts';
import { openHome } from './support/app';
import { label } from './support/i18n';
import { concede, expectResult, joinQueue, playToFirstTurn } from './support/online';

test.describe('Bandos e liga', () => {
  test('capitão cria o bando, o amigo entra pelo convite, o admin cria a liga e a classificação aparece', async ({ page, newPlayer }) => {
    // Capitão: cria o bando pela tela (o endereço `/?bando` abre a lista).
    await login(page, 'Capitã Ana');
    await page.goto('/?bando');
    await expect(page.getByRole('heading', { name: label('crew.title'), exact: true })).toBeVisible();
    await page.getByPlaceholder(label('crew.namePlaceholder')).fill('Bando do Teste');
    await page.getByRole('radio').nth(2).click();
    await page.getByRole('button', { name: label('crew.create'), exact: true }).click();
    await expect(page.getByRole('heading', { name: 'Bando do Teste', exact: true })).toBeVisible();
    await expect(page.getByText(label('crew.captainTag'), { exact: true })).toBeVisible();
    const code = (await page.locator('.crew-code').innerText()).trim();
    expect(code).toMatch(/^[A-Z2-9]{8}$/);
    // O endereço acompanha a tela: o bando criado fica nele (o Voltar do navegador volta para a lista).
    expect(new URL(page.url()).searchParams.get('bando')).toMatch(/^c-[0-9a-f]{10}$/);

    // O amigo abre o link do convite e entra.
    const friend = await newPlayer();
    await login(friend, 'Bia do Bando');
    await friend.goto(`/?bando=${code}`);
    await expect(friend.getByRole('heading', { name: 'Bando do Teste', exact: true })).toBeVisible();
    await friend.getByRole('button', { name: label('crew.join'), exact: true }).click();
    await expect(friend.getByText(label('crew.joined', { name: 'Bando do Teste' }))).toBeVisible();
    await expect(friend.locator('.crew-members li')).toHaveCount(2);

    // Admin: cria e publica a liga pela aba "Gerenciar".
    const admin = await newPlayer();
    await login(admin, 'Admin da Liga', 'admin');
    await openHome(admin);
    await admin.getByRole('button', { name: label('league.nav'), exact: true }).first().click();
    await expect(admin.getByRole('heading', { name: label('league.noneTitle'), exact: true })).toBeVisible();
    await admin.getByRole('button', { name: label('league.admin.new'), exact: true }).click();
    await admin.getByLabel(label('league.admin.name'), { exact: true }).fill('Liga de Teste');
    await admin.getByLabel(label('league.admin.tournamentsPlanned'), { exact: true }).fill('4');
    await admin.getByLabel(label('league.activity.daily'), { exact: true }).fill('0.75');
    await admin.getByRole('checkbox', { name: new RegExp(`^${label('league.admin.published')}`) }).check();
    await admin.getByRole('button', { name: label('league.admin.create'), exact: true }).click();
    await expect(admin.getByRole('heading', { name: 'Liga de Teste', exact: true })).toBeVisible();
    await expect(admin.getByText(label('league.tournamentsOf', { done: 0, planned: 4 })).first()).toBeVisible();

    // Um bônus para o bando e outro para a capitã (pelo link do perfil dela).
    const crew = (await (await page.request.get('/api/crews')).json()) as { mine: string };
    const detail = (await (await page.request.get(`/api/crews/${crew.mine}`)).json()) as { members: Array<{ playerId: string; name: string; captain: boolean }> };
    const captain = detail.members.find((m) => m.captain)!;
    const adjust = admin.locator('.league-admin').filter({ has: admin.getByRole('heading', { name: label('league.admin.adjustTitle'), exact: true }) });
    await adjust.getByLabel(label('league.admin.profileId'), { exact: true }).fill(`http://127.0.0.1/?perfil=${captain.playerId}`);
    await adjust.getByLabel(label('league.admin.adjustPoints'), { exact: true }).fill('2.5');
    await adjust.getByLabel(label('league.admin.adjustReason'), { exact: true }).fill('Campeã do torneio presencial');
    await adjust.getByRole('button', { name: label('league.admin.adjustAdd'), exact: true }).click();
    await expect(adjust.locator('.league-events li')).toHaveCount(1);
    await adjust.getByRole('button', { name: label('league.colCrew'), exact: true }).click();
    await adjust.locator('#league-adjust-target').selectOption({ value: crew.mine });
    await adjust.getByLabel(label('league.admin.adjustPoints'), { exact: true }).fill('1');
    await adjust.getByLabel(label('league.admin.adjustReason'), { exact: true }).fill('Bando mais presente');
    await adjust.getByRole('button', { name: label('league.admin.adjustAdd'), exact: true }).click();
    await expect(adjust.locator('.league-events li')).toHaveCount(2);

    // A capitã abre a liga pelo menu: a posição dela, a do bando e a mini logo na frente do nome.
    await openHome(page);
    await page.getByRole('button', { name: label('league.nav'), exact: true }).first().click();
    await expect(page.getByRole('heading', { name: 'Liga de Teste', exact: true })).toBeVisible();
    await expect(page.getByText(label('league.myPlace', { rank: 1, points: '2,5' })).first()).toBeVisible();
    const row = page.locator('.league-table tbody tr').first();
    await expect(row).toContainText(captain.name);
    await expect(row).toContainText('2,5');
    await expect(row.locator('.crew-badge')).toHaveAttribute('title', label('crew.badgeTitle', { name: 'Bando do Teste' }));
    // Bandos: os 2,5 da capitã + 1 do bônus do bando.
    await page.getByRole('button', { name: label('league.tabCrews'), exact: true }).click();
    await expect(page.locator('.league-table tbody tr').first()).toContainText('Bando do Teste');
    await expect(page.locator('.league-table tbody tr').first()).toContainText('3,5');
    // Como pontuar: o valor que o admin mudou.
    await page.getByRole('button', { name: label('league.tabRules'), exact: true }).click();
    await expect(page.locator('.league-rules li').filter({ has: page.getByText(label('league.activity.daily'), { exact: true }) })).toContainText('0,75');
    // Meus pontos: o motivo do ajuste.
    await page.getByRole('button', { name: label('league.tabMine'), exact: true }).click();
    await expect(page.locator('.league-events li').first()).toContainText('Campeã do torneio presencial');
    // A tela inicial mostra a liga.
    await openHome(page);
    await expect(page.locator('.league-block')).toContainText('Liga de Teste');
    await expect(page.locator('.league-block')).toContainText(label('league.home.me', { rank: 1, points: '2,5' }));
  });

  test('no iPhone: a lista de bandos abre, cria um bando e a página cabe na tela @iphone', async ({ page }, testInfo) => {
    // A conta sai do nome: um nome por projeto (desktop e iphone dividem o banco).
    const crewName = `Bando de Bolso ${testInfo.project.name}`;
    await login(page, `Capitão do iPhone ${testInfo.project.name}`);
    await page.goto('/?bando');
    await page.getByPlaceholder(label('crew.namePlaceholder')).fill(crewName);
    await page.getByRole('button', { name: label('crew.create'), exact: true }).click();
    await expect(page.getByRole('heading', { name: crewName, exact: true })).toBeVisible();
    await expect(page.locator('.crew-code')).toBeVisible();
    // Nada estoura a largura da tela.
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    // A liga abre pelo link e também cabe na tela.
    await page.goto('/?liga');
    // Com uma liga (a do teste anterior, no mesmo banco) ou sem nenhuma: a tela abre de um jeito ou de outro.
    await expect(
      page.getByRole('button', { name: label('league.copyLink'), exact: true }).or(page.getByRole('heading', { name: label('league.noneTitle'), exact: true })),
    ).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
  });

  test('fase 2: a mini logo na mesa online, o pódio da liga encerrada, o troféu no perfil e o convite de amigo', async ({ page, newPlayer }) => {
    // A capitã cria o bando pelas rotas (a tela de criar já tem o teste acima).
    await login(page, 'Capitã da Fase 2');
    const crew = (await (await page.request.post('/api/crews', { data: { name: 'Bando da Fase 2' } })).json()) as { id: string; members: Array<{ playerId: string }> };
    const friend = await newPlayer();
    const { userId: friendId } = await login(friend, 'Amiga da Fase 2');
    const { userId: captainId } = { userId: (await (await page.request.get('/api/auth/me')).json()).user.id as string };
    const { code } = (await (await friend.request.get('/api/friends')).json()) as { code: string };
    expect((await page.request.post('/api/friends/requests', { data: { code } })).status()).toBe(201);
    expect((await friend.request.post(`/api/friends/${captainId}/accept`)).status()).toBe(200);

    // A mesa online: a amiga vê a mini logo do bando na faixa do nome da capitã.
    await page.goto('/');
    await friend.goto('/');
    await joinQueue(page, 'casual');
    await joinQueue(friend, 'casual');
    await playToFirstTurn(page, friend);
    const badge = label('crew.badgeTitle', { name: 'Bando da Fase 2' });
    await expect(friend.locator('.banner-name .crew-badge')).toHaveAttribute('title', badge);
    await expect(page.locator('.banner-name .crew-badge')).toHaveAttribute('title', badge);
    await concede(page);
    await expectResult(page, 'defeat');

    // Página do bando: chamar a amiga com um toque.
    await page.goto(`/?bando=${crew.id}`);
    const invite = page.locator('.crew-invite-friends');
    await expect(invite.getByRole('heading', { name: label('crew.inviteFriendsTitle'), exact: true })).toBeVisible();
    await invite.getByRole('listitem').filter({ hasText: (await (await friend.request.get('/api/players/me')).json()).name }).getByRole('button', { name: label('crew.inviteFriendsSend'), exact: true }).click();
    await expect(invite.getByRole('button', { name: label('crew.inviteFriendsSent'), exact: true })).toBeDisabled();

    // Uma liga que já acabou (ontem), com pontos dados pelo admin: o pódio aparece congelado.
    const admin = await newPlayer();
    await login(admin, 'Admin da Fase 2', 'admin');
    const today = new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);
    const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
    const created = await admin.request.post('/api/admin/leagues', { data: { name: 'Liga Encerrada', startsOn: shift(today, -8), endsOn: shift(today, -1), published: true } });
    const { id } = (await created.json()) as { id: string };
    await admin.request.post(`/api/admin/leagues/${id}/adjustments`, { data: { userId: captainId, points: 4, reason: 'Campeã da loja' } });
    await admin.request.post(`/api/admin/leagues/${id}/adjustments`, { data: { userId: friendId, points: 2, reason: 'Vice da loja' } });

    await page.goto(`/?liga=${id}`);
    const podium = page.locator('.league-podium');
    await expect(podium.getByRole('heading', { name: label('league.podiumTitle'), exact: true })).toBeVisible();
    await expect(podium.locator('.league-podium-list li').first()).toContainText('4');
    await expect(podium.getByRole('button', { name: label('league.podiumDownload'), exact: true })).toBeEnabled({ timeout: 30_000 });
    await expect(page.getByText(label('league.myFinalPlace', { rank: 1, points: '4' }))).toBeVisible();

    // O troféu no perfil público da capitã: o pódio individual e o do bando.
    await page.goto(`/?perfil=${crew.members[0].playerId}`);
    const trophies = page.locator('.profile-trophies li');
    await expect(trophies).toHaveCount(2);
    await expect(trophies.first()).toContainText(label('league.trophyPlayer', { rank: 1 }));
    await expect(trophies.nth(1)).toContainText(label('league.trophyCrew', { rank: 1, crew: 'Bando da Fase 2' }));
  });

  test('fase 3: liga de loja com o torneio da semana pelo Organizador, e o selo de bando verificado', async ({ page, newPlayer }) => {
    // O admin cria a loja parceira e a liga, e entrega a liga a uma conta Organizador.
    const admin = await newPlayer();
    await login(admin, 'Admin da Fase 3', 'admin');
    const { userId: organizerId } = await login(page, 'Organizadora da Loja', 'organizer');
    const sponsor = (await (await admin.request.post('/api/admin/sponsors', { data: { name: 'Loja da Esquina', url: 'https://loja.example', placements: ['tournaments'] } })).json()) as { id: string };
    const today = new Date(Date.now() - 3 * 3_600_000).toISOString().slice(0, 10);
    const shift = (d: string, n: number) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 86_400_000).toISOString().slice(0, 10);
    const { id } = (await (await admin.request.post('/api/admin/leagues', { data: { name: 'Liga da Esquina', startsOn: today, endsOn: shift(today, 40), published: true, tournamentsPlanned: 4 } })).json()) as { id: string };
    expect((await admin.request.put(`/api/admin/leagues/${id}/shop`, { data: { organizerId, sponsorId: sponsor.id } })).status()).toBe(200);

    // A Organizadora abre a liga, vê a loja no cabeçalho e salva o torneio da semana na aba Gerenciar.
    await page.goto(`/?liga=${id}`);
    await expect(page.locator('.league-shop')).toContainText('Loja da Esquina');
    await page.getByRole('button', { name: label('league.tabManage'), exact: true }).click();
    await expect(page.getByText(label('league.organizer.intro'))).toBeVisible();
    const weekly = page.locator('.league-admin').filter({ has: page.getByRole('heading', { name: label('league.weekly.title'), exact: true }) });
    await weekly.getByLabel(label('league.weekly.time'), { exact: true }).fill('20:00');
    await weekly.getByLabel(label('league.weekly.name'), { exact: true }).fill('Quinta da Esquina');
    await weekly.getByRole('button', { name: label('common.save'), exact: true }).click();
    await expect(weekly.getByRole('status')).toBeVisible();
    // O primeiro torneio já foi criado e aparece na liga, com as inscrições abertas.
    await expect(page.locator('.league-weekly')).toContainText(label('league.weeklyOpen'));
    await page.locator('.league-weekly').getByRole('button', { name: label('league.weeklyOpen'), exact: true }).click();
    await expect(page.getByRole('heading', { name: /^Quinta da Esquina #1/ })).toBeVisible();
    // A Organizadora não vê as regras da liga (só o torneio da semana e os torneios dela).
    await page.goto(`/?liga=${id}`);
    await page.getByRole('button', { name: label('league.tabManage'), exact: true }).click();
    await expect(page.getByRole('heading', { name: label('league.admin.editTitle'), exact: true })).toHaveCount(0);

    // O admin dá o selo de bando verificado na página do bando.
    const captain = await newPlayer();
    await login(captain, 'Capitão da Esquina');
    const crew = (await (await captain.request.post('/api/crews', { data: { name: 'Bando da Esquina' } })).json()) as { id: string };
    await admin.goto(`/?bando=${crew.id}`);
    const verify = admin.locator('.menu-card').filter({ has: admin.getByRole('heading', { name: label('crew.verifyTitle'), exact: true }) });
    await verify.getByLabel(label('crew.verifyStore'), { exact: true }).selectOption({ value: sponsor.id });
    await verify.getByRole('button', { name: label('crew.verifyGive'), exact: true }).click();
    await expect(admin.locator('.crew-verified')).toContainText(label('crew.verifiedTag'));
    await expect(admin.locator('.crew-verified')).toContainText('Loja da Esquina');
    await expect(admin.locator('.crew-head .crew-badge')).toHaveAttribute('aria-label', label('crew.badgeTitleVerified', { name: 'Bando da Esquina' }));
  });

  test('o menu do celular leva aos bandos @iphone', async ({ page, isMobile }) => {
    test.skip(!isMobile, 'no desktop as seções ficam na barra de cima');
    await login(page, 'Marujo do Menu');
    await openHome(page);
    await page.getByRole('button', { name: label('topbar.openMenu'), exact: true }).click();
    // Os bandos ficam na lista principal do menu, logo depois da liga (não no fim, junto das configurações).
    const main = page.getByRole('navigation', { name: label('topbar.menu'), exact: true }).locator('.nav-list').first();
    const items = (await main.locator('.nav-item').allInnerTexts()).map((s) => s.trim());
    expect(items.indexOf(label('crew.nav'))).toBe(items.indexOf(label('league.nav')) + 1);
    await main.getByRole('button', { name: label('crew.nav'), exact: true }).click();
    // No celular o título da tela fica escondido: a página dos bandos se reconhece pelo texto de abertura.
    await expect(page.getByText(label('crew.intro'), { exact: true })).toBeVisible();
  });
});
