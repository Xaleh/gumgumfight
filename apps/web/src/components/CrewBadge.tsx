// A mini logo do bando (roadmap E5): do tamanho de um emoji, na frente do nome de quem está num bando.
// É a logo enviada pelo capitão ou, sem ela, o emblema (um símbolo sobre a cor do bando).

import { createContext, type ReactNode, useState } from 'react';
import type { CrewBadge as Crew } from '../api';
import { useT } from '../i18n';

/**
 * Os bandos dos dois lados da mesa (pelo assento), para a faixa do nome: na partida online e para quem assiste vêm do
 * resumo da sala; no replay, do arquivo (o bando da época). null = a mesa não sabe (partida contra o bot no navegador).
 */
export const TableCrews = createContext<ReadonlyArray<Crew | null | undefined> | null>(null);

/**
 * `size`: `inline` acompanha o tamanho do texto (ao lado de um nome); `large` é o da página do bando.
 * `onOpen`: a mini logo vira um botão que abre a página do bando.
 */
export function CrewBadge({ crew, size = 'inline', onOpen }: { crew: Crew | null | undefined; size?: 'inline' | 'medium' | 'large'; onOpen?: (id: string) => void }) {
  const t = useT();
  /** A logo não abriu (trocada ou tirada depois de um replay gravado): vale o emblema. */
  const [broken, setBroken] = useState<string | null>(null);
  if (!crew) return null;
  // O bando verificado (loja ou clube) ganha um aro azul na mini logo e diz isso no nome acessível.
  const label = crew.verified ? t('crew.badgeTitleVerified', { name: crew.name }) : t('crew.badgeTitle', { name: crew.name });
  const face =
    crew.logo && broken !== crew.logo ? (
      <img src={crew.logo} alt="" loading="lazy" draggable={false} onError={() => setBroken(crew.logo)} />
    ) : (
      <span aria-hidden="true">{crew.emblem}</span>
    );
  const className = `crew-badge ${size}${crew.verified ? ' verified' : ''}`;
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
