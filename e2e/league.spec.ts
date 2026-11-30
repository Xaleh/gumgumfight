// Bandos e liga por pontos (roadmap E5): criar um bando, entrar pelo convite, o admin criar a liga e dar
// pontos, e a classificação de jogadores e de bandos com a mini logo na frente do nome.

import { expect, test } from './support/fixtures';
import { login } from './support/accounts';
import { openHome } from './support/app';
import { label } from './support/i18n';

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
    // O endereço fica limpo depois de aberto.
    expect(new URL(page.url()).search).toBe('');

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
});
