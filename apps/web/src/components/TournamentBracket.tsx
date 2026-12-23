// Chave da primeira rodada montada pelo organizador, no lugar do sorteio (só no torneio privado em
// eliminação simples, antes do início). O organizador vê as mesas na ordem da chave e troca duas vagas de
// lugar com dois toques: jogador com jogador, ou jogador com bye. Os vencedores de mesas vizinhas (1 e 2,
// 3 e 4…) se cruzam na fase seguinte, então as mesas aparecem agrupadas de duas em duas.
//
// A chave salva vale para os inscritos daquele momento; se alguém entra ou sai depois, o servidor a ajusta
// sem sorteio e manda a chave já ajustada (`bracket.changed`), para o organizador conferir antes de começar.

//
// A chave aparece em árvore (`BracketTreeView`): metade das mesas de cada lado e a final no centro; em tela
// estreita, as fases em fila, da primeira até a final. A mesma árvore mostra a eliminatória em andamento
// (página do torneio, aba das rodadas): as vagas se preenchem conforme as mesas acabam.

import { useState } from 'react';
import { api, ApiError, type TournamentBracket, type TournamentDetail } from '../api';
import { useMediaQuery } from '../hooks/useMediaQuery';
import { type Translate, useT } from '../i18n';
import {
  type BracketSlots,
  type BracketTree,
  type TreeMatch,
  type TreeSlot,
  shuffleSlots,
  slotSeeds,
  swapSlots,
  treeFromRounds,
  treeFromSlots,
} from '../tourBracket';

// Neste arquivo `t` é o torneio; a função de tradução (`useT()`) se chama `tr`.

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** Nome da fase pelo número de vagas (mesma regra do servidor e da lista de rodadas). */
function phaseTitle(tr: Translate, size: number): string {
  if (size <= 2) return tr('tour.phase.final');
  if (size === 4) return tr('tour.phase.semi');
  if (size === 8) return tr('tour.phase.quarter');
  if (size === 16) return tr('tour.phase.r16');
  return tr('tour.phase.roundOf', { n: size });
}

/** A árvore só se desenha até este tamanho de fase (vagas): numa chave maior, ela começa mais adiante. */
const TREE_MAX_SLOTS = 64;

/**
 * A árvore da eliminatória de um torneio já começado (null = não há o que desenhar: ainda no suíço, Sala do
 * Tempo, ou uma chave que não fecha; aí fica só a lista por fase).
 */
export function liveTree(t: TournamentDetail): BracketTree | null {
  if (t.chamber) return null;
  const elim = t.rounds.filter((r) => r.stage === 'elim');
  const tables = (r: (typeof elim)[number]) => r.matches.filter((m) => !m.third).length;
  const from = elim.findIndex((r) => tables(r) * 2 <= TREE_MAX_SLOTS);
  if (from < 0) return null;
  const shown = elim.slice(from);
  if (shown.some((r) => r.tables !== undefined && r.tables !== tables(r))) return null;
  return treeFromRounds(
    shown.map((r) => ({
      round: r.round,
      matches: r.matches.map((m) => ({
        id: m.id,
        table: m.table,
        ...(m.third ? { third: true } : {}),
        p1: m.p1.userId,
        p2: m.p2?.userId ?? null,
        wins: m.wins,
        result: m.result,
        winner: m.winner,
        live: !m.result && m.room === 'playing',
      })),
    })),
    Boolean(t.thirdPlace),
  );
}

/** Montagem da chave: as vagas da primeira fase viram botões (dois toques trocam duas de lugar). */
interface TreeEdit {
  picked: number | null;
  locked: boolean;
  onPick: (index: number) => void;
}

