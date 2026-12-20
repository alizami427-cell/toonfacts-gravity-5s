"""Synthesized sci-fi curiosity music bed + SFX stems for '5 Detik Tanpa Gravitasi' (64.53s, 1936 frames @ 30fps)."""
import numpy as np, wave

SR = 48000
TOTAL_FRAMES = 1936
DUR = TOTAL_FRAMES / 30.0
N = int(round(DUR * SR))
rng = np.random.default_rng(981)

def env(n, a=0.005, r=0.22):
    t = np.arange(n) / SR
    return (np.minimum(1.0, t / max(a, 1e-4)) * np.exp(-t / max(r, 1e-4))).astype(np.float32)

def lp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1.0 / SR)
    X *= 1.0 / (1.0 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)

def hp_fast(x, cutoff):
    X = np.fft.rfft(x); f = np.fft.rfftfreq(len(x), 1.0 / SR)
    X *= 1.0 - 1.0 / (1.0 + (f / cutoff) ** 4)
    return np.fft.irfft(X, len(x)).astype(np.float32)

def place(buf, sig, t0, gain=1.0):
    i = int(round(t0 * SR)); j = min(N, i + len(sig))
    if i < N and j > i and i >= 0:
        buf[i:j] += sig[: j - i] * gain

midi = lambda m: 440.0 * 2.0 ** ((m - 69) / 12.0)

def synth_pluck(f, dur=0.30, bright=0.58):
    n = int(dur * SR); t = np.arange(n) / SR
    s = sum((bright ** k) * np.sin(2 * np.pi * f * (k + 1) * t) / (k + 1) for k in range(6))
    return (s * env(n, 0.003, dur * 0.34)).astype(np.float32)

def warm_pad(fs, dur):
    n = int(dur * SR); t = np.arange(n) / SR; s = np.zeros(n)
    for f in fs:
        ph = 2 * np.pi * f * t + 0.004 * np.sin(2 * np.pi * 4.5 * t)
        s += np.sin(ph) + 0.45 * np.sin(2 * ph) + 0.2 * np.sin(3 * ph)
    a = np.minimum(1.0, t / 0.09) * np.minimum(1.0, np.maximum(0.0, (dur - t) / 0.14))
    return lp_fast((s * a).astype(np.float32), 1600) / max(1, len(fs))

def drum(kind):
    if kind == "kick":
        n = int(0.32 * SR); t = np.arange(n) / SR; f = 48 + 100 * np.exp(-t * 34)
        return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9.0)).astype(np.float32)
    if kind == "hat":
        n = int(0.07 * SR); t = np.arange(n) / SR
        return hp_fast((rng.standard_normal(n) * np.exp(-t * 55)).astype(np.float32), 5500) * 0.45
    n = int(0.16 * SR); t = np.arange(n) / SR
    s = rng.standard_normal(n) * np.exp(-t * 28) * 0.6 + np.sin(2 * np.pi * 195 * t) * np.exp(-t * 22) * 0.45
    return hp_fast(s.astype(np.float32), 340)

# ---------------- MUSIC STEM (energetic sci-fi pulse -> DEAD STOP at 41.60s -> tense drop -> ironic happy end) ----------------
music = np.zeros(N, np.float32)
BPM = 118.0
beat = 60.0 / BPM
# Modern energetic driving progression: Dm -> Bb -> F -> C
prog = [
    (50, [62, 65, 69]),
    (46, [58, 62, 65]),
    (41, [53, 57, 60]),
    (48, [60, 64, 67]),
]

MUSIC_CUT = 41.60  # Cuts DEAD right before "Lalu, nol." (41.67s)!
bar = 0; tt = 0.0
while tt < MUSIC_CUT:
    root, ch = prog[bar % 4]
    place(music, warm_pad([midi(m) for m in ch], beat * 4 * 0.96), tt, 0.11)
    for b in range(4):
        tb = tt + b * beat
        if tb >= MUSIC_CUT:
            break
        place(music, drum("kick" if b % 2 == 0 else "snare"), tb, 0.50 if b % 2 == 0 else 0.28)
        place(music, drum("hat"), tb + beat * 0.5, 0.25)
        place(music, synth_pluck(midi(root - 12), 0.36, 0.45), tb, 0.38)
        # Bouncy sci-fi arpeggio
        place(music, synth_pluck(midi(ch[(b + bar) % 3] + 12), 0.22, 0.65), tb + beat * 0.25, 0.16)
        place(music, synth_pluck(midi(ch[(b + 1) % 3] + 12), 0.18, 0.60), tb + beat * 0.75, 0.14)
    bar += 1; tt += beat * 4

# Crisp dead cut right at 41.60s!
i_cut = int(MUSIC_CUT * SR); i_ramp = int((MUSIC_CUT - 0.025) * SR)
music[i_ramp:i_cut] *= np.linspace(1.0, 0.0, i_cut - i_ramp)
music[i_cut:] = 0.0

