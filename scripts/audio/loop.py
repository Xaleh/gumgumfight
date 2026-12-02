"""
Corta um loop sem emenda de uma gravação e o converte para o MP3 do jogo.

  python3 loop.py achar  GRAVACAO MIN_S MAX_S [GRUPO]
      Lista os melhores pares (A, B), alinhados ao pulso, em que a música em B continua como em A.
      GRUPO é o passo da busca em pulsos (16 = de 4 em 4 compassos de 4/4).

  python3 loop.py cortar GRAVACAO SAIDA.mp3 A_SEGUNDOS PULSOS BPM LUFS
      Corta [A, A + PULSOS) com o comprimento exato em amostras, funde os últimos 60 ms no que vinha
      antes de A (a virada cai 12 ms antes do ataque, onde o ouvido não percebe), confere a emenda,
      ajusta o volume para LUFS e grava o MP3. O cabeçalho LAME guarda o atraso do codificador, então
      o navegador decodifica o número exato de amostras e o `AudioBufferSourceNode` emenda sem corte.

Precisa de ffmpeg e de `pip install numpy soundfile librosa`.
"""
import os
import subprocess
import sys
import tempfile

import librosa
import numpy as np
import soundfile as sf

SR = 44100
FADE = 0.060  # fusão da cauda, em segundos
LEAD = 0.012  # o corte fica este tanto antes do ataque


def decode(path):
    """Qualquer formato → estéreo em 44,1 kHz."""
    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "in.wav")
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", path, "-ar", str(SR), "-ac", "2", wav], check=True)
        x, _ = sf.read(wav, always_2d=True)
    return x


def find(path, lo, hi, group=16):
    y, sr = librosa.load(path, sr=22050, mono=True)
    hop = 512
    _, beats = librosa.beat.beat_track(y=y, sr=sr, hop_length=hop, tightness=200)
    times = librosa.frames_to_time(beats, sr=sr, hop_length=hop)

    def per_beat(feature):
        return librosa.util.sync(feature, beats, aggregate=np.mean)

    chroma = per_beat(librosa.feature.chroma_cqt(y=y, sr=sr, hop_length=hop))
    mfcc = per_beat(librosa.feature.mfcc(y=y, sr=sr, hop_length=hop, n_mfcc=13)[1:])
    rms = per_beat(librosa.feature.rms(y=y, hop_length=hop))
    chroma /= np.linalg.norm(chroma, axis=0, keepdims=True) + 1e-9
    mfcc = (mfcc - mfcc.mean(axis=1, keepdims=True)) / (mfcc.std(axis=1, keepdims=True) + 1e-9)
    mfcc /= np.linalg.norm(mfcc, axis=0, keepdims=True) + 1e-9
    n = min(chroma.shape[1], len(times))
    around = 8  # pulsos comparados de cada lado
    found = []
    for i in range(around, n - around):
        for j in range(i + group, n - around, group):
            length = times[j] - times[i]
            if not lo <= length <= hi:
                continue
            harmony = np.mean([chroma[:, i + k] @ chroma[:, j + k] for k in range(-around, around)])
            timbre = np.mean([mfcc[:, i + k] @ mfcc[:, j + k] for k in range(-around, around)])
            level = abs(20 * np.log10(rms[0, i - 2:i + 2].mean() / rms[0, j - 2:j + 2].mean()))
            found.append((0.65 * harmony + 0.35 * timbre - 0.02 * level, harmony, timbre, level, times[i], times[j], j - i))
    found.sort(reverse=True)
    shown = []
    for f in found:
        if any(abs(f[4] - s[4]) < 1 and abs(f[5] - s[5]) < 1 for s in shown):
            continue
        shown.append(f)
        print("nota %.3f (harmonia %.3f, timbre %.3f, volume %.1f dB)  A=%.3fs  B=%.3fs  %.2fs  %d pulsos"
              % (f[0], f[1], f[2], f[3], f[4], f[5], f[5] - f[4], f[6]))
        if len(shown) == 12:
            break


