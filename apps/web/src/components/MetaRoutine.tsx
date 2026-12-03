// Rotina do meta (docs/plano-rotina-do-meta.md), para o Dev: o estado do pacote semanal, o botão de gerar agora e os
// rascunhos de guia à espera da revisão. O Dev responde os pontos de cada rascunho e marca como revisado; a sessão
// agendada lê as respostas na noite seguinte e publica o guia para o Time.

import { useEffect, useState } from 'react';
import { api, type GuideReview, type MetaPackStatus } from '../api';
import { type Locale, type MessageKey, useLocale, useT } from '../i18n';
import { fmtDate, fmtDateTime } from '../i18n/format';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

/** O nome do dia da semana (0 = domingo) no idioma da interface. 04/01/2026 é um domingo. */
const weekdayName = (weekday: number, locale: Locale) => new Intl.DateTimeFormat(locale, { weekday: 'long', timeZone: 'UTC' }).format(new Date(Date.UTC(2026, 0, 4 + weekday)));

export function MetaRoutine() {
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
          <DraftReview key={`${g.id}:${g.round}`} guide={g} onSaved={(saved) => setGuides((list) => list?.map((x) => (x.id === saved.id ? saved : x)) ?? null)} />
        ))}
      </div>
    </section>
  );
}

/** Um rascunho: o texto, os pontos a conferir com a resposta de cada um, as observações e a marca de revisado. */
function DraftReview({ guide, onSaved }: { guide: GuideReview; onSaved: (g: GuideReview) => void }) {
  const t = useT();
  const locale = useLocale();
  const [open, setOpen] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>(guide.answers);
  const [notes, setNotes] = useState(guide.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  const reviewed = guide.status === 'reviewed';
  const dirty = notes.trim() !== (guide.notes ?? '') || guide.questions.some((q) => (answers[q.id] ?? '').trim() !== (guide.answers[q.id] ?? ''));
  const unanswered = guide.questions.filter((q) => !(answers[q.id] ?? '').trim()).length;
  const save = async (mark?: boolean) => {
    setBusy(true);
    setError(null);
    setSaved(false);
    try {
      // Todas as respostas vão juntas: a vazia apaga a que estava salva.
      const r = await api.meta.saveGuide(guide.id, {
        answers: Object.fromEntries(guide.questions.map((q) => [q.id, answers[q.id] ?? ''])),
        notes: notes.trim() ? notes : null,
        ...(mark === undefined ? {} : { reviewed: mark }),
      });
      setAnswers(r.answers);
      setNotes(r.notes ?? '');
      onSaved(r);
      setSaved(true);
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
      {open && (
        <div className="teambot-editor">
          <pre className="teambot-review meta-draft-guide">{guide.guide}</pre>
          {guide.questions.length > 0 && <b className="small">{t('teambot.draftQuestions')}</b>}
          {guide.questions.map((q, i) => (
            <label key={q.id}>
              <span>
                {i + 1}. {q.text}
              </span>
              <textarea
                value={answers[q.id] ?? ''}
                rows={3}
                maxLength={4000}
                placeholder={t('teambot.draftAnswer')}
                onChange={(e) => setAnswers((a) => ({ ...a, [q.id]: e.target.value }))}
              />
            </label>
          ))}
          <label>
            <b className="small">{t('teambot.draftNotes')}</b>
            <textarea value={notes} rows={4} maxLength={8000} placeholder={t('teambot.draftNotesPlaceholder')} onChange={(e) => setNotes(e.target.value)} />
          </label>
        </div>
      )}
      <div className="teambot-actions">
        <button className="btn small" onClick={() => setOpen(!open)}>
          {open ? t('teambot.draftClose') : t('teambot.draftOpen')}
        </button>
        {open && (
          <button className="btn small" disabled={busy || !dirty} onClick={() => save()}>
            {busy ? t('common.saving') : t('teambot.draftSave')}
          </button>
        )}
        {open && !reviewed && (
          <button className="btn small primary" disabled={busy} onClick={() => save(true)}>
            {t('teambot.draftMark')}
          </button>
        )}
        {reviewed && (
          <button className="btn small" disabled={busy} onClick={() => save(false)}>
            {t('teambot.draftUnmark')}
          </button>
        )}
        {saved && !dirty && <span className="muted small">{t('teambot.saved')}</span>}
        {error && <span className="error small">{error}</span>}
      </div>
    </article>
  );
}