# Dark pulsing tension drone during gravity return & falling chaos (43.80s -> 57.90s)
t_d0, t_d1 = 43.80, 57.90
dn = int((t_d1 - t_d0) * SR); td = np.arange(dn) / SR
pulse = 0.65 + 0.35 * np.sin(2 * np.pi * 3.8 * td)
drone = (np.sin(2 * np.pi * 55 * td) + 0.55 * np.sin(2 * np.pi * 82.4 * td) + 0.35 * np.sin(2 * np.pi * 110.5 * td)) * pulse
drone *= np.minimum(1.0, td / 0.35) * np.minimum(1.0, np.maximum(0.0, (t_d1 - t_d0 - td) / 0.25))
place(music, lp_fast(drone.astype(np.float32), 540), t_d0, 0.24)
for b in range(28):
    tb = 49.6 + b * 0.29
    if tb < 57.8:
        place(music, drum("kick"), tb, 0.45)

# Ironic bright cheerful chime-chord bed during "Selamat, kamu berhasil selamat..." (58.00s -> 63.80s, cut hard on final slam!)
happy_chords = [
    (58.00, [60, 64, 67], 1.1, 0.18),
    (59.15, [65, 69, 72], 1.1, 0.18),
    (60.30, [67, 71, 74], 1.2, 0.20),
    (61.55, [60, 64, 67, 72], 2.1, 0.18),
]
for t0, ch, d, g in happy_chords:
    place(music, warm_pad([midi(m) for m in ch], d), t0, g)
i_endcut = int(63.85 * SR)
music[i_endcut:] *= np.linspace(1.0, 0.0, N - i_endcut) ** 6

# ---------------- SFX STEM ----------------
sfx = np.zeros(N, np.float32)
def noise(d): return rng.standard_normal(int(d * SR)).astype(np.float32)

def whoosh(d=0.45, hi=1700):
    n = int(d * SR); t = np.arange(n) / SR
    return (lp_fast(noise(d), hi) * np.sin(np.pi * t / d) ** 2 * 0.72).astype(np.float32)

def chime(f0=1568, d=0.85):
    n = int(d * SR); t = np.arange(n) / SR
    return (sum(np.sin(2 * np.pi * f0 * k * t) * np.exp(-t * (3.5 + k * 1.4)) / k for k in [1, 1.5, 2]) * 0.45).astype(np.float32)

def power_down(d=0.75):
    n = int(d * SR); t = np.arange(n) / SR
    f = 420 * np.exp(-t * 3.8) + 42
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.2) * 0.85).astype(np.float32)

def beep(f0=1180, d=0.18):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * f0 * t) * np.minimum(1, t / 0.01) * np.exp(-t * 14) * 0.6).astype(np.float32)

def pop_up(f0=320, d=0.18):
    n = int(d * SR); t = np.arange(n) / SR
    f = f0 * (1.0 + 1.4 * (t / d))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * t / d) * 0.55).astype(np.float32)

def wind_roar(d=6.2):
    n = int(d * SR); t = np.arange(n) / SR
    mod = 0.6 + 0.4 * np.sin(2 * np.pi * 0.75 * t)
    s = hp_fast(lp_fast(noise(d), 2200), 220) * mod * np.minimum(1, t / 0.35) * np.minimum(1, (d - t) / 0.4)
    return (s * 0.65).astype(np.float32)

def ocean_surge(d=3.6):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 1200) * (0.65 + 0.35 * np.sin(2 * np.pi * 1.6 * t))
    return (s * np.minimum(1, t / 0.3) * np.minimum(1, (d - t) / 0.4) * 0.68).astype(np.float32)

def crash(d=0.9):
    n = int(d * SR); t = np.arange(n) / SR
    th = np.sin(2 * np.pi * 68 * t * (1 + 0.8 * np.exp(-t * 32))) * np.exp(-t * 8.5) * 1.1
    ns = lp_fast(noise(d), 2600) * np.exp(-t * 5.2) * 0.75
    return (th + ns).astype(np.float32)

def splash(d=1.4):
    n = int(d * SR); t = np.arange(n) / SR
    s = lp_fast(noise(d), 4200) * np.exp(-t * 2.8) * np.minimum(1, t / 0.02) + lp_fast(noise(d), 380) * np.exp(-t * 6.5) * 1.35
    return (s * 0.85).astype(np.float32)

def sting(d=1.8):
    n = int(d * SR); t = np.arange(n) / SR
    low = np.sin(2 * np.pi * 40 * t) * np.exp(-t * 1.7) * 1.3
    hit = lp_fast(noise(d), 950) * np.exp(-t * 5.8) * 0.9
    stab = warm_pad([midi(45), midi(48), midi(51)], 1.2)
    s = low + hit; s[: len(stab)] += stab * 1.8 * np.exp(-np.arange(len(stab)) / SR * 2.2)
    return s.astype(np.float32)