export function BracketTreeView({
  tree,
  names,
  seeds,
  sides = false,
  you = null,
  edit,
  onOpen,
}: {
  tree: BracketTree;
  /** Nome de cada jogador, por id. */
  names: ReadonlyMap<string, string>;
  /** Número do cabeça de chave de cada jogador, por id (sem: não se mostram). */
  seeds?: ReadonlyMap<string, number> | null;
  /** Duas chaves com numeração própria: cada lado ganha o seu título. */
  sides?: boolean;
  /** Quem está vendo (as partidas dele ficam em destaque). */
  you?: string | null;
  edit?: TreeEdit;
  /** Abre a rodada da partida tocada na lista. */
  onOpen?: (round: number) => void;
}) {
  const tr = useT();
  const wide = useMediaQuery('(min-width: 900px)');
  const last = tree.columns.length - 1;
  /** Em tela larga, a chave se abre para os dois lados da final (a partir das semifinais). */
  const mirrored = wide && last >= 1;

  const slotText = (s: TreeSlot) => {
    if (s.id) return names.get(s.id) ?? '?';
    if (s.from) return tr(s.from.loser ? 'bracket.loserOf' : 'bracket.winnerOf', { n: s.from.table });
    return s.bye ? tr('tour.bye') : '—';
  };
  const row = (m: TreeMatch, s: TreeSlot, side: number) => {
    const seed = s.id ? seeds?.get(s.id) : undefined;
    const cls = [
      'bt-row',
      s.id ? '' : 'tbd',
      m.winner && s.id === m.winner ? 'won' : '',
      m.done && s.id && s.id !== m.winner ? 'lost' : '',
      you && s.id === you ? 'you' : '',
      edit && s.index !== undefined && edit.picked === s.index ? 'on' : '',
    ]
      .filter(Boolean)
      .join(' ');
    const body = (
      <>
        {seed !== undefined && (
          <span className="bt-seed" title={tr('bracket.seedN', { n: seed })}>
            {seed}
          </span>
        )}
        <span className="bt-name" title={s.id ? slotText(s) : undefined}>
          {slotText(s)}
        </span>
        {m.wins && <span className="bt-score">{m.wins[side]}</span>}
      </>
    );
    return edit && s.index !== undefined ? (
      <button
        key={side}
        type="button"
        className={cls}
        aria-pressed={edit.picked === s.index}
        aria-label={tr('bracket.slot', { table: m.table, name: slotText(s) })}
        disabled={edit.locked}
        onClick={() => edit.onPick(s.index!)}
      >
        {body}
      </button>
    ) : (
      <span key={side} className={cls}>
        {body}
      </span>
    );
  };
  const box = (m: TreeMatch, label?: string) => {
    const cls = ['bt-match', m.live ? 'live' : '', m.done ? 'done' : ''].filter(Boolean).join(' ');
    const inner = (
      <>
        <span className="bt-table">
          {label ?? tr('tour.tableN', { n: m.table })}
          {m.live && <span className="bt-live"> · {tr('bracket.live')}</span>}
        </span>
        {m.slots.map((s, side) => row(m, s, side))}
      </>
    );
    return !edit && onOpen && m.round !== null ? (
      <button type="button" className={cls} onClick={() => onOpen(m.round!)}>
        {inner}
      </button>
    ) : (
      <div className={cls}>{inner}</div>
    );
  };
  /** Uma fase (ou a metade dela que fica deste lado da final). */
  const column = (c: number, matches: TreeMatch[]) => (
    <div className="bt-col" key={c}>
      <div className="bt-col-h">{phaseTitle(tr, tree.columns[c].length * 2)}</div>
      <div className="bt-col-body">
        {matches.map((m) => (
          <div key={m.pos} className={['bt-cell', c > 0 ? 'in' : '', matches.length === 1 ? 'out-flat' : m.pos % 2 === 0 ? 'out-top' : 'out-bottom'].join(' ')}>
            {box(m)}
          </div>
        ))}
      </div>
    </div>
  );
  const feeders = tree.columns.slice(0, last);
  const half = (side: 'left' | 'right') => {
    const cols = feeders.map((matches, c) => column(c, mirrored ? (side === 'left' ? matches.slice(0, matches.length / 2) : matches.slice(matches.length / 2)) : matches));
    return (
      <div className={`bt-half ${side}`}>
        {sides && mirrored && <div className="bt-side-h">{tr(side === 'left' ? 'bracket.sideA' : 'bracket.sideB')}</div>}
        <div className="bt-cols">{side === 'left' ? cols : cols.reverse()}</div>
      </div>
    );
  };
  const final = tree.columns[last][0];

  return (
    <div className="bt-scroll">
      <div className={['bt', mirrored ? 'mirrored' : 'linear', last >= 3 ? 'big' : '', sides && mirrored ? 'with-sides' : ''].filter(Boolean).join(' ')}>
        {last >= 1 && half('left')}
        <div className="bt-center">
          <div className="bt-col-h">{phaseTitle(tr, 2)}</div>
          <div className="bt-center-body">
            <div className="bt-champion">
              {tree.champion && (
                <>
                  <span className="bt-trophy" aria-hidden="true">
                    🏆
                  </span>
                  <b>{names.get(tree.champion) ?? '?'}</b>
                  <span className="muted small">{tr('bracket.champion')}</span>
                </>
              )}
            </div>
            <div className={['bt-cell', 'bt-final', last >= 1 ? 'in' : '', mirrored ? 'in-right' : ''].filter(Boolean).join(' ')}>{box(final)}</div>
            <div className="bt-third">
              {tree.third && (
                <>
                  <span className="bt-third-h">{tr('tour.thirdPlace')}</span>
                  {box(tree.third)}
                </>
              )}
            </div>
          </div>
        </div>
        {mirrored && half('right')}
      </div>
    </div>
  );
}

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
  /** Em edição: cada metade da chave com a sua numeração de cabeças de chave. */
  const [sides, setSides] = useState(Boolean(bracket.sides));
  const locked = busy || working;
  const names = new Map(t.players.map((p) => [p.userId, p.name]));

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
  const edit = (slots: BracketSlots | null, twoSides = Boolean(bracket.sides)) => {
    setDraft(slots);
    setPicked(null);
    setSides(twoSides);
  };
  /** Abre o editor com os inscritos de agora (a página não se atualiza sozinha antes do início). */
  const open = () =>
    act(async () => {
      const fresh = await api.tournaments.get(t.id);
      onChanged(fresh);
      edit(fresh.bracket?.slots ?? null, Boolean(fresh.bracket?.sides));
    });
  const save = (slots: BracketSlots) =>
    act(async () => {
      try {
        onChanged(await api.tournaments.saveBracket(t.id, slots, sides));
        edit(null, sides);
      } catch (e) {
        // Alguém entrou ou saiu enquanto a chave era montada: o editor recomeça da chave ajustada aos inscritos de agora.
        if (e instanceof ApiError && e.errorCode === 'bracketOutOfDate') {
          const fresh = await api.tournaments.get(t.id).catch(() => null);
          if (fresh) {
            onChanged(fresh);
            edit(fresh.bracket?.slots ?? null, sides);
          }
        }
        throw e;
      }
    });
  const reset = () => {
    if (!window.confirm(tr('bracket.resetConfirm'))) return;
    void act(async () => {
      onChanged(await api.tournaments.resetBracket(t.id));
      edit(null, false);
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
  const tree = slots ? treeFromSlots(slots, Boolean(t.thirdPlace)) : null;
  const twoSides = draft ? sides : Boolean(bracket.sides);
  /** O número do cabeça de chave de cada jogador é o da vaga em que ele está. */
  const seeds = new Map<string, number>();
  if (slots) slotSeeds(slots.length, twoSides).forEach((n, i) => slots[i] && seeds.set(slots[i]!, n));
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
      {slots && t.seedChoice && <p className="small muted">{tr('bracket.seedChoiceNote')}</p>}
      {tree && (
        <BracketTreeView
          tree={tree}
          names={names}
          seeds={seeds}
          sides={twoSides}
          edit={draft ? { picked, locked, onPick: pick } : undefined}
        />
      )}
      {draft && draft.length >= 4 && (
        <label className="tour-bracket-sides small">
          <input type="checkbox" checked={sides} disabled={locked} onChange={(e) => setSides(e.target.checked)} />
          <span>
            <b>{tr('bracket.sidesOption')}</b> <span className="muted">{tr('bracket.sidesHint')}</span>
          </span>
        </label>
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
            <button type="button" className="btn small" disabled={locked} onClick={() => edit(shuffleSlots(draft), sides)}>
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
