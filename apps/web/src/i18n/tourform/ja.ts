// 大会フォームのテキスト（日本語）。

import type tourformPtBR from './pt-BR';

const tourform: Record<keyof typeof tourformPtBR, string> = {
  'tf.optional': '任意',
  'tf.sectionInfo': '基本情報',
  'tf.sectionInfoHint': '大会ページでプレイヤーが読む名前とルール。',
  'tf.sectionFormat': 'フォーマットとカード',
  'tf.sectionFormatHint': '参加登録できるデッキ。',
  'tf.sectionStructure': '形式',
  'tf.sectionStructureHint': '対戦の組み方と、各シリーズの試合数。',
  'tf.sectionSchedule': '定員と日時',
  'tf.sectionScheduleHint': '参加人数、開始日時、プレイヤーの集合方法。',
  'tf.sectionTable': '卓のルール',
  'tf.sectionTableHint': '試合中のこと：持ち時間、警告、切断、配信。',
  'tf.sectionTicket': 'チケット',
  'tf.sectionTicketHint': '参加登録とロビーを利用できる人。',
  'tf.sectionOfficial': 'チーム大会',
  'tf.sectionOfficialHint': 'サイトの管理者だけに表示されます。',
  'tp.factFormat': 'フォーマット',
  'tp.factStructure': '形式',
  'tp.factPlayers': '参加者',
  'tp.factOrganizer': '主催',
  'tp.factStart': '開始',
};

export default tourform;
