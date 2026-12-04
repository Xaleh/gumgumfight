// O clique que sobra de um gesto da mesa. Um arrasto, ou um toque longo, já fez o que tinha de fazer quando o
// dedo sobe, e o navegador ainda pode disparar um clique no que estiver embaixo dele: esse clique não vale.
// Os gestos estão em ../components/table/useTableGestures.ts.

/** Quanto esperar (ms) pelo clique do gesto depois de o dedo subir: ele chega logo em seguida, ou não chega. */
export const CLICK_HOLD_MS = 60;

/**
 * Diz se um clique é o resto de um gesto que já agiu. O clique só é do gesto se vier antes de o próximo toque
 * começar: sem isso, quando o clique do gesto não vem (a mesa foi redesenhada entre o soltar e o clique, ou o toque
 * nem gera clique depois de arrastar), o primeiro clique de verdade dentro da espera era engolido no lugar dele.
 */
export function clickGuard(holdMs = CLICK_HOLD_MS) {
  let armed = false;
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    /** O gesto em curso já agiu (soltou o que arrastava, abriu a carta no toque longo): o clique dele não vale. */
    arm() {
      armed = true;
    },
    /** O dedo subiu: o clique do gesto, se houver, chega logo depois; passada a espera, libera. */
    release() {
      clearTimeout(timer);
      timer = setTimeout(() => (armed = false), holdMs);
    },
    /** Outro toque começou: o clique que vier agora é dele. */
    press() {
      clearTimeout(timer);
      armed = false;
    },
    /** Chegou um clique: é para engolir? (Só um clique por gesto.) */
    swallow(): boolean {
      const rest = armed;
      armed = false;
      return rest;
    },
    /** A mesa fechou: a espera pendente não precisa mais correr. */
    dispose() {
      clearTimeout(timer);
      armed = false;
    },
  };
}
