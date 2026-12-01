// O Judge ou o organizador define o vencedor de uma partida pendente sem jogo (mesa do lobby e sala em
// espera): escolhe quem venceu e confirma num segundo passo, para um clique errado não lançar resultado.
// Se quem perde ainda não entrou na sala, a derrota pode ser por ausência (W.O.), que conta para o limite
// de ausências do torneio; a mesa com um só ausente ganha o atalho "Dar W.O. a …".

import { useEffect, useState } from 'react';
import { api, type LobbyTable, type TournamentDetail, type TournamentLobby } from '../api';
import { useT } from '../i18n';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export function DecideMatch({
  id,
  m,
  noShowLimit,
  onDone,
}: {
  /** O torneio. */
  id: string;
  m: LobbyTable;
  /** Ausências que tiram o jogador do torneio (para o aviso da confirmação). */
  noShowLimit: number;
  /** Resultado lançado: o torneio atualizado. */
  onDone: (t: TournamentDetail) => void;
}) {
  const tr = useT();
  const [open, setOpen] = useState(false);
  const [winner, setWinner] = useState<string | null>(null);
  const [noShow, setNoShow] = useState(false);
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  if (!m.p2) return null;
  const sides = [m.p1, m.p2];
  const won = sides.find((s) => s.userId === winner) ?? null;
  const lost = won ? sides.find((s) => s.userId !== winner)! : null;
  const missing = sides.filter((s) => s.missing);

  const pick = (userId: string) => {
    const loser = sides.find((s) => s.userId !== userId)!;
    setWinner(userId);
    // Quem perde não apareceu: a derrota por ausência já vem marcada (dá para desmarcar).
    setNoShow(Boolean(loser.missing));
    setError(null);
    setOpen(true);
  };
  const cancel = () => {
    setOpen(false);
    setWinner(null);
    setNote('');
    setError(null);
  };
  const confirm = async () => {
    if (!won || !lost) return;
    setBusy(true);
    setError(null);
    try {
      const next = await api.tournaments.decide(id, m.id, won.userId, noShow && Boolean(lost.missing), note.trim() || undefined);
      cancel();
      onDone(next);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  if (!open) {
    return (
      <div className="btn-row decide-match">
        {missing.length === 1 && (
          <button className="btn small" onClick={() => pick(sides.find((s) => !s.missing)!.userId)}>
            {tr('ops.walkoverTo', { name: missing[0].name })}
          </button>
        )}
        <button className="btn small" onClick={() => setOpen(true)}>
          {tr('ops.decide')}
        </button>
      </div>
    );
  }
  if (!won || !lost) {
    return (
      <div className="tour-confirm decide-match" role="group" aria-label={tr('ops.decide')}>
        <p className="small">{tr('ops.decideWho')}</p>
        <div className="btn-row">
          {sides.map((s) => (
            <button key={s.userId} className="btn small" onClick={() => pick(s.userId)}>
              {tr('ops.decideWinner', { name: s.name })}
            </button>
          ))}
          <button className="btn small" onClick={cancel}>
            {tr('common.cancel')}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="tour-confirm decide-match" role="group" aria-label={tr('ops.decide')}>
      <p className="small">
        <b>{tr('ops.decideConfirm', { winner: won.name, loser: lost.name })}</b>
      </p>
      {lost.missing && (
        <label className="check small">
          <input type="checkbox" checked={noShow} onChange={(e) => setNoShow(e.target.checked)} />
          {tr('ops.decideNoShow', { name: lost.name, limit: noShowLimit })}
        </label>
      )}
      <input
        className="admin-search"
        value={note}
        maxLength={300}
        placeholder={tr('ops.decideNote')}
        aria-label={tr('ops.decideNote')}
        onChange={(e) => setNote(e.target.value)}
      />
      {error && <div className="error small">{error}</div>}
      <div className="btn-row">
        <button className="btn small primary" disabled={busy} onClick={() => void confirm()}>
          {tr('ops.confirmResult')}
        </button>
        <button className="btn small" disabled={busy} onClick={cancel}>
          {tr('common.cancel')}
        </button>
      </div>
    </div>
  );
}

/**
 * O Judge (ou o organizador) dentro de uma sala de torneio que ainda espera um dos jogadores: quem está
 * nela e as ações da mesa (dar o W.O. a quem não apareceu, definir o vencedor). Com o resultado lançado, o
 * servidor fecha a sala e esta tela vira o aviso de partida encerrada.
 */
export function JudgeWaiting({ tournamentId, matchId, inRoom }: { tournamentId: string; matchId: number; inRoom: string[] }) {
  const tr = useT();
  const [lobby, setLobby] = useState<TournamentLobby | null>(null);
  useEffect(() => {
    let stop = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const load = () =>
      api.tournaments
        .lobby(tournamentId)
        .then((d) => !stop && setLobby(d))
        .catch(() => undefined)
        .finally(() => {
          if (!stop) timer = setTimeout(load, 4000);
        });
    void load();
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [tournamentId]);
  const m = lobby?.tables.find((x) => x.id === matchId);
  if (!lobby?.viewer.judge || !m || !m.p2 || m.result) return null;
  return (
    <div className="judge-waiting">
      {inRoom.length > 0 && (
        <p className="small">
          <b>{tr('judgeWait.inRoom', { name: inRoom.join(', ') })}</b>
        </p>
      )}
      <p className="muted small">{tr('judgeWait.hint')}</p>
      <DecideMatch id={tournamentId} m={m} noShowLimit={lobby.noShowLimit ?? 2} onDone={() => undefined} />
    </div>
  );
}
