import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** O mínimo da Web Audio que o `audio.ts` usa, com um aparelho que pode recusar ligar o som (como o iPhone). */
class FakeContext {
  static last: FakeContext;
  /** O aparelho recusa: é o que o WebKit devolve com uma ligação em curso ou outro app segurando o áudio. */
  static refuse = false;
  state: 'suspended' | 'running' = 'suspended';
  currentTime = 0;
  destination = {};
  resumes = 0;
  started = 0;
  constructor() {
    FakeContext.last = this;
  }
  /** Faixas em loop que começaram a tocar e quantas foram paradas (a música; os efeitos não entram). */
  loops: string[] = [];
  stopped = 0;
  private node() {
    const param = { value: 1, setTargetAtTime: () => undefined, setValueAtTime: () => undefined, exponentialRampToValueAtTime: () => undefined, cancelScheduledValues: () => undefined };
    const node = {
      gain: param,
      detune: { value: 0 },
      buffer: null as { url?: string } | null,
      loop: false,
      connect: (to: unknown) => to,
      start: () => {
        this.started++;
        if (node.loop) this.loops.push(node.buffer?.url ?? '');
      },
      stop: () => void this.stopped++,
    };
    return node;
  }
  createGain() {
    return this.node();
  }
  createBufferSource() {
    return this.node();
  }
  /** O "áudio decodificado" guarda de que arquivo veio (o `fetch` de mentira devolve a URL nos bytes). */
  decodeAudioData(data: ArrayBuffer) {
    return Promise.resolve({ url: new TextDecoder().decode(data) });
  }
  resume() {
    this.resumes++;
    if (FakeContext.refuse) return Promise.reject(new DOMException('Failed to start the audio device', 'InvalidStateError'));
    this.state = 'running';
    return Promise.resolve();
  }
  suspend() {
    this.state = 'suspended';
    return Promise.resolve();
  }
}

/** Deixa as promessas pendentes terminarem (e o Node acusar as rejeitadas sem tratamento). */
const settle = () => new Promise((r) => setTimeout(r, 10));

describe('áudio: o aparelho recusa ligar o som', () => {
  let win: EventTarget & { AudioContext?: typeof FakeContext };
  let doc: EventTarget & { hidden: boolean };
  const unhandled: unknown[] = [];
  const onUnhandled = (reason: unknown) => unhandled.push(reason);

  const boot = async () => {
    const { audio } = await import('../src/audio');
    audio.install();
    return audio;
  };
  const gesture = () => win.dispatchEvent(new Event('pointerdown'));
  const setHidden = (hidden: boolean) => {
    doc.hidden = hidden;
    doc.dispatchEvent(new Event('visibilitychange'));
  };

  beforeEach(() => {
    vi.resetModules();
    FakeContext.refuse = false;
    unhandled.length = 0;
    win = Object.assign(new EventTarget(), { AudioContext: FakeContext });
    doc = Object.assign(new EventTarget(), { hidden: false });
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', doc);
    vi.stubGlobal('fetch', () => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new ArrayBuffer(8)) }));
    process.on('unhandledRejection', onUnhandled);
  });

  afterEach(() => {
    process.off('unhandledRejection', onUnhandled);
    vi.unstubAllGlobals();
  });

  it('no primeiro gesto: não vira erro sem tratamento e o gesto seguinte tenta de novo', async () => {
    FakeContext.refuse = true;
    await boot();
    gesture();
    await settle();
    const ctx = FakeContext.last;
    expect(ctx.resumes).toBe(1);
    expect(ctx.state).toBe('suspended');
    expect(unhandled).toEqual([]);

    FakeContext.refuse = false;
    gesture();
    await settle();
    expect(FakeContext.last).toBe(ctx); // o mesmo contexto, religado
    expect(ctx.state).toBe('running');
  });

  it('na volta à aba: não vira erro sem tratamento e o próximo gesto religa', async () => {
    await boot();
    gesture();
    await settle();
    const ctx = FakeContext.last;
    setHidden(true);
    expect(ctx.state).toBe('suspended');

    FakeContext.refuse = true;
    setHidden(false);
    await settle();
    expect(ctx.state).toBe('suspended');
    expect(unhandled).toEqual([]);

    FakeContext.refuse = false;
    gesture();
    await settle();
    expect(ctx.state).toBe('running');
  });

  it('com o som ligado, os gestos não chamam resume() de novo', async () => {
    await boot();
    gesture();
    gesture();
    gesture();
    await settle();
    expect(FakeContext.last.resumes).toBe(1);
  });

  it('com a saída suspensa os efeitos não ficam guardados para tocar juntos na volta', async () => {
    const audio = await boot();
    gesture();
    await settle();
    const ctx = FakeContext.last;
    audio.play('draw');
    await settle();
    expect(ctx.started).toBe(1);

    setHidden(true);
    audio.play('draw');
    audio.play('draw');
    await settle();
    setHidden(false);
    await settle();
    expect(ctx.started).toBe(1);

    audio.play('draw');
    await settle();
    expect(ctx.started).toBe(2);
  });

  it('navegador sem Web Audio: fica mudo, sem erro', async () => {
    delete win.AudioContext;
    const audio = await boot();
    gesture();
    gesture();
    audio.play('draw');
    await settle();
    expect(audio.unlocked).toBe(false);
    expect(unhandled).toEqual([]);
  });
});

