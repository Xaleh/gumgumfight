// Monitoramento (English): a aba "Monitoramento" da Administração e os erros das rotas /api/monitor.

import type monitorPtBR from './pt-BR';

const monitor = {
  'monitor.tab': 'Monitoring',
  'monitor.hint':
    'Server and browser errors (identical ones are grouped), the live match channels and the running process. Refreshes every 15 s. The site-down alert comes from UptimeRobot.',
  'monitor.testServer': 'Force a server error',
  'monitor.testBrowser': 'Force a browser error',
  'monitor.testServerDone': 'Server error forced. It shows up in the list below.',
  'monitor.testBrowserDone': 'Error forced in this browser. It shows up in the list in a few seconds.',
  'monitor.refresh': 'Refresh',
  'monitor.uptime': 'Up for',
  'monitor.release': 'version {release}',
  'monitor.memory': '{rss} MB of memory ({heap} MB heap)',
  'monitor.sseOpen': 'Open live channels',
  'monitor.sseOpenSplit': '{online} in matches · {yonko} in Yonko',
  'monitor.sse24h': 'Channels in the last 24 h',
  'monitor.sseOpened': '{n|# opened|# opened}',
  'monitor.sseReconnectsReturns': '{reconnects|# reconnection|# reconnections} · {returns|# return|# returns}',
  'monitor.errorsOpen': 'Open errors',
  'monitor.errors24h': '{n|# seen in the last 24 h|# seen in the last 24 h}',
  'monitor.sseTitle': 'Live channels (SSE), per hour',
  'monitor.sseSinceStart':
    'Since the server started: {opened} opened, {closed} closed by the browser, {ended} ended by the server, {reconnects|# reconnection|# reconnections}, {returns|# return|# returns}; average length {avg}.',
  'monitor.sseLegend':
    'Closed: the browser closed the channel (the person left the table, closed the tab or the network dropped); every normal match ends this way. Reconnections: the channel dropped and was reopened automatically (unstable network or server restart). Returns: the same seat opened the channel again within 2 min (reloaded the page or left the table and came back).',
  'monitor.sseEmpty': 'No channel opened in the last 24 h.',
  'monitor.hour': 'Hour',
  'monitor.opened': 'Opened',
  'monitor.closed': 'Closed',
  'monitor.reconnects': 'Reconnections',
  'monitor.returns': 'Returns',
  'monitor.peak': 'Peak',
  'monitor.errorsTitle': 'Errors',
  'monitor.showResolved': 'Show resolved',
  'monitor.clearResolved': 'Delete resolved ({n})',
  'monitor.noErrors': 'No errors. 🎉',
  'monitor.sourceServer': 'Server',
  'monitor.sourceWeb': 'Browser',
  'monitor.kindTest': 'test',
  'monitor.occurrences': '{n|# time|# times}',
  'monitor.firstSeen': 'First seen: {when}',
  'monitor.resolve': 'Mark as resolved',
  'errors.tooManyReports': 'Too many error reports. Try again later.',
  'errors.badErrorReport': 'Invalid error report.',
  'errors.errorNotFound': 'Error not found.',
} satisfies Record<keyof typeof monitorPtBR, string>;

export default monitor;
