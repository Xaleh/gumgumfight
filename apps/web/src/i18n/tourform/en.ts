// Tournament form texts (English).

import type tourformPtBR from './pt-BR';

const tourform: Record<keyof typeof tourformPtBR, string> = {
  'tf.optional': 'optional',
  'tf.sectionInfo': 'Details',
  'tf.sectionInfoHint': 'The name and rules players read on the tournament page.',
  'tf.sectionFormat': 'Format and cards',
  'tf.sectionFormatHint': 'Which decks can register.',
  'tf.sectionStructure': 'Structure',
  'tf.sectionStructureHint': 'How players face each other and how many games each series has.',
  'tf.sectionSchedule': 'Seats and schedule',
  'tf.sectionScheduleHint': 'How many play, when it starts and how players arrive.',
  'tf.sectionTable': 'Table rules',
  'tf.sectionTableHint': 'What happens during the games: each player\'s time, warnings, disconnections and streaming.',
  'tf.sectionTicket': 'Ticket',
  'tf.sectionTicketHint': 'Who can register and open the lobby.',
  'tf.sectionOfficial': 'Team tournament',
  'tf.sectionOfficialHint': 'Only site administrators see this part.',
  'tp.factFormat': 'Format',
  'tp.factStructure': 'Structure',
  'tp.factPlayers': 'Players',
  'tp.factOrganizer': 'Organizer',
  'tp.factStart': 'Starts',
};

export default tourform;
