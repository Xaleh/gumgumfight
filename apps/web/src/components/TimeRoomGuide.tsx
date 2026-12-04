// O guia visual de um deck do meta (docs/plano-secao-sala-do-tempo.md): em vez do markdown num bloco de texto, a arte
// do Líder, a lista com as cartas, a curva, a composição de Counter, os confrontos do perfil e os capítulos do guia.

import type { CardData, DeckProfile } from '@gumgum/engine';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import { api, type GuideLeader, type MetaDeckInfo } from '../api';
import { type MessageKey, useT } from '../i18n';
import { StaticCardZoom } from './CardInfo';
import { StaticCard } from './CardView';
import { CostCurve } from './DeckTile';
import { GuideMatchups, parseMatchups, VERDICT_KEY, verdictOf } from './GuideMatchups';
import { Icon, type IconName } from './Icons';
import { LeaderArt } from './LeaderArt';
import { Markdown, splitGuide } from './Markdown';

const errorText = (e: unknown) => (e instanceof Error ? e.message : String(e));

export interface GuideNumbers {
  /** Cartas por custo (0 a 10; a última casa soma 10 ou mais). */
  curve: number[];
  /** Cópias com Counter +2000, +1000, Personagens sem Counter, Eventos e Locais. */
  counter: { big: number; small: number; none: number; events: number; stages: number };
  total: number;
}

/** Os números da lista: a curva de custo e a composição de Counter. Carta desconhecida conta só no total. */
export function guideNumbers(list: Array<{ id: string; count: number }>, byId: ReadonlyMap<string, Pick<CardData, 'category' | 'cost' | 'counter'>>): GuideNumbers {
  const curve = Array.from({ length: 11 }, () => 0);
  const counter = { big: 0, small: 0, none: 0, events: 0, stages: 0 };
  let total = 0;
  for (const { id, count } of list) {
    total += count;
    const c = byId.get(id);
    if (!c) continue;
    curve[Math.min(10, Math.max(0, c.cost ?? 0))] += count;
    if (c.category === 'event') counter.events += count;
    else if (c.category === 'stage') counter.stages += count;
    else if ((c.counter ?? 0) >= 2000) counter.big += count;
    else if ((c.counter ?? 0) > 0) counter.small += count;
    else counter.none += count;
  }
  return { curve, counter, total };
}

/** O ícone de um capítulo, pelo assunto do título. */
export function sectionIcon(title: string): IconName {
  const s = title.toLowerCase();
  const has = (...words: string[]) => words.some((w) => s.includes(w));
  if (has('lista', 'list')) return 'deck';
  if (has('plano', 'plan')) return 'flag';
  if (has('começa', 'first')) return 'play';
  if (has('mulligan')) return 'refresh';
  if (has('curva', 'curve')) return 'bars';
  if (has('matchup', 'confronto')) return 'chart';
  if (has('counter', 'bloqueio', 'block')) return 'shield';
  if (has('ataque', 'attack')) return 'swords';
  if (has('trigger')) return 'bulb';
  if (has('descarte', 'discard')) return 'trash';
  if (has('líder', 'lider', 'leader', 'habilidade')) return 'crown';
  if (has('revis', 'review')) return 'check';
  return 'book';
}

const CATEGORIES: Array<[CardData['category'], MessageKey]> = [
  ['character', 'deck.cat.character'],
  ['event', 'deck.cat.event'],
  ['stage', 'deck.cat.stage'],
];

const COUNTER_PARTS: Array<[keyof GuideNumbers['counter'], MessageKey]> = [
  ['big', 'timeroom.guide.counterBig'],
  ['small', 'timeroom.guide.counterSmall'],
  ['none', 'timeroom.guide.counterNone'],
  ['events', 'timeroom.guide.counterEvents'],
  ['stages', 'timeroom.guide.counterStages'],
];

interface Loaded {
  info: MetaDeckInfo;
  guide: string | null;
  profile: DeckProfile | null;
  leaders: Record<string, GuideLeader>;
  list: Array<{ id: string; count: number }>;
  leader: CardData | null;
  byId: Map<string, CardData>;
}

