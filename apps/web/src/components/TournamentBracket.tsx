// Chave da primeira rodada montada pelo organizador, no lugar do sorteio (só no torneio privado em
// eliminação simples, antes do início). O organizador vê as mesas na ordem da chave e troca duas vagas de
// lugar com dois toques: jogador com jogador, ou jogador com bye. Os vencedores de mesas vizinhas (1 e 2,
// 3 e 4…) se cruzam na fase seguinte, então as mesas aparecem agrupadas de duas em duas.
//
// A chave salva vale para os inscritos daquele momento; se alguém entra ou sai depois, o servidor a ajusta
// sem sorteio e manda a chave já ajustada (`bracket.changed`), para o organizador conferir antes de começar.

import { useState } from 'react';
import { api, ApiError, type TournamentBracket, type TournamentDetail } from '../api';
import { useT } from '../i18n';
import { type BracketSlots, bracketTables, shuffleSlots, swapSlots } from '../tourBracket';

// Neste arquivo `t` é o torneio; a função de tradução (`useT()`) se chama `tr`.

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function BracketPanel({
  t,
  bracket,
  busy,
  onChanged,
}: {
  t: TournamentDetail;
  bracket: TournamentBracket;
  /** Outra ação do torneio em andamento na página. */
  busy: boolean;
  /** O torneio atualizado (chave salva, desfeita ou relida). */
  onChanged: (t: TournamentDetail) => void;
}) {
  const tr = useT();
  /** A chave em edição (null = só mostrando). */
  const [draft, setDraft] = useState<BracketSlots | null>(null);
  /** A primeira vaga tocada, à espera da segunda para a troca. */
  const [picked, setPicked] = useState<number | null>(null);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const locked = busy || working;
  const names = new Map(t.players.map((p) => [p.userId, p.name]));
  const nameOf = (id: string | null) => (id === null ? tr('tour.bye') : (names.get(id) ?? '?'));

  const act = async (fn: () => Promise<void>) => {
    setWorking(true);
    setError(null);
    try {
      await fn();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setWorking(false);
    }
  };
  const edit = (slots: BracketSlots | null) => {
    setDraft(slots);
    setPicked(null);
  };
  /** Abre o editor com os inscritos de agora (a página não se atualiza sozinha antes do início). */
  const open = () =>
    act(async () => {
      const fresh = await api.tournaments.get(t.id);
      onChanged(fresh);
      edit(fresh.bracket?.slots ?? null);
    });
  const save = (slots: BracketSlots) =>
    act(async () => {
      try {
        onChanged(await api.tournaments.saveBracket(t.id, slots));
        edit(null);
      } catch (e) {
        // Alguém entrou ou saiu enquanto a chave era montada: o editor recomeça da chave ajustada aos inscritos de agora.
        if (e instanceof ApiError && e.errorCode === 'bracketOutOfDate') {
          const fresh = await api.tournaments.get(t.id).catch(() => null);
          if (fresh) {
            onChanged(fresh);
            edit(fresh.bracket?.slots ?? null);
          }
        }
        throw e;
      }
    });
  const reset = () => {
    if (!window.confirm(tr('bracket.resetConfirm'))) return;
    void act(async () => {
      onChanged(await api.tournaments.resetBracket(t.id));
      edit(null);
    });
  };
  const pick = (index: number) => {
    if (!draft) return;
    setError(null);
    if (picked === null || picked === index) return setPicked(picked === null ? index : null);
    const next = swapSlots(draft, picked, index);
    if (next) setDraft(next);
    else setError(tr('bracket.emptyTable'));
    setPicked(null);
  };

  const slots = draft ?? (bracket.manual ? bracket.slots : null);
  const tables = slots ? bracketTables(slots) : [];
  /** Mesas agrupadas de duas em duas: os vencedores de cada par se enfrentam na fase seguinte. */
  const pairs: Array<typeof tables> = [];
  for (let i = 0; i < tables.length; i += 2) pairs.push(tables.slice(i, i + 2));
  const enough = t.players.length >= 2;

  return (
    <div className="tour-late tour-bracket">
      <h3>{tr('bracket.title')}</h3>
      <p className="small">
        <b>{bracket.manual ? tr('bracket.statusManual') : tr('bracket.statusDraw')}</b> · <span className="muted">{tr('bracket.hint')}</span>
      </p>
      {!enough && <p className="small muted">{tr('bracket.needTwo')}</p>}
      {bracket.changed && !draft && <p className="small tour-bracket-warn">⚠ {tr('bracket.changed')}</p>}
      {draft && <p className="small">{tr('bracket.editHint')}</p>}
      {slots && (
        <ol className={`tour-bracket-pairs${draft ? ' editing' : ''}`}>
          {pairs.map((pair) => (
            <li key={pair[0].table} className="tour-bracket-pair">
              {pair.map((table) => (
                <div key={table.table} className="tour-bracket-table">
                  <span className="tour-bracket-no">{tr('tour.tableN', { n: table.table })}</span>
                  {table.slots.map(({ index, id }, side) => [
                    side === 1 && (
                      <span key="x" className="muted" aria-hidden="true">
                        ×
                      </span>
                    ),
                    draft ? (
                      <button
                        key={index}
                        type="button"
                        className={`tour-bracket-slot${id === null ? ' bye' : ''}${picked === index ? ' on' : ''}`}
                        aria-pressed={picked === index}
                        aria-label={tr('bracket.slot', { table: table.table, name: nameOf(id) })}
                        disabled={locked}
                        onClick={() => pick(index)}
                      >
                        {nameOf(id)}
                      </button>
                    ) : (
                      <span key={index} className={`tour-bracket-slot${id === null ? ' bye' : ''}`}>
                        {nameOf(id)}
                      </span>
                    ),
                  ])}
                </div>
              ))}
              {pair.length === 2 && <span className="tour-bracket-meet muted">{tr('bracket.winnersMeet', { a: pair[0].table, b: pair[1].table })}</span>}
            </li>
          ))}
        </ol>
      )}
      {error && (
        <div className="error" role="alert">
          {error}
        </div>
      )}
      <div className="btn-row">
        {draft ? (
          <>
            <button type="button" className="btn small primary" disabled={locked} onClick={() => save(draft)}>
              {tr('bracket.save')}
            </button>
            <button type="button" className="btn small" disabled={locked} onClick={() => edit(shuffleSlots(draft))}>
              {tr('bracket.shuffle')}
            </button>
            <button
              type="button"
              className="btn small"
              disabled={locked}
              onClick={() => {
                edit(null);
                setError(null);
              }}
            >
              {tr('common.cancel')}
            </button>
          </>
        ) : (
          <>
            <button type="button" className="btn small" disabled={locked || !enough} onClick={open}>
              {bracket.manual ? tr('bracket.edit') : tr('bracket.build')}
            </button>
            {bracket.manual && (
              <button type="button" className="btn small" disabled={locked} onClick={reset}>
                {tr('bracket.reset')}
              </button>
            )}
          </>
        )}
      </div>
      {(draft || bracket.manual) && <p className="small muted">{tr('bracket.lateHint')}</p>}
    </div>
  );
}
