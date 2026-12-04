// Monitoramento (日本語): a aba "Monitoramento" da Administração e os erros das rotas /api/monitor.

import type monitorPtBR from './pt-BR';

const monitor = {
  'monitor.tab': '監視',
  'monitor.hint':
    'サーバーとブラウザのエラー（同じものはまとめて表示）、対戦のライブチャンネル、稼働中のプロセス。15秒ごとに更新します。サイト停止のアラートは UptimeRobot から届きます。',
  'monitor.testServer': 'サーバーでエラーを発生させる',
  'monitor.testBrowser': 'ブラウザでエラーを発生させる',
  'monitor.testServerDone': 'サーバーでエラーを発生させました。下の一覧に表示されます。',
  'monitor.testBrowserDone': 'このブラウザでエラーを発生させました。数秒で一覧に表示されます。',
  'monitor.refresh': '更新',
  'monitor.uptime': '稼働時間',
  'monitor.release': 'バージョン {release}',
  'monitor.memory': 'メモリ {rss} MB（ヒープ {heap} MB）',
  'monitor.sseOpen': '開いているライブチャンネル',
  'monitor.sseOpenSplit': '対戦 {online} · Yonko {yonko}',
  'monitor.sse24h': '過去24時間のチャンネル',
  'monitor.sseOpened': '{n|# 件オープン}',
  'monitor.sseReconnectsReturns': '再接続 {reconnects} · 復帰 {returns}',
  'monitor.errorsOpen': '未解決のエラー',
  'monitor.errors24h': '{n|過去24時間に # 件}',
  'monitor.sseTitle': 'ライブチャンネル（SSE）、1時間ごと',
  'monitor.sseSinceStart':
    'サーバー起動から：オープン {opened}、ブラウザが閉じた {closed}、サーバーが終了 {ended}、再接続 {reconnects}、復帰 {returns}、平均の長さ {avg}。',
  'monitor.sseLegend':
    'クローズ：ブラウザがチャンネルを閉じた（卓を離れた、タブを閉じた、回線が切れた）。通常の対戦もこの形で終わります。再接続：チャンネルが切れて自動で開き直された（回線が不安定、またはサーバーの再起動）。復帰：同じ席が2分以内にチャンネルを開き直した（ページを再読み込みした、または卓を離れて戻った）。',
  'monitor.sseEmpty': '過去24時間に開いたチャンネルはありません。',
  'monitor.hour': '時刻',
  'monitor.opened': 'オープン',
  'monitor.closed': 'クローズ',
  'monitor.reconnects': '再接続',
  'monitor.returns': '復帰',
  'monitor.peak': 'ピーク',
  'monitor.errorsTitle': 'エラー',
  'monitor.showResolved': '解決済みも表示',
  'monitor.clearResolved': '解決済みを削除（{n}）',
  'monitor.noErrors': 'エラーはありません。🎉',
  'monitor.sourceServer': 'サーバー',
  'monitor.sourceWeb': 'ブラウザ',
  'monitor.kindTest': 'テスト',
  'monitor.occurrences': '{n|# 回}',
  'monitor.firstSeen': '初回：{when}',
  'monitor.resolve': '解決済みにする',
  'errors.tooManyReports': 'エラー報告が多すぎます。しばらくしてからもう一度お試しください。',
  'errors.badErrorReport': 'エラー報告が正しくありません。',
  'errors.errorNotFound': 'エラーが見つかりません。',
} satisfies Record<keyof typeof monitorPtBR, string>;

export default monitor;
