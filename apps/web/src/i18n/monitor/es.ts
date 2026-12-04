// Monitoramento (Español): a aba "Monitoramento" da Administração e os erros das rotas /api/monitor.

import type monitorPtBR from './pt-BR';

const monitor = {
  'monitor.tab': 'Monitoreo',
  'monitor.hint':
    'Errores del servidor y del navegador (los iguales se agrupan), los canales en vivo de las partidas y el proceso en marcha. Se actualiza cada 15 s. La alerta de sitio caído llega desde UptimeRobot.',
  'monitor.testServer': 'Forzar un error en el servidor',
  'monitor.testBrowser': 'Forzar un error en el navegador',
  'monitor.testServerDone': 'Error forzado en el servidor. Aparece en la lista de abajo.',
  'monitor.testBrowserDone': 'Error forzado en este navegador. Aparece en la lista en unos segundos.',
  'monitor.refresh': 'Actualizar',
  'monitor.uptime': 'En línea desde hace',
  'monitor.release': 'versión {release}',
  'monitor.memory': '{rss} MB de memoria ({heap} MB de heap)',
  'monitor.sseOpen': 'Canales en vivo abiertos',
  'monitor.sseOpenSplit': '{online} en partidas · {yonko} en Yonko',
  'monitor.sse24h': 'Canales en las últimas 24 h',
  'monitor.sseOpened': '{n|# abierto|# abiertos}',
  'monitor.sseReconnectsReturns': '{reconnects|# reconexión|# reconexiones} · {returns|# regreso|# regresos}',
  'monitor.errorsOpen': 'Errores abiertos',
  'monitor.errors24h': '{n|# visto en las últimas 24 h|# vistos en las últimas 24 h}',
  'monitor.sseTitle': 'Canales en vivo (SSE), por hora',
  'monitor.sseSinceStart':
    'Desde que arrancó el servidor: {opened|# abierto|# abiertos}, {closed|# cerrado|# cerrados} por el navegador, {ended|# cerrado|# cerrados} por el servidor, {reconnects|# reconexión|# reconexiones}, {returns|# regreso|# regresos}; duración media {avg}.',
  'monitor.sseLegend':
    'Cerrados: el navegador cerró el canal (la persona salió de la mesa, cerró la pestaña o se cayó la red); toda partida normal termina así. Reconexiones: el canal se cayó y se reabrió solo (red inestable o servidor reiniciado). Regresos: el mismo asiento abrió el canal de nuevo en menos de 2 min (recargó la página o salió de la mesa y volvió).',
  'monitor.sseEmpty': 'Ningún canal abierto en las últimas 24 h.',
  'monitor.hour': 'Hora',
  'monitor.opened': 'Abiertos',
  'monitor.closed': 'Cerrados',
  'monitor.reconnects': 'Reconexiones',
  'monitor.returns': 'Regresos',
  'monitor.peak': 'Pico',
  'monitor.errorsTitle': 'Errores',
  'monitor.showResolved': 'Mostrar los resueltos',
  'monitor.clearResolved': 'Borrar los resueltos ({n})',
  'monitor.noErrors': 'Ningún error. 🎉',
  'monitor.sourceServer': 'Servidor',
  'monitor.sourceWeb': 'Navegador',
  'monitor.kindTest': 'prueba',
  'monitor.occurrences': '{n|# vez|# veces}',
  'monitor.firstSeen': 'Primera vez: {when}',
  'monitor.resolve': 'Marcar como resuelto',
  'errors.tooManyReports': 'Demasiados informes de error. Inténtalo más tarde.',
  'errors.badErrorReport': 'Informe de error no válido.',
  'errors.errorNotFound': 'Error no encontrado.',
} satisfies Record<keyof typeof monitorPtBR, string>;

export default monitor;
