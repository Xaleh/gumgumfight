"""
Vinhetas do fim da partida do GumGum Fight, compostas para o projeto. Gera os MIDIs
win.mid, lose.mid e draw.mid (acordeão, rabeca, violão e baixo, em Ré maior).

As músicas de fundo não saem daqui: são gravações cortadas em loop por `loop.py`
(ver `apps/web/src/assets/audio/CREDITS.md`).
"""
import random
import sys

from mido import Message, MetaMessage, MidiFile, MidiTrack

TPQ = 480  # ticks por semínima
BEAT = TPQ

# Programas General MIDI
ACCORDION, FIDDLE, NYLON, ABASS = 21, 110, 24, 32
CH_MEL, CH_HARM, CH_CHORD, CH_BASS, CH_DRUM = 0, 1, 2, 3, 9
TAMB, RIDE_BELL = 54, 53

# Acordes: (fundamental MIDI do baixo, [notas do violão])
CHORDS = {
    "D": (38, [57, 62, 66]),   # A3 D4 F#4
    "G": (43, [55, 59, 62]),   # G3 B3 D4
}


class Score:
    def __init__(self, bpm, meter=(3, 4)):
        self.bpm = bpm
        self.meter = meter
        self.events = []  # (tick, ordem, Message)
        self.rng = random.Random(7)

    def note(self, ch, pitch, start, dur, vel, human=True):
        if pitch is None:
            return
        if human:
            start += self.rng.randint(-6, 6)
            vel = max(1, min(127, vel + self.rng.randint(-5, 5)))
        start = max(0, start)
        self.events.append((start, 1, Message("note_on", channel=ch, note=pitch, velocity=vel)))
        self.events.append((start + max(10, dur), 0, Message("note_off", channel=ch, note=pitch, velocity=0)))

    def program(self, ch, prog):
        self.events.append((0, -1, Message("program_change", channel=ch, program=prog)))

    def control(self, ch, cc, val):
        self.events.append((0, -1, Message("control_change", channel=ch, control=cc, value=val)))

    def save(self, path, end_tick):
        mid = MidiFile(ticks_per_beat=TPQ)
        track = MidiTrack()
        mid.tracks.append(track)
        track.append(MetaMessage("set_tempo", tempo=int(60_000_000 / self.bpm), time=0))
        track.append(MetaMessage("time_signature", numerator=self.meter[0], denominator=self.meter[1], time=0))
        last = 0
        for tick, _, msg in sorted(self.events, key=lambda e: (e[0], e[1])):
            msg.time = tick - last
            last = tick
            track.append(msg)
        track.append(MetaMessage("end_of_track", time=max(0, end_tick - last)))
        mid.save(path)


def jingle(kind, path):
    s = Score(112)
    s.program(CH_MEL, ACCORDION)
    s.program(CH_HARM, FIDDLE)
    s.program(CH_CHORD, NYLON)
    s.program(CH_BASS, ABASS)
    s.control(CH_MEL, 7, 100)
    s.control(CH_HARM, 7, 80)
    s.control(CH_CHORD, 7, 80)
    s.control(CH_BASS, 7, 92)
    q = BEAT // 2
    if kind == "win":
        for i, p in enumerate((62, 66, 69, 74)):
            s.note(CH_MEL, p, i * q, int(q * 0.9), 96, human=False)
            s.note(CH_HARM, p - 12, i * q, int(q * 0.9), 70, human=False)
        t = 4 * q
        for p in (62, 66, 69, 74, 78):
            s.note(CH_MEL, p, t, 4 * BEAT, 100, human=False)
        for p in (57, 62, 66):
            s.note(CH_CHORD, p, t, 4 * BEAT, 84, human=False)
        s.note(CH_BASS, 38, t, 4 * BEAT, 100, human=False)
        s.note(CH_DRUM, TAMB, t, q, 90, human=False)
        s.note(CH_DRUM, RIDE_BELL, t, q, 70, human=False)
        end = t + 4 * BEAT
    elif kind == "lose":
        for i, p in enumerate((71, 69, 66, 62)):
            s.note(CH_MEL, p, i * BEAT, int(BEAT * 0.95), 80, human=False)
            s.note(CH_HARM, p - 12, i * BEAT, int(BEAT * 0.95), 60, human=False)
        t = 4 * BEAT
        for p in (59, 62, 66):
            s.note(CH_MEL, p - 12, t, 4 * BEAT, 72, human=False)
            s.note(CH_CHORD, p, t, 4 * BEAT, 70, human=False)
        s.note(CH_BASS, 35, t, 4 * BEAT, 96, human=False)
        end = t + 4 * BEAT
    else:  # empate
        for t, (root, voicing) in enumerate((CHORDS["G"], CHORDS["D"])):
            for p in voicing:
                s.note(CH_MEL, p, t * 2 * BEAT, int(BEAT * 1.9), 78, human=False)
                s.note(CH_CHORD, p, t * 2 * BEAT, int(BEAT * 1.9), 72, human=False)
            s.note(CH_BASS, root, t * 2 * BEAT, int(BEAT * 1.9), 90, human=False)
        end = 4 * BEAT
    s.save(path, end + BEAT)


if __name__ == "__main__":
    out = sys.argv[1]
    for k in ("win", "lose", "draw"):
        jingle(k, f"{out}/{k}.mid")
