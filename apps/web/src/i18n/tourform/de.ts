// Texte des Turnierformulars (Deutsch).

import type tourformPtBR from './pt-BR';

const tourform: Record<keyof typeof tourformPtBR, string> = {
  'tf.optional': 'optional',
  'tf.sectionInfo': 'Angaben',
  'tf.sectionInfoHint': 'Der Name und die Regeln, die die Spieler auf der Turnierseite lesen.',
  'tf.sectionFormat': 'Format und Karten',
  'tf.sectionFormatHint': 'Welche Decks sich anmelden können.',
  'tf.sectionStructure': 'Struktur',
  'tf.sectionStructureHint': 'Wie die Spieler gegeneinander antreten und wie viele Spiele jede Serie hat.',
  'tf.sectionSchedule': 'Plätze und Zeitplan',
  'tf.sectionScheduleHint': 'Wie viele spielen, wann es losgeht und wie die Spieler ankommen.',
  'tf.sectionTable': 'Tischregeln',
  'tf.sectionTableHint': 'Was während der Spiele passiert: Zeit pro Spieler, Warnings, Verbindungsabbrüche und Übertragung.',
  'tf.sectionTicket': 'Ticket',
  'tf.sectionTicketHint': 'Wer sich anmelden und die Lobby öffnen kann.',
  'tf.sectionOfficial': 'Team-Turnier',
  'tf.sectionOfficialHint': 'Nur Administratoren der Seite sehen diesen Teil.',
  'tp.factFormat': 'Format',
  'tp.factStructure': 'Struktur',
  'tp.factPlayers': 'Angemeldet',
  'tp.factOrganizer': 'Veranstalter',
  'tp.factStart': 'Beginn',
};

export default tourform;
