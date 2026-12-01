// Textos del formulario del torneo (español).

import type tourformPtBR from './pt-BR';

const tourform: Record<keyof typeof tourformPtBR, string> = {
  'tf.optional': 'opcional',
  'tf.sectionInfo': 'Información',
  'tf.sectionInfoHint': 'El nombre y las reglas que los jugadores leen en la página del torneo.',
  'tf.sectionFormat': 'Formato y cartas',
  'tf.sectionFormatHint': 'Qué mazos pueden inscribirse.',
  'tf.sectionStructure': 'Estructura',
  'tf.sectionStructureHint': 'Cómo se enfrentan los jugadores y cuántas partidas tiene cada serie.',
  'tf.sectionSchedule': 'Plazas y horario',
  'tf.sectionScheduleHint': 'Cuántos juegan, cuándo empieza y cómo llegan los jugadores.',
  'tf.sectionTable': 'Reglas de la mesa',
  'tf.sectionTableHint': 'Lo que pasa durante las partidas: tiempo de cada jugador, warnings, desconexión y transmisión.',
  'tf.sectionTicket': 'Entrada',
  'tf.sectionTicketHint': 'Quién puede inscribirse y abrir el lobby.',
  'tf.sectionOfficial': 'Torneo del equipo',
  'tf.sectionOfficialHint': 'Solo quien administra el sitio ve esta parte.',
  'tp.factFormat': 'Formato',
  'tp.factStructure': 'Estructura',
  'tp.factPlayers': 'Inscritos',
  'tp.factOrganizer': 'Organización',
  'tp.factStart': 'Inicio',
};

export default tourform;