describe('áudio: música da partida e prévia da faixa', () => {
  let win: EventTarget & { AudioContext?: typeof FakeContext };

  const boot = async () => {
    const { audio } = await import('../src/audio');
    audio.install();
    win.dispatchEvent(new Event('pointerdown'));
    await settle();
    return audio;
  };
  /** As faixas que começaram a tocar, pelo nome do arquivo (sem a pasta nem o hash do empacotador). */
  const loops = () => FakeContext.last.loops.map((url) => /(menu|battle-[a-z]+)[^/]*\.mp3/.exec(url)?.[1]);

  beforeEach(() => {
    vi.resetModules();
    FakeContext.refuse = false;
    win = Object.assign(new EventTarget(), { AudioContext: FakeContext });
    vi.stubGlobal('window', win);
    vi.stubGlobal('document', Object.assign(new EventTarget(), { hidden: false }));
    vi.stubGlobal('fetch', (url: string) => Promise.resolve({ ok: true, arrayBuffer: () => Promise.resolve(new TextEncoder().encode(url).buffer) }));
  });

  afterEach(() => vi.unstubAllGlobals());

  it('cada faixa da partida tem o seu arquivo', async () => {
    const audio = await boot();
    const { BATTLE_TRACKS } = await import('../src/audio');
    for (const track of BATTLE_TRACKS) {
      audio.music(`battle-${track}`);
      await settle();
    }
    expect(loops()).toEqual(BATTLE_TRACKS.map((track) => `battle-${track}`));
  });

  it('a prévia toca no lugar da música pedida e, ao acabar, a música pedida volta', async () => {
    const audio = await boot();
    audio.music('menu');
    await settle();
    audio.preview('battle-lofi');
    await settle();
    expect(loops()).toEqual(['menu', 'battle-lofi']);

    audio.preview(null);
    await settle();
    expect(loops()).toEqual(['menu', 'battle-lofi', 'menu']);
  });

  it('durante a prévia, um pedido de música fica guardado para depois', async () => {
    const audio = await boot();
    audio.preview('battle-storm');
    await settle();
    audio.music('battle-adventure');
    await settle();
    expect(loops()).toEqual(['battle-storm']);

    audio.preview(null);
    await settle();
    expect(loops()).toEqual(['battle-storm', 'battle-adventure']);
  });

  it('prévia da faixa que já está tocando não recomeça a música', async () => {
    const audio = await boot();
    audio.music('battle-storm');
    await settle();
    audio.preview('battle-storm');
    audio.preview(null);
    await settle();
    expect(loops()).toEqual(['battle-storm']);
  });

  it('fim da prévia sem música pedida (fim da partida): silêncio', async () => {
    const audio = await boot();
    audio.music(null);
    audio.preview('battle-lofi');
    await settle();
    audio.preview(null);
    await settle();
    expect(loops()).toEqual(['battle-lofi']);
    expect(FakeContext.last.stopped).toBe(1);
  });
});