export function TimeRoomGuide({ deckId, onBack, onTrain }: { deckId: string; onBack: () => void; /** Treinar contra este deck. */ onTrain?: (deckId: string) => void }) {
  const t = useT();
  const [data, setData] = useState<Loaded | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [zoom, setZoom] = useState<CardData | null>(null);
  useEffect(() => {
    let stop = false;
    setData(null);
    setError(null);
    Promise.all([api.bot.profile(deckId), api.deck(deckId)])
      .then(([p, d]) => {
        if (stop) return;
        const byId = new Map<string, CardData>(d.cards.map((c) => [c.id, c]));
        const { guide, profile, leaders, ...info } = p;
        setData({ info, guide, profile, leaders: leaders ?? {}, list: d.deck.cards, leader: byId.get(d.deck.leader) ?? null, byId });
      })
      .catch((e) => !stop && setError(errorText(e)));
    return () => {
      stop = true;
    };
  }, [deckId]);

  const numbers = useMemo(() => (data ? guideNumbers(data.list, data.byId) : null), [data]);
  const parts = useMemo(() => (data?.guide ? splitGuide(data.guide) : null), [data]);
  // O capítulo de matchups com a tabela de confrontos vira cartões; com ele, o bloco das notas do perfil sai (repetiria).
  const matchupChapters = useMemo(() => {
    const out = new Map<number, NonNullable<ReturnType<typeof parseMatchups>>>();
    parts?.sections.forEach((s, i) => {
      const parsed = sectionIcon(s.title) === 'chart' ? parseMatchups(s.body, data?.leader?.id ?? data?.info.leader ?? null) : null;
      if (parsed) out.set(i, parsed);
    });
    return out;
  }, [parts, data]);
  const groups = useMemo(() => {
    if (!data) return [];
    const entries = data.list.flatMap((e) => {
      const card = data.byId.get(e.id);
      return card ? [{ card, count: e.count }] : [];
    });
    return CATEGORIES.map(([cat, label]) => ({
      label,
      entries: entries.filter((e) => e.card.category === cat).sort((a, b) => (a.card.cost ?? 0) - (b.card.cost ?? 0) || a.card.name.localeCompare(b.card.name)),
    })).filter((g) => g.entries.length);
  }, [data]);

  if (error) {
    return (
      <section className="tr-panel">
        <BackButton onBack={onBack} />
        <div className="error">{error}</div>
      </section>
    );
  }
  if (!data || !numbers) {
    return (
      <section className="tr-panel">
        <BackButton onBack={onBack} />
        <p className="muted">{t('common.loading')}</p>
      </section>
    );
  }
  const { info, profile, leader } = data;
  const matchups = matchupChapters.size ? [] : Object.entries(profile?.matchups ?? {}).filter(([, m]) => m.note);
  const counterTotal = Math.max(1, numbers.total);
  const cardName = (id: string) => data.byId.get(id)?.name ?? id;
  return (
    <article className="tr-guide">
      <BackButton onBack={onBack} />
      <header className="tr-guide-hero">
        <div className="tr-guide-leader">
          {leader ? <StaticCard card={leader} onClick={() => setZoom(leader)} /> : <LeaderArt name={info.name} />}
        </div>
        <div className="tr-guide-head">
          <span className="tr-kicker">{t('timeroom.guide.kicker')}</span>
          <h2>{info.name}</h2>
          <div className="tr-chips">
            {info.archetype && <span className="tr-chip strong">{t(`teambot.archetype.${info.archetype}` as MessageKey)}</span>}
            <span className="tr-chip">{info.leader}</span>
            {profile?.goFirst !== undefined && <span className="tr-chip">{t(profile.goFirst ? 'timeroom.guide.goFirst' : 'timeroom.guide.goSecond')}</span>}
          </div>
          {(info.summary ?? profile?.summary) && <p className="tr-guide-summary">{info.summary ?? profile?.summary}</p>}
          {onTrain && (
            <button className="btn primary tr-guide-train" onClick={() => onTrain(info.id)}>
              <Icon name="swords" size={18} />
              {t('timeroom.guide.train')}
            </button>
          )}
        </div>
      </header>

      {profile?.mulligan?.keep?.length || profile?.plan?.length ? (
        <section className="tr-guide-block">
          <h3>
            <Icon name="flag" size={18} />
            {t('timeroom.guide.quick')}
          </h3>
          {profile?.mulligan?.keep?.length ? (
            <div className="tr-quick">
              <b>{t('timeroom.guide.keep')}</b>
              <div className="tr-quick-cards">
                {profile.mulligan.keep.map((id) => {
                  const card = data.byId.get(id);
                  return card ? (
                    <div key={id} className="tr-mini-card">
                      <StaticCard card={card} onClick={() => setZoom(card)} />
                    </div>
                  ) : (
                    <span key={id} className="tr-chip">
                      {id}
                    </span>
                  );
                })}
              </div>
            </div>
          ) : null}
          {profile?.plan?.length ? (
            <ol className="tr-plan">
              {profile.plan.map((step, i) => (
                <li key={i}>
                  <span className="tr-plan-don">{t('timeroom.guide.don', { n: step.don })}</span>
                  <span className="tr-plan-play">
                    <b>{step.play.map(cardName).join(' / ')}</b>
                    {step.note && <span className="muted small">{step.note}</span>}
                  </span>
                </li>
              ))}
            </ol>
          ) : null}
        </section>
      ) : null}

      <section className="tr-guide-block">
        <h3>
          <Icon name="deck" size={18} />
          {t('timeroom.guide.list', { n: numbers.total })}
        </h3>
        <div className="tr-guide-stats">
          <div className="tr-guide-curve">
            <b className="small">{t('timeroom.guide.curve')}</b>
            <CostCurve curve={numbers.curve} tall />
          </div>
          <div className="tr-guide-counter">
            <b className="small">{t('timeroom.guide.counter')}</b>
            <div className="tr-counter-bar" role="img" aria-label={t('timeroom.guide.counter')}>
              {COUNTER_PARTS.map(([k]) => (numbers.counter[k] ? <span key={k} className={`tr-counter-part ${k}`} style={{ flexGrow: numbers.counter[k] / counterTotal }} /> : null))}
            </div>
            <ul className="tr-counter-legend">
              {COUNTER_PARTS.map(([k, label]) =>
                numbers.counter[k] ? (
                  <li key={k}>
                    <span className={`tr-counter-dot ${k}`} />
                    {t(label)} <b>{numbers.counter[k]}</b>
                  </li>
                ) : null,
              )}
            </ul>
          </div>
        </div>
        {groups.map((g) => (
          <div key={g.label} className="tr-guide-group">
            <h4>
              {t(g.label)} <span className="muted">{g.entries.reduce((n, e) => n + e.count, 0)}</span>
            </h4>
            <div className="tr-guide-cards">
              {g.entries.map((e) => (
                <div key={e.card.id} className="tr-guide-card">
                  <StaticCard card={e.card} onClick={() => setZoom(e.card)} badge={<span className="copies">{e.count}×</span>} />
                </div>
              ))}
            </div>
          </div>
        ))}
      </section>

      {matchups.length > 0 && (
        <section className="tr-guide-block">
          <h3>
            <Icon name="chart" size={18} />
            {t('timeroom.guide.matchups')}
          </h3>
          <div className="tr-matchups">
            {matchups.map(([id, m]) => {
              const opp = data.leaders[id];
              // A nota do perfil começa pela leitura ("Xebec, desfavorável (38%): ...").
              const verdict = verdictOf((m.note ?? '').split(':')[0], null);
              return (
                <div key={id} className={`tr-matchup v-${verdict ?? 'none'}`}>
                  <LeaderArt name={opp?.name ?? id} image={opp?.imageUrl} colors={opp?.colors} size="small" />
                  <div>
                    <b>{opp?.name ?? id}</b> {opp && <span className="muted small">{id}</span>}
                    {verdict && <span className="tr-mu-chip">{t(VERDICT_KEY[verdict])}</span>}
                    <p>{m.note}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {parts ? (
        <section className="tr-guide-block">
          <h3>
            <Icon name="book" size={18} />
            {t('timeroom.guide.chapters')}
          </h3>
          {parts.intro && <Markdown text={parts.intro} shift={3} />}
          {parts.sections.length > 1 && (
            <nav className="tr-guide-index" aria-label={t('timeroom.guide.index')}>
              {parts.sections.map((s, i) => (
                <a key={i} href={`#tr-sec-${i}`} className="tr-chip">
                  <Icon name={sectionIcon(s.title)} size={14} />
                  {s.title}
                </a>
              ))}
            </nav>
          )}
          {parts.sections.map((s, i) => (
            <section key={i} id={`tr-sec-${i}`} className="tr-chapter">
              <h4>
                <span className="tr-chapter-icon">
                  <Icon name={sectionIcon(s.title)} size={18} />
                </span>
                {s.title}
              </h4>
              {matchupChapters.has(i) ? <GuideMatchups parsed={matchupChapters.get(i)!} leaders={data.leaders} /> : <Markdown text={s.body} shift={3} />}
            </section>
          ))}
        </section>
      ) : (
        <p className="muted">{t('teambot.noGuide')}</p>
      )}
      {zoom && <StaticCardZoom card={zoom} className="dk-zoom" onClose={() => setZoom(null)} />}
    </article>
  );
}

export function BackButton({ onBack }: { onBack: () => void }) {
  const t = useT();
  return (
    <button className="btn small tr-back" onClick={onBack}>
      {t('timeroom.back')}
    </button>
  );
}

/** O título de uma área da seção, com a explicação e, à direita, o botão dela. */
export function PanelHead({ icon, title, help, children }: { icon: IconName; title: string; help?: string; children?: ReactNode }) {
  return (
    <div className="tr-panel-head">
      <div>
        <h2>
          <Icon name={icon} size={20} /> {title}
        </h2>
        {help && <p className="muted small">{help}</p>}
      </div>
      {children}
    </div>
  );
}
