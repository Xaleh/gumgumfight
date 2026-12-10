// Revisão de um rascunho de guia dentro do guia visual (roadmap D15): o Dev lê o rascunho com a mesma cara do guia
// publicado (capítulos, confrontos em cartões) e responde cada ponto a conferir no capítulo de que ele fala, em vez de
// um texto corrido com as perguntas embaixo. As observações e a marca de revisado ficam no fim, e uma barra presa ao
// pé da tela mostra quantos pontos faltam e salva a qualquer momento. A rotina da noite lê as respostas como antes.

import { useEffect, useMemo, useState } from 'react';
import { api, type GuideReview } from '../api';
import { type MessageKey, useLocale, useT } from '../i18n';
import { fmtDate } from '../i18n/format';
import { CardMentionProvider } from './CardMentions';
import { GuideMatchups, parseMatchups } from './GuideMatchups';
import { Icon } from './Icons';
import { LeaderArt } from './LeaderArt';
import { type GuideSection, Markdown, splitGuide } from './Markdown';
import { BackButton, sectionIcon } from './TimeRoomGuide';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

type Question = GuideReview['questions'][number];

const NO_CARDS: NonNullable<GuideReview['cards']> = [];

const plain = (s: string) =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();

/** Os assuntos dos capítulos do guia (o modelo é o do Law), pelas palavras do título ou do ponto. */
const TOPICS: Array<[string, RegExp]> = [
  ['lista', /\b(lista|list)\b/],
  ['plano', /\b(plano|plan)\b/],
  ['comeca', /\b(comeca|comecar|quem|first|second)\b/],
  ['mulligan', /\bmulligan\b/],
  ['curva', /\b(curva|curve)\b/],
  ['matchups', /\b(matchups?|confrontos?)\b/],
  ['counter', /\b(counter|bloqueio|bloquear|block|blocker)\b/],
  ['ataque', /\b(ataque|atacar|attack|personagem|personagens)\b/],
  ['trigger', /\btrigger\b/],
  ['descarte', /\b(descarte|descartar|discard)\b/],
  ['lider', /\b(lider|leader|habilidade)\b/],
];

/** O assunto de um texto: o que aparece primeiro nele. */
export function topicOf(text: string): string | null {
  const s = plain(text);
  let best: [number, string] | null = null;
  for (const [topic, re] of TOPICS) {
    const m = re.exec(s);
    if (m && (!best || m.index < best[0])) best = [m.index, topic];
  }
  return best?.[1] ?? null;
}

/** O assunto de um ponto: pelo id ("quem-comeca", "lider-vida": a primeira palavra que tem assunto), senão pelo texto. */
export function questionTopic(q: Question): string | null {
  for (const word of q.id.split(/[-_]/)) {
    const t = topicOf(word);
    if (t) return t;
  }
  return topicOf(q.text);
}

/** O capítulo "Pontos a conferir" do rascunho: some na revisão, porque os pontos vão para os capítulos. */
export const isPointsSection = (title: string) => /pontos a conferir|points to check/.test(plain(title));

/**
 * Os capítulos do guia em formato de artigo, que juntam mais de um assunto: o começo de jogo fala de quem começa e do
 * mulligan, a defesa fala de Counter, bloqueio e Trigger, e assim por diante.
 */
const PHASES: Array<[RegExp, string[]]> = [
  [/^comeco de jogo\b|^early game\b/, ['comeca', 'mulligan']],
  [/^meio de jogo\b|^mid game\b/, ['lider', 'curva']],
  [/^plano de turnos\b|turn plan\b/, ['plano', 'curva']],
  [/^defesa\b|^defen[cs]e\b/, ['counter', 'trigger']],
  [/^detalhes\b|^details\b/, ['descarte', 'trigger', 'lider']],
];

/** Os assuntos de um capítulo: o do título e, no formato de artigo, os da fase de jogo. */
export function sectionTopics(title: string): string[] {
  if (isPointsSection(title)) return [];
  const s = plain(title);
  const own = topicOf(title);
  return [...(own ? [own] : []), ...PHASES.filter(([re]) => re.test(s)).flatMap(([, topics]) => topics)];
}

