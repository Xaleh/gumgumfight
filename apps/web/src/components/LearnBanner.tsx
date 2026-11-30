// Convite da home para quem ainda não conhece o jogo: uma faixa fina que começa (ou continua) o tutorial.
// Some de vez com "Já sei jogar" (salvo no navegador e no perfil, em tutorial/progress.ts) ou quando o
// primeiro capítulo termina.

import { LESSONS } from '../game/tutorial/lessons';
import { useTutorialProgress } from '../game/tutorial/progress';
import { useT } from '../i18n';
import { Icon } from './Icons';

export function LearnBanner({ onLearn }: { onLearn: () => void }) {
  const t = useT();
  const { done, dismissed, dismiss } = useTutorialProgress();
  const firstChapter = LESSONS.filter((l) => l.chapter === 1);
  if (dismissed || firstChapter.every((l) => done.includes(l.id))) return null;
  return (
    <section className="learn-strip" aria-labelledby="learn-strip-title">
      <span className="learn-strip-ico" aria-hidden="true">
        <Icon name="learn" size={20} />
      </span>
      <p className="learn-strip-text">
        <strong id="learn-strip-title">{t('menu.learnKicker')}</strong> <span>{t('menu.learnSub', { n: LESSONS.length })}</span>
      </p>
      <div className="learn-strip-actions">
        <button type="button" className="learn-strip-cta" onClick={onLearn}>
          {done.length ? t('menu.learnContinue') : t('menu.learnStart')}
        </button>
        <button type="button" className="learn-strip-dismiss" onClick={dismiss}>
          {t('menu.learnDismiss')}
          <Icon name="close" size={16} />
        </button>
      </div>
    </section>
  );
}
