// Peças do formulário de criação e edição de torneio (Tournaments.tsx e TournamentTickets.tsx): a seção com
// ícone e título, o campo com rótulo e explicação, a linha com interruptor (que abre as opções dela quando
// ligada) e os cartões de escolha. O estilo fica em styles.css, nas classes `tf-*`.
//
// As transições (o interruptor deslizando, o cartão escolhido) seguem a opção "Animações" do jogador: a
// raiz do formulário recebe `anim-full` / `anim-soft` / `anim-off`, e com `anim-off` nada se move.

import type { ReactNode } from 'react';
import { type Translate, useT } from '../i18n';

/** Seção do formulário: ícone, título, uma linha do que ela decide e os campos. */
export function FormSection({ id, icon, title, hint, children }: { id: string; icon: string; title: string; hint?: string; children: ReactNode }) {
  return (
    <section className="tf-section" aria-labelledby={`${id}-title`}>
      <header className="tf-head">
        <span className="tf-icon" aria-hidden="true">
          {icon}
        </span>
        <div className="tf-head-text">
          <h3 id={`${id}-title`}>{title}</h3>
          {hint && <p>{hint}</p>}
        </div>
      </header>
      <div className="tf-body">{children}</div>
    </section>
  );
}

/**
 * Relógio de cada jogador por jogo que o organizador pode escolher (minutos; 17.5 = 17min30s) e o padrão do servidor
 * (o mesmo das filas). Poucas opções, de propósito: ver `CLOCK_OPTIONS_MIN` em apps/server/src/tournaments/clock.ts.
 */
export const DEFAULT_CLOCK_MIN = 17.5;
const CLOCK_MINUTES = [DEFAULT_CLOCK_MIN, 18, 19, 20];

/** 1050000 → "17min30s"; 1080000 → "18min". */
export const clock = (tr: Translate, ms: number) => {
  const s = Math.round(ms / 1000);
  return s % 60 ? tr('tour.clockMinSec', { m: Math.floor(s / 60), s: String(s % 60).padStart(2, '0') }) : tr('tour.clockMin', { m: Math.floor(s / 60) });
};

/** Escolha do relógio de cada jogador por jogo (torneio e modelo do torneio da semana da liga). */
export function ClockSelect({ id, value, onChange }: { id: string; value: number; onChange: (minutes: number) => void }) {
  const tr = useT();
  // Um valor fora da lista (gravado quando a escolha era mais livre) continua aparecendo como escolhido.
  const options = [...new Set([...CLOCK_MINUTES, value])].sort((a, b) => a - b);
  return (
    <select id={id} className="admin-search" value={value} onChange={(e) => onChange(Number(e.target.value))}>
      {options.map((n) => (
        <option key={n} value={n}>
          {n === DEFAULT_CLOCK_MIN ? tr('tour.clockDefault', { clock: clock(tr, n * 60_000) }) : clock(tr, n * 60_000)}
        </option>
      ))}
    </select>
  );
}

/** Campo com rótulo (e "opcional", fora do rótulo para não mudar o nome do campo) e a explicação embaixo. */
export function Field({ id, label, hint, optional, children }: { id?: string; label: string; hint?: ReactNode; optional?: boolean; children: ReactNode }) {
  const tr = useT();
  return (
    <div className="tf-field">
      <div className="tf-label-row">
        {id ? <label htmlFor={id}>{label}</label> : <span className="tf-label">{label}</span>}
        {optional && <span className="tf-optional">{tr('tf.optional')}</span>}
      </div>
      {children}
      {hint && <p className="tf-hint">{hint}</p>}
    </div>
  );
}

/**
 * Opção que se liga e desliga: o texto à esquerda, o interruptor à direita e, ligada, as opções dela logo
 * abaixo. O interruptor é um checkbox de verdade (`role="switch"`), com o título como rótulo e a explicação
 * como descrição.
 */
export function ToggleRow({
  id,
  label,
  hint,
  checked,
  disabled,
  onChange,
  children,
  nested,
}: {
  id: string;
  label: string;
  hint?: ReactNode;
  checked: boolean;
  disabled?: boolean;
  onChange: (on: boolean) => void;
  children?: ReactNode;
  /** Dentro de outra opção: sem a moldura própria. */
  nested?: boolean;
}) {
  return (
    <div className={['tf-toggle', checked ? 'on' : '', disabled ? 'disabled' : '', nested ? 'nested' : ''].join(' ')}>
      <div className="tf-toggle-main">
        <div className="tf-toggle-text">
          <label htmlFor={id}>{label}</label>
          {hint && <p id={`${id}-hint`}>{hint}</p>}
        </div>
        <input
          id={id}
          type="checkbox"
          role="switch"
          className="tf-switch"
          checked={checked}
          disabled={disabled}
          aria-describedby={hint ? `${id}-hint` : undefined}
          onChange={(e) => onChange(e.target.checked)}
        />
      </div>
      {checked && children && <div className="tf-toggle-body">{children}</div>}
    </div>
  );
}

export interface Choice<T> {
  value: T;
  title: string;
  icon?: string;
  hint?: string;
}

/** Cartões de escolha (uma opção marcada). `compact`: só o título, em linha, para escolhas curtas. */
export function ChoiceCards<T extends string | number>({
  label,
  value,
  options,
  onChange,
  compact,
}: {
  label: string;
  value: T;
  options: Array<Choice<T>>;
  onChange: (v: T) => void;
  compact?: boolean;
}) {
  return (
    <div className={['tf-choices', compact ? 'compact' : '', `n${options.length}`].join(' ')} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={String(o.value)} type="button" className={['tf-choice', o.value === value ? 'on' : ''].join(' ')} aria-pressed={o.value === value} onClick={() => onChange(o.value)}>
          <span className="tf-choice-title">
            {o.icon && (
              <span className="tf-choice-icon" aria-hidden="true">
                {o.icon}
              </span>
            )}
            {o.title}
          </span>
          {o.hint && <span className="tf-choice-hint">{o.hint}</span>}
        </button>
      ))}
    </div>
  );
}

/** Aviso curto dentro de uma seção (o que a escolha acima implica). */
export function Note({ children, tone }: { children: ReactNode; tone?: 'warn' }) {
  return (
    <p className={['tf-note', tone ?? ''].join(' ')}>
      <span aria-hidden="true">{tone === 'warn' ? '⚠️' : 'ℹ️'}</span>
      <span>{children}</span>
    </p>
  );
}
