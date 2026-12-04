// Rotina do meta (docs/plano-rotina-do-meta.md), para o Dev: o estado do pacote semanal, o botão de gerar agora e os
// rascunhos de guia à espera da revisão. "Revisar no guia" abre o rascunho no guia visual (GuideDraftReview, uma área
// própria da Sala do Tempo), com cada
// ponto a conferir no capítulo de que fala; o Dev responde e marca como revisado, e a sessão agendada lê as respostas
// na noite seguinte e publica o guia para o Time.

import { useEffect, useState } from 'react';
import { api, type GuideReview, type MetaPackStatus } from '../api';
import { type Locale, type MessageKey, useLocale, useT } from '../i18n';
import { fmtDate, fmtDateTime } from '../i18n/format';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** O nome do dia da semana (0 = domingo) no idioma da interface. 04/01/2026 é um domingo. */
const weekdayName = (weekday: number, locale: Locale) => new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 0, 4 + weekday)));

export function MetaRoutine({ onReview }: { onReview: (id: string) => void }) {
  const t = useT();
  const locale = useLocale();
  const [status, setStatus] = useState<MetaPackStatus | null>(null);
  const [guides, setGuides] = useState<GuideReview[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [started, setStarted] = useState(false);
  const load = () =>
    Promise.all([api.meta.packs(), api.meta.guides()])
      .then(([p, g]) => {
        setStatus(p);
        setGuides(g.guides);
        setError(null);
      })
      .catch((e) => setError(errorText(e)));
  useEffect(() => {
    void load();
  }, []);
  const run = async () => {
    setBusy(true);
    setError(null);
    try {
      await api.meta.runPack();
      setStarted(true);
      setStatus((s) => (s ? { ...s, running: true } : s));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  const last = status?.packs[0];
  const replace = (saved: GuideReview) => setGuides((list) => list?.map((x) => (x.id === saved.id ? { ...saved, leaders: saved.leaders ?? x.leaders } : x)) ?? null);
  return (
    <section className="menu-card meta-routine">
      <h3>{t('teambot.routine')}</h3>
      <p className="muted small">{t('teambot.routineHelp')}</p>
      {error && <div className="error">{error}</div>}
      {status === null && !error && <p className="muted">{t('common.loading')}</p>}
      {status && (
        <>
          <p className="small">
            {last
              ? t('teambot.packLast', { date: fmtDateTime(last.createdAt, locale), source: t(`teambot.packSource.${last.source}` as MessageKey), n: last.leaders })
              : t('teambot.packNone')}
          </p>
          <p className="muted small">
            {status.enabled
              ? t('teambot.packSchedule', { weekday: weekdayName(status.schedule.weekday, locale), hour: status.schedule.hour, tz: status.schedule.timeZone })
              : t('teambot.packScheduleOff')}
          </p>
          {!status.token && <p className="error small">{t('teambot.packNoToken')}</p>}
          <div className="teambot-actions">
            <button className="btn small primary" disabled={busy || status.running} onClick={run}>
              {status.running ? t('teambot.packRunning') : t('teambot.packRun')}
            </button>
            <button className="btn small" disabled={busy} onClick={() => void load()}>
              {t('teambot.packRefresh')}
            </button>
            {started && status.running && <span className="muted small">{t('teambot.packStarted')}</span>}
          </div>
        </>
      )}
      <h4>{t('teambot.drafts')}</h4>
      <p className="muted small">{t('teambot.draftsHelp')}</p>
      {guides?.length === 0 && <p className="muted">{t('teambot.draftsEmpty')}</p>}
      <div className="teambot-items">
        {guides?.map((g) => (
          <DraftReview key={`${g.id}:${g.round}`} guide={g} onSaved={replace} onReview={() => onReview(g.id)} />
        ))}
      </div>
    </section>
  );
}

/** Um rascunho na lista: o nome, a rodada, o estado e quantos pontos faltam; a revisão abre no guia visual. */
function DraftReview({ guide, onSaved, onReview }: { guide: GuideReview; onSaved: (g: GuideReview) => void; onReview: () => void }) {
  const t = useT();
  const locale = useLocale();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reviewed = guide.status === 'reviewed';
  const unanswered = guide.questions.filter((q) => !(guide.answers[q.id] ?? '').trim()).length;
  const unmark = async () => {
    setBusy(true);
    setError(null);
    try {
      onSaved(await api.meta.saveGuide(guide.id, { reviewed: false }));
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };
  return (
    <article className="teambot-item meta-draft">
      <header>
        <b>{guide.name}</b>
        <span className="muted small">
          {guide.leader} · {t('teambot.draftRound', { date: /^\d{4}-\d{2}-\d{2}$/.test(guide.round) ? fmtDate(`${guide.round}T12:00:00Z`, locale) : guide.round })}
        </span>
        <span className={['role-tag', reviewed ? 'organizer' : 'dev'].join(' ')}>{t(`teambot.draftStatus.${guide.status}` as MessageKey)}</span>
        {reviewed && guide.reviewedAt && <span className="muted small">{t('teambot.draftReviewedAt', { date: fmtDateTime(guide.reviewedAt, locale) })}</span>}
        {!reviewed && unanswered > 0 && <span className="muted small">{t('teambot.draftUnanswered', { n: unanswered })}</span>}
      </header>
      <div className="teambot-actions">
        <button className="btn small primary" onClick={onReview}>
          {t('timeroom.review.open')}
        </button>
        {reviewed && (
          <button className="btn small" disabled={busy} onClick={() => void unmark()}>
            {t('teambot.draftUnmark')}
          </button>
        )}
        {error && <span className="error small">{error}</span>}
      </div>
    </article>
  );
}