/** Cada ponto no capítulo do assunto dele; o que não tem capítulo fica para o fim. */
export function placeQuestions(sections: GuideSection[], questions: Question[]): { bySection: Map<number, Question[]>; rest: Question[] } {
  const bySection = new Map<number, Question[]>();
  const rest: Question[] = [];
  const topics = sections.map((s) => sectionTopics(s.title));
  for (const q of questions) {
    const t = questionTopic(q);
    // O capítulo que tem o assunto no título vem antes do que só o cobre pela fase de jogo.
    const direct = t ? topics.findIndex((list) => list[0] === t) : -1;
    const i = direct >= 0 || !t ? direct : topics.findIndex((list) => list.includes(t));
    if (i >= 0) bySection.set(i, [...(bySection.get(i) ?? []), q]);
    else rest.push(q);
  }
  return { bySection, rest };
}

export function GuideDraftReview({ guide, onSaved, onBack }: { guide: GuideReview; onSaved: (g: GuideReview) => void; onBack: () => void }) {
  const t = useT();
  const locale = useLocale();
  const [answers, setAnswers] = useState<Record<string, string>>(guide.answers);
  const [notes, setNotes] = useState(guide.notes ?? '');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);
  useEffect(() => {
    window.scrollTo({ top: 0 });
  }, [guide.id]);

  const parts = useMemo(() => splitGuide(guide.guide), [guide.guide]);
  const sections = useMemo(() => parts.sections.map((s, i) => ({ ...s, i })).filter((s) => !isPointsSection(s.title)), [parts]);
  const placed = useMemo(() => placeQuestions(parts.sections, guide.questions), [parts, guide.questions]);
  const leaders = guide.leaders ?? {};
  const own = leaders[guide.leader];
  const reviewed = guide.status === 'reviewed';
  const answered = guide.questions.filter((q) => (answers[q.id] ?? '').trim()).length;
  const total = guide.questions.length;
  const dirty = notes.trim() !== (guide.notes ?? '') || guide.questions.some((q) => (answers[q.id] ?? '').trim() !== (guide.answers[q.id] ?? ''));
  const number = new Map(guide.questions.map((q, i) => [q.id, i + 1]));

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
      onSaved({ ...r, leaders: r.leaders ?? guide.leaders });
      setSaved(true);
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  };

  const point = (q: Question) => {
    const done = Boolean((answers[q.id] ?? '').trim());
    return (
      <div key={q.id} className={['tr-review-q', done ? 'done' : ''].join(' ')}>
        <div className="tr-review-q-head">
          <span className="tr-review-q-tag">
            <Icon name={done ? 'check' : 'bulb'} size={14} />
            {t('timeroom.review.point', { n: number.get(q.id) ?? 0 })}
          </span>
          <b>{q.text}</b>
        </div>
        <textarea
          aria-label={q.text}
          value={answers[q.id] ?? ''}
          rows={3}
          maxLength={4000}
          placeholder={t('teambot.draftAnswer')}
          onChange={(e) => {
            setSaved(false);
            setAnswers((a) => ({ ...a, [q.id]: e.target.value }));
          }}
        />
      </div>
    );
  };

  return (
    <article className="tr-guide tr-review">
      <BackButton onBack={onBack} />
      <CardMentionProvider cards={guide.cards ?? NO_CARDS} ownLeader={guide.leader}>
        <header className="tr-guide-hero tr-review-hero">
          <div className="tr-review-leader">
            <LeaderArt name={own?.name ?? guide.name} image={own?.imageUrl} colors={own?.colors} />
          </div>
          <div className="tr-guide-head">
            <span className="tr-kicker">{t('timeroom.review.kicker')}</span>
            <h2>{guide.name}</h2>
            <div className="tr-chips">
              <span className={['tr-chip', 'strong', reviewed ? 'tr-review-done' : ''].join(' ')}>{t(`teambot.draftStatus.${guide.status}` as MessageKey)}</span>
              <span className="tr-chip">{guide.leader}</span>
              <span className="tr-chip">{t('teambot.draftRound', { date: /^\d{4}-\d{2}-\d{2}$/.test(guide.round) ? fmtDate(`${guide.round}T12:00:00Z`, locale) : guide.round })}</span>
            </div>
            <p className="muted small">{t('timeroom.review.help')}</p>
          </div>
        </header>

        <section className="tr-guide-block">
          {parts.intro && <Markdown text={parts.intro} shift={3} />}
          {sections.length > 1 && (
            <nav className="tr-guide-index" aria-label={t('timeroom.guide.index')}>
              {sections.map((s) => (
                <a key={s.i} href={`#tr-rev-${s.i}`} className={['tr-chip', placed.bySection.has(s.i) ? 'tr-review-has' : ''].join(' ')}>
                  <Icon name={sectionIcon(s.title)} size={14} />
                  {s.title}
                  {placed.bySection.has(s.i) && <span className="tr-review-count">{placed.bySection.get(s.i)!.length}</span>}
                </a>
              ))}
            </nav>
          )}
          {sections.map((s) => {
            const mu = sectionIcon(s.title) === 'chart' ? parseMatchups(s.body, guide.leader) : null;
            return (
              <section key={s.i} id={`tr-rev-${s.i}`} className="tr-chapter">
                <h4>
                  <span className="tr-chapter-icon">
                    <Icon name={sectionIcon(s.title)} size={18} />
                  </span>
                  {s.title}
                </h4>
                {mu ? <GuideMatchups parsed={mu} leaders={leaders} /> : <Markdown text={s.body} shift={3} />}
                {placed.bySection.get(s.i)?.map(point)}
              </section>
            );
          })}
        </section>

        {placed.rest.length > 0 && (
          <section className="tr-guide-block">
            <h3>
              <Icon name="bulb" size={18} />
              {t('timeroom.review.others')}
            </h3>
            {placed.rest.map(point)}
          </section>
        )}

        <section className="tr-guide-block">
          <h3>
            <Icon name="check" size={18} />
            {t('timeroom.review.final')}
          </h3>
          <label className="tr-review-notes">
            <b className="small">{t('teambot.draftNotes')}</b>
            <textarea
              value={notes}
              rows={4}
              maxLength={8000}
              placeholder={t('teambot.draftNotesPlaceholder')}
              onChange={(e) => {
                setSaved(false);
                setNotes(e.target.value);
              }}
            />
          </label>
        </section>

        <div className="tr-review-bar" role="region" aria-label={t('timeroom.review.kicker')}>
          <div className="tr-review-progress">
            <span className="small">{t('timeroom.review.progress', { n: answered, total })}</span>
            <div className="tr-review-meter">
              <span style={{ width: `${total ? (answered / total) * 100 : 100}%` }} />
            </div>
          </div>
          <div className="tr-review-actions">
            {saved && !dirty && <span className="muted small">{t('teambot.saved')}</span>}
            {error && <span className="error small">{error}</span>}
            <button className="btn small" disabled={busy || !dirty} onClick={() => save()}>
              {busy ? t('common.saving') : t('teambot.draftSave')}
            </button>
            {reviewed ? (
              <button className="btn small" disabled={busy} onClick={() => save(false)}>
                {t('teambot.draftUnmark')}
              </button>
            ) : (
              <button className="btn small primary" disabled={busy} onClick={() => save(true)}>
                {t('teambot.draftMark')}
              </button>
            )}
          </div>
        </div>
      </CardMentionProvider>
    </article>
  );
}

/** A área da Sala do Tempo que abre um rascunho pelo id: carrega os rascunhos e mostra a revisão do pedido. */
export function DraftReviewPage({ id, onBack }: { id: string; onBack: () => void }) {
  const t = useT();
  const [guide, setGuide] = useState<GuideReview | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    api.meta
      .guides()
      .then((r) => {
        if (!live) return;
        const found = r.guides.find((g) => g.id === id);
        if (found) setGuide(found);
        else setError('');
      })
      .catch((e) => live && setError(errorText(e)));
    return () => {
      live = false;
    };
  }, [id]);
  if (!guide)
    return (
      <section className="tr-panel">
        <BackButton onBack={onBack} />
        {error === null ? <p className="muted">{t('common.loading')}</p> : <div className="error">{error || t('teambot.draftsEmpty')}</div>}
      </section>
    );
  return <GuideDraftReview guide={guide} onSaved={(saved) => setGuide({ ...saved, leaders: saved.leaders ?? guide.leaders })} onBack={onBack} />;
}
