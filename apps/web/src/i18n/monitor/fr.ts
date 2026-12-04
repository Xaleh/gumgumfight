// Monitoramento (Français): a aba "Monitoramento" da Administração e os erros das rotas /api/monitor.

import type monitorPtBR from './pt-BR';

const monitor = {
  'monitor.tab': 'Surveillance',
  'monitor.hint':
    'Erreurs du serveur et du navigateur (les identiques sont regroupées), les canaux en direct des parties et le processus en cours. Mise à jour toutes les 15 s. L’alerte de site hors ligne vient d’UptimeRobot.',
  'monitor.testServer': 'Provoquer une erreur serveur',
  'monitor.testBrowser': 'Provoquer une erreur navigateur',
  'monitor.testServerDone': 'Erreur provoquée sur le serveur. Elle apparaît dans la liste ci-dessous.',
  'monitor.testBrowserDone': 'Erreur provoquée dans ce navigateur. Elle apparaît dans la liste dans quelques secondes.',
  'monitor.refresh': 'Actualiser',
  'monitor.uptime': 'En ligne depuis',
  'monitor.release': 'version {release}',
  'monitor.memory': '{rss} Mo de mémoire ({heap} Mo de heap)',
  'monitor.sseOpen': 'Canaux en direct ouverts',
  'monitor.sseOpenSplit': '{online} en parties · {yonko} au Yonko',
  'monitor.sse24h': 'Canaux sur les dernières 24 h',
  'monitor.sseOpened': '{n|# ouvert|# ouverts}',
  'monitor.sseReconnectsReturns': '{reconnects|# reconnexion|# reconnexions} · {returns|# retour|# retours}',
  'monitor.errorsOpen': 'Erreurs ouvertes',
  'monitor.errors24h': '{n|# vue sur les dernières 24 h|# vues sur les dernières 24 h}',
  'monitor.sseTitle': 'Canaux en direct (SSE), par heure',
  'monitor.sseSinceStart':
    'Depuis le démarrage du serveur : {opened|# ouvert|# ouverts}, {closed|# fermé|# fermés} par le navigateur, {ended|# fermé|# fermés} par le serveur, {reconnects|# reconnexion|# reconnexions}, {returns|# retour|# retours} ; durée moyenne {avg}.',
  'monitor.sseLegend':
    'Fermés : le navigateur a fermé le canal (la personne a quitté la table, fermé l’onglet ou le réseau a coupé) ; toute partie normale se termine ainsi. Reconnexions : le canal a coupé et s’est rouvert tout seul (réseau instable ou serveur redémarré). Retours : la même place a rouvert le canal en moins de 2 min (page rechargée, ou table quittée puis rejointe).',
  'monitor.sseEmpty': 'Aucun canal ouvert sur les dernières 24 h.',
  'monitor.hour': 'Heure',
  'monitor.opened': 'Ouverts',
  'monitor.closed': 'Fermés',
  'monitor.reconnects': 'Reconnexions',
  'monitor.returns': 'Retours',
  'monitor.peak': 'Pic',
  'monitor.errorsTitle': 'Erreurs',
  'monitor.showResolved': 'Afficher les résolues',
  'monitor.clearResolved': 'Supprimer les résolues ({n})',
  'monitor.noErrors': 'Aucune erreur. 🎉',
  'monitor.sourceServer': 'Serveur',
  'monitor.sourceWeb': 'Navigateur',
  'monitor.kindTest': 'test',
  'monitor.occurrences': '{n|# fois|# fois}',
  'monitor.firstSeen': 'Première fois : {when}',
  'monitor.resolve': 'Marquer comme résolue',
  'errors.tooManyReports': 'Trop de rapports d’erreur. Réessayez plus tard.',
  'errors.badErrorReport': 'Rapport d’erreur invalide.',
  'errors.errorNotFound': 'Erreur introuvable.',
} satisfies Record<keyof typeof monitorPtBR, string>;

export default monitor;