def flux_before(mono, center):
    """Maior salto de espectro entre 85 e 10 ms antes de `center` (a zona da fusão), dando a volta no loop."""
    idx = (np.arange(-int(0.35 * SR), int(0.35 * SR)) + center) % len(mono)
    spec = np.abs(librosa.stft(mono[idx].astype(np.float32), n_fft=1024, hop_length=128, center=False))
    flux = np.sqrt((np.diff(np.log1p(spec * 50), axis=1) ** 2).sum(axis=0))
    mid = len(flux) // 2
    return flux[mid - 30:mid - 3].max()


def loudness(wav):
    out = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", wav, "-af", "ebur128=peak=true:framelog=quiet", "-f", "null", "-"],
                         capture_output=True, text=True).stderr
    summary = out[out.rindex("Summary:"):]
    value = lambda label: float(summary.split(label)[1].split()[0])
    return value("I:"), value("Peak:")


def cut(path, out, a_sec, beats, bpm, lufs):
    x = decode(path)
    length = int(round(beats * 60.0 / bpm * SR))
    mono = x.mean(axis=1)
    # o ataque mais próximo de A (±120 ms)
    hop = 64
    env = librosa.onset.onset_strength(y=mono.astype(np.float32), sr=SR, hop_length=hop)
    c, w = int(a_sec * SR / hop), int(0.12 * SR / hop)
    a = (c - w + int(np.argmax(env[c - w:c + w]))) * hop - int(LEAD * SR)
    b = a + length
    fade = int(FADE * SR)
    loop = x[a:b].copy()
    t = np.linspace(0, np.pi / 2, fade)[:, None]
    loop[length - fade:] = x[b - fade:b] * np.cos(t) + x[a - fade:a] * np.sin(t)

    # conferência da emenda: salto de amostra e de espectro, comparados com o resto da faixa
    m = loop.mean(axis=1)
    jump, usual = abs(m[0] - m[-1]), np.percentile(np.abs(np.diff(m)), 99.9)
    bar = 4 * 60.0 / bpm * SR
    others = [flux_before(m, int(round(k * bar))) for k in range(1, beats // 4)]
    seam = flux_before(m, 0)
    print("corte em %.4fs, %d amostras (%.4fs)" % (a / SR, length, length / SR))
    print("emenda: salto %.5f (o normal vai até %.5f); espectro %.2f (outros compassos: mediana %.2f, máximo %.2f)"
          % (jump, usual, seam, np.median(others), max(others)))
    if jump > usual or seam > max(others):
        print("ATENÇÃO: a emenda destoa do resto da faixa; tente outro ponto A")

    with tempfile.TemporaryDirectory() as tmp:
        wav = os.path.join(tmp, "loop.wav")
        sf.write(wav, loop, SR, subtype="PCM_24")
        measured, peak = loudness(wav)
        gain = lufs - measured
        if peak + gain > -1.0:
            sys.exit("o pico passaria de -1 dBFS (%.1f): escolha um LUFS mais baixo" % (peak + gain))
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af", "volume=%.2fdB" % gain,
                        "-c:a", "libmp3lame", "-b:a", "160k", "-map_metadata", "-1", out], check=True)
    decoded = len(subprocess.run(["ffmpeg", "-v", "error", "-i", out, "-f", "s16le", "-ac", "2", "-"], capture_output=True).stdout) // 4
    print("volume %+.1f dB (%.1f → %.1f LUFS, pico %.1f dBFS); MP3 decodifica %d amostras (%s)"
          % (gain, measured, lufs, peak + gain, decoded, "exato" if decoded == length else "DIFERENTE de %d" % length))


if __name__ == "__main__":
    if len(sys.argv) >= 5 and sys.argv[1] == "achar":
        find(sys.argv[2], float(sys.argv[3]), float(sys.argv[4]), int(sys.argv[5]) if len(sys.argv) > 5 else 16)
    elif len(sys.argv) == 8 and sys.argv[1] == "cortar":
        cut(sys.argv[2], sys.argv[3], float(sys.argv[4]), int(sys.argv[5]), float(sys.argv[6]), float(sys.argv[7]))
    else:
        sys.exit(__doc__)
