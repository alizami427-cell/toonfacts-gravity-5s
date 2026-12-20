#!/usr/bin/env python3
"""Exact gated-RMS level-locked mixer: music = -6.0 dB vs voice (50%), SFX peaks capped <= 0.7x voice peak.
Usage: python3 mix.py voice.wav music.wav sfx.wav [mix_raw.wav]
"""
import sys, subprocess, wave
import numpy as np

SR = 48000

def load_mono(path, target_n=None):
    raw = subprocess.run(
        ["ffmpeg", "-v", "error", "-i", path, "-ac", "1", "-ar", str(SR), "-f", "f32le", "-"],
        capture_output=True, check=True,
    ).stdout
    x = np.frombuffer(raw, np.float32).copy()
    if target_n is None:
        return x
    out = np.zeros(target_n, np.float32)
    out[: min(target_n, len(x))] = x[:target_n]
    return out

def gated_rms(x, gate_db=-35.0):
    win = int(0.05 * SR)
    n_blk = len(x) // win
    if n_blk == 0:
        return float(np.sqrt(np.mean(x ** 2)) + 1e-12)
    blks = x[: n_blk * win].reshape(n_blk, win)
    rms = np.sqrt(np.mean(blks ** 2, axis=1))
    pk = float(np.max(rms))
    if pk <= 1e-9:
        return 1e-9
    thr = pk * (10.0 ** (gate_db / 20.0))
    active = rms[rms >= thr]
    return float(np.sqrt(np.mean(active ** 2))) if len(active) else float(np.sqrt(np.mean(rms ** 2)))

def main():
    v_path, m_path, s_path = sys.argv[1], sys.argv[2], sys.argv[3]
    out_path = sys.argv[4] if len(sys.argv) > 4 else "mix_raw.wav"

    voice = load_mono(v_path)
    N = len(voice)
    music = load_mono(m_path, N)
    sfx = load_mono(s_path, N)

    v_rms = gated_rms(voice)
    v_peak = float(np.max(np.abs(voice))) or 1e-6

    # Lock music to EXACT 50% of voice gated RMS (-6.02 dB -> exact -6.0 dB target = 10^(-6/20))
    m_rms = gated_rms(music)
    m_target = v_rms * (10.0 ** (-6.0 / 20.0))
    music_scaled = music * (m_target / max(m_rms, 1e-9))

    # Scale SFX to <= 48% of voice RMS AND cap peaks strictly at 0.70x voice peak
    s_rms = gated_rms(sfx)
    s_gain = (v_rms * 0.48) / max(s_rms, 1e-9)
    sfx_scaled = sfx * s_gain
    s_cap = v_peak * 0.70
    s_pk = float(np.max(np.abs(sfx_scaled)))
    if s_pk > s_cap:
        sfx_scaled *= (s_cap / s_pk)

    # Verify exact levels (no dynamic ducking, pure linear balance!)
    m_db = 20.0 * np.log10(gated_rms(music_scaled) / max(v_rms, 1e-9))
    s_ratio = float(np.max(np.abs(sfx_scaled))) / v_peak

    mix = voice + music_scaled + sfx_scaled
    # Single linear headroom scale if sum exceeds 0.96 (preserves exact voice:music:sfx ratio!)
    mix_pk = float(np.max(np.abs(mix)))
    if mix_pk > 0.96:
        mix = mix * (0.96 / mix_pk)

    fade = int(0.03 * SR)
    mix[-fade:] *= np.linspace(1.0, 0.0, fade)

    pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(out_path, "wb") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(pcm.tobytes())

    print(f"voice_rms={v_rms:.4f} voice_peak={v_peak:.4f}")
    print(f"music {m_db:+.1f} dB vs voice (target -6.0 dB)")
    print(f"sfx_peak/voice_peak = {s_ratio:.2f}x (cap <= 0.70x)")
    print(f"wrote {out_path} ({N / SR:.2f}s)")

if __name__ == "__main__":
    main()
