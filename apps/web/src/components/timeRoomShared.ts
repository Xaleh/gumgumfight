// O que as áreas da seção "Sala do Tempo" dividem: o deck lembrado entre uma visita e outra e o resumo de um aviso longo.

/** O último deck usado na seção (no treino ou no torneio expresso). */
export const LAST_DECK = 'gumgum.timeroom.deck';
/** O deck equipado na tela inicial: a sugestão de quem ainda não treinou por aqui. */
const HOME_DECKS = 'gumgum.lastDecks';

export const readLocal = (key: string): string | null => {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
};
export const writeLocal = (key: string, value: string) => {
  try {
    localStorage.setItem(key, value);
  } catch {
    /* sem armazenamento local */
  }
};

/** Os decks a sugerir, em ordem: o último usado na seção e o equipado na tela inicial. */
export function rememberedDecks(): string[] {
  let home: string | undefined;
  try {
    home = (JSON.parse(readLocal(HOME_DECKS) ?? '[]') as string[])[0];
  } catch {
    home = undefined;
  }
  return [readLocal(LAST_DECK), home].filter((id): id is string => Boolean(id));
}

/** A primeira linha de um aviso longo (um deck fora das regras lista carta por carta), com a conta das demais. */
export function firstLine(text: string | null): string | null {
  if (!text) return null;
  const lines = text.split('\n').filter((l) => l.trim());
  return lines.length > 1 ? `${lines[0]} (+${lines.length - 1})` : (lines[0] ?? null);
}
