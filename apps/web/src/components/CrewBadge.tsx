// A mini logo do bando (roadmap E5): do tamanho de um emoji, na frente do nome de quem está num bando.
// É a logo enviada pelo capitão ou, sem ela, o emblema (um símbolo sobre a cor do bando).

import type { ReactNode } from 'react';
import type { CrewBadge as Crew } from '../api';
import { useT } from '../i18n';

/**
 * `size`: `inline` acompanha o tamanho do texto (ao lado de um nome); `large` é o da página do bando.
 * `onOpen`: a mini logo vira um botão que abre a página do bando.
 */
export function CrewBadge({ crew, size = 'inline', onOpen }: { crew: Crew | null | undefined; size?: 'inline' | 'medium' | 'large'; onOpen?: (id: string) => void }) {
  const t = useT();
  if (!crew) return null;
  const label = t('crew.badgeTitle', { name: crew.name });
  const face = crew.logo ? <img src={crew.logo} alt="" loading="lazy" draggable={false} /> : <span aria-hidden="true">{crew.emblem}</span>;
  const className = `crew-badge ${size}`;
  const style = { background: crew.color };
  if (onOpen) {
    return (
      <button
        type="button"
        className={`${className} link`}
        style={style}
        title={label}
        aria-label={label}
        onClick={(e) => {
          e.stopPropagation();
          onOpen(crew.id);
        }}
      >
        {face}
      </button>
    );
  }
  return (
    <span className={className} style={style} title={label} role="img" aria-label={label}>
      {face}
    </span>
  );
}

/** Um nome com a mini logo do bando na frente. */
export function CrewName({ crew, children, onOpen }: { crew: Crew | null | undefined; children: ReactNode; onOpen?: (id: string) => void }) {
  return (
    <span className="crew-name">
      <CrewBadge crew={crew} onOpen={onOpen} />
      {children}
    </span>
  );
}
