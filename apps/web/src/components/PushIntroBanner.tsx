// Faixa mostrada na primeira vez que a pessoa abre o app pelo toque numa notificação: as notificações
// vêm todas ligadas por padrão, e a faixa leva às configurações para desligar ou escolher quais avisos
// ficam. Aparece uma vez por navegador (fechar, tocar ou só ver contam), e fora das mesas.

import { useEffect, useState } from 'react';
import { useT } from '../i18n';
import { SettingsModal, useSettings } from '../settings';
import { Icon } from './Icons';

const SEEN = 'gumgum.pushIntroSeen';

/** A faixa já apareceu neste navegador. */
export function pushIntroSeen(): boolean {
  try {
    return localStorage.getItem(SEEN) === '1';
  } catch {
    return false;
  }
}

function markSeen() {
  try {
    localStorage.setItem(SEEN, '1');
  } catch {
    /* vale só nesta visita */
  }
}

/** `onClose`: a pessoa fechou a faixa (ou as configurações abertas por ela). */
export function PushIntroBanner({ onClose }: { onClose: () => void }) {
  const t = useT();
  const { animations } = useSettings();
  const [settingsOpen, setSettingsOpen] = useState(false);
  useEffect(markSeen, []);
  if (settingsOpen) return <SettingsModal focus="notifications" onClose={onClose} />;
  return (
    <div className={`push-intro anim-${animations}`} role="region" aria-label={t('pushIntro.title')}>
      <button type="button" className="push-intro-main" onClick={() => setSettingsOpen(true)}>
        <span className="push-intro-ico" aria-hidden="true">
          <Icon name="bell" size={18} />
        </span>
        <span className="push-intro-text">
          <strong>{t('pushIntro.title')}</strong>
          <span>{t('pushIntro.text')}</span>
        </span>
        <span className="push-intro-cta">{t('pushIntro.open')}</span>
      </button>
      <button type="button" className="push-intro-close" aria-label={t('common.close')} title={t('common.close')} onClick={onClose}>
        <Icon name="close" size={16} />
      </button>
    </div>
  );
}
