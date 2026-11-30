// Textes du formulaire du tournoi (français).

import type tourformPtBR from './pt-BR';

const tourform: Record<keyof typeof tourformPtBR, string> = {
  'tf.optional': 'facultatif',
  'tf.sectionInfo': 'Informations',
  'tf.sectionInfoHint': 'Le nom et les règles que les joueurs lisent sur la page du tournoi.',
  'tf.sectionFormat': 'Format et cartes',
  'tf.sectionFormatHint': 'Quels decks peuvent s’inscrire.',
  'tf.sectionStructure': 'Structure',
  'tf.sectionStructureHint': 'Comment les joueurs s’affrontent et combien de parties compte chaque série.',
  'tf.sectionSchedule': 'Places et horaire',
  'tf.sectionScheduleHint': 'Combien jouent, quand ça commence et comment les joueurs arrivent.',
  'tf.sectionTable': 'Règles de table',
  'tf.sectionTableHint': 'Ce qui se passe pendant les parties : temps de chaque joueur, warnings, déconnexion et diffusion.',
  'tf.sectionTicket': 'Billet',
  'tf.sectionTicketHint': 'Qui peut s’inscrire et ouvrir le lobby.',
  'tf.sectionOfficial': 'Tournoi de l’équipe',
  'tf.sectionOfficialHint': 'Seuls les administrateurs du site voient cette partie.',
  'tp.factFormat': 'Format',
  'tp.factStructure': 'Structure',
  'tp.factPlayers': 'Inscrits',
  'tp.factOrganizer': 'Organisation',
  'tp.factStart': 'Début',
};

export default tourform;
