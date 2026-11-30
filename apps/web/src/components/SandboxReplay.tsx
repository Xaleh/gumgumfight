// Sandbox de regras: começar de um turno de um replay. Lê o .json do replay (o mesmo arquivo de
// "Assistir replay"), refaz a partida uma vez e lista o começo de cada turno; o turno escolhido vira a
// mesa do editor (`sandboxFromState` no motor), que a pessoa ainda pode mexer antes de jogar.

import { createGame, type PlayerId, type ReplayTurnStart, replayTurnStarts, type SandboxSpec, sandboxFromState } from '@gumgum/engine';
import { useEffect, useState } from 'react';
import { setupFromReplayText } from '../game/setup';
import { useT } from '../i18n';

/** A mesa escolhida e o que o editor avisa sobre ela. */
export interface ReplayTable {
  spec: SandboxSpec;
  turn: number;
  names: [string, string];
  /** Havia efeitos em andamento que a mesa não leva. */
  lingering: boolean;
}

interface Loaded {
  file: string;
  names: [string, string];
  starts: ReplayTurnStart[];
}

export function SandboxReplay({ onPick, onClose }: { onPick: (table: ReplayTable) => void; onClose: () => void }) {
  const t = useT();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [over, setOver] = useState(false);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const open = async (file: File) => {
    setBusy(true);
    setError(null);
    setLoaded(null);
    try {
      const setup = await setupFromReplayText(await file.text());
      const starts = replayTurnStarts(createGame(setup.config), setup.script ?? []);
      const names = setup.config.players.map((p) => p.name) as [string, string];
      setLoaded({ file: file.name, names, starts });
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  const pick = (start: ReplayTurnStart) => {
    const { spec, lingering } = sandboxFromState(start.state);
    onPick({ spec, turn: start.turn, names: loaded!.names, lingering });
  };

  const sideName = (p: PlayerId) => (p === 0 ? t('sandbox.sideA') : t('sandbox.sideB'));

  return (
    <div className="modal-backdrop sheet-backdrop page-sheet centered" onClick={onClose}>
      <div className="sheet replay-sheet sandbox-replay" role="dialog" aria-modal="true" aria-label={t('sandbox.replayTitle')} onClick={(e) => e.stopPropagation()}>
        <div className="sheet-head">
          <h3>{t('sandbox.replayTitle')}</h3>
          <button className="zoom-close static" onClick={onClose} aria-label={t('common.close')}>
            ✕
          </button>
        </div>
        <div className="sheet-body">
          <label
            className={['replay-drop', over ? 'over' : '', loaded ? 'small' : ''].join(' ')}
            onDragOver={(e) => {
              e.preventDefault();
              setOver(true);
            }}
            onDragLeave={() => setOver(false)}
            onDrop={(e) => {
              e.preventDefault();
              setOver(false);
              const f = e.dataTransfer.files[0];
              if (f) void open(f);
            }}
          >
            <input
              type="file"
              accept="application/json,.json"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                // Limpa para dar para escolher o mesmo arquivo de novo.
                e.target.value = '';
                if (f) void open(f);
              }}
            />
            <b>{busy ? t('common.loading') : loaded ? t('replay.changeFile') : t('replay.chooseFile')}</b>
            <span>{loaded ? loaded.file : t('replay.dropHint')}</span>
          </label>
          {!loaded && !error && <p className="muted small">{t('sandbox.replayIntro')}</p>}
          {error && <div className="error">{error}</div>}

          {loaded && (
            <>
              <p className="muted small">
                {t('sandbox.replaySides', { a: loaded.names[0], b: loaded.names[1], sideA: sideName(0), sideB: sideName(1) })}
              </p>
              {loaded.starts.length === 0 ? (
                <p className="error">{t('sandbox.replayNoTurns')}</p>
              ) : (
                <ul className="sandbox-replay-turns" aria-label={t('sandbox.replayTurns')}>
                  {loaded.starts.map((s) => {
                    const [a, b] = s.state.players;
                    return (
                      <li key={s.at}>
                        <button type="button" className="sandbox-replay-turn" onClick={() => pick(s)}>
                          <b>{t('sandbox.replayTurn', { n: s.turn })}</b>
                          <span className={`sandbox-replay-who p${s.active}`}>{t('sandbox.replayPlays', { name: loaded.names[s.active] })}</span>
                          <span className="muted small">
                            {t('sandbox.replayStats', { lifeA: a.life.length, lifeB: b.life.length, handA: a.hand.length, handB: b.hand.length })}
                          </span>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </>
          )}
        </div>
      </div>
    </div>
  );
}