def fall_whistle(d=1.75):
    # Classic cartoon falling whistle eeeee-OOOOOOW!!
    n = int(d * SR); t = np.arange(n) / SR
    f = 1480 * (0.22 ** (t / d))
    return (np.sin(2 * np.pi * np.cumsum(f) / SR) * np.minimum(1, t / 0.08) * np.minimum(1, (d - t) / 0.04) * 0.55).astype(np.float32)

def sub_thump(d=0.6):
    n = int(d * SR); t = np.arange(n) / SR
    return (np.sin(2 * np.pi * 46 * t) * np.exp(-t * 7.5) * 1.1).astype(np.float32)

F = lambda fr: fr / 30.0

place(sfx, chime(1568, 0.8), F(8), 0.55)          # Opening playful zero-G chime
place(sfx, whoosh(0.55), F(18), 0.5)
place(sfx, sting(1.2), F(94), 0.75)               # Hook doom snap!
place(sfx, crash(0.75), F(135), 0.9)              # Hook car slam 1
place(sfx, crash(0.65), F(158), 0.8)              # Hook rock slam
place(sfx, crash(0.8), F(180), 0.95)              # Hook car slam 2
place(sfx, whoosh(0.65), F(225), 0.55)            # Drone crane swoop
place(sfx, power_down(0.85), F(285), 1.0)         # Scientist switches GRAVITY OFF!
place(sfx, beep(1320, 0.22), F(330), 0.75)        # "Detik satu."
place(sfx, pop_up(300), F(368), 0.6)              # Objects detaching
place(sfx, pop_up(390), F(395), 0.6)
place(sfx, pop_up(460), F(415), 0.6)
place(sfx, pop_up(520), F(448), 0.65)             # Coffee orbs popping out of KOPI mug
place(sfx, pop_up(600), F(464), 0.65)
place(sfx, pop_up(700), F(478), 0.65)
place(sfx, whoosh(0.65, 1100), F(495), 0.7)       # Cars lifting
place(sfx, chime(1760, 0.9), F(555), 0.6)         # Miracle sparkle
place(sfx, beep(1320, 0.2), F(620), 0.75)         # "Detik dua."
place(sfx, whoosh(0.8, 1200), F(645), 0.6)        # Deep space Earth reveal
place(sfx, wind_roar(6.2), F(792), 0.85)          # 1,670 km/h gale roar!
place(sfx, whoosh(0.45, 2200), F(850), 0.75)
place(sfx, whoosh(0.45, 2200), F(915), 0.75)
place(sfx, beep(1480, 0.16), F(986), 0.7)         # "Detik tiga sampai lima."
place(sfx, beep(1480, 0.16), F(998), 0.7)
place(sfx, ocean_surge(3.6), F(1026), 0.8)        # Ocean bubbling skyward
place(sfx, chime(2200, 1.3), F(1110), 0.32)       # High-altitude ear-ringing shimmer
place(sfx, sub_thump(0.65), F(1252), 0.95)        # "Lalu..." dead-silence heartbeat
place(sfx, beep(780, 0.15), F(1293), 0.85)        # "...nol." stark countdown zero!
place(sfx, sting(1.9), F(1314), 1.0)              # MASSIVE STING: GRAVITY BACK ON!
place(sfx, whoosh(0.85, 2200), F(1335), 0.8)      # Freefall rush
place(sfx, crash(0.45), F(1410), 0.75)            # Hero lands on grass
place(sfx, whoosh(0.8, 1800), F(1495), 0.75)      # Sky full of falling objects
place(sfx, crash(0.85), F(1555), 0.95)            # Car 1 slams
place(sfx, crash(0.85), F(1590), 0.95)            # Taxi slams
place(sfx, crash(0.80), F(1625), 0.90)            # Boulders smash
place(sfx, splash(1.6), F(1662), 1.0)             # Giant ocean splash wall!
place(sfx, chime(1568, 0.95), F(1746), 0.75)      # Ironic happy "Selamat!" chime
place(sfx, fall_whistle(1.72), F(1864), 0.82)     # Classic falling whistle right above hero!
place(sfx, crash(0.95), F(1916), 1.0)             # FINAL COMIC CRASH SLAM!!
place(sfx, splash(0.8), F(1918), 0.85)            # Final water splash!

def save_wav(path, sig):
    peak = float(np.max(np.abs(sig))) or 1.0
    norm = sig / max(1.0, peak / 0.92)
    pcm = (np.clip(norm, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

save_wav("music.wav", music)
save_wav("sfx.wav", sfx)
print(f"stems written: music.wav & sfx.wav ({DUR:.2f}s, {N} samples)")
