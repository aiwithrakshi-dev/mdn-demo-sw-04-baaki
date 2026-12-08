#!/usr/bin/env python3
# Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984
"""Align short-film explanations to the actual visible actions, without clipping words."""
import array
import json
import pathlib
import subprocess
import wave

ROOT = pathlib.Path(__file__).resolve().parents[1]
RAW = ROOT / 'docs/recordings/raw/branding'
SCRIPT = json.loads((ROOT / 'docs/recordings/branding-script.json').read_text())
results = {}
for film_id in ['landing', 'paid']:
    film = SCRIPT[film_id]
    mixed = array.array('h', [0]) * round(film['duration'] * 48000)
    segments = []
    for clip in film['segments']:
        source = RAW / (clip['id'] + '.wav')
        length = float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries',
                                               'format=duration', '-of', 'csv=p=0', str(source)]))
        slot = clip['end'] - clip['start']
        tempo = max(1, (length + 0.04) / slot)
        if tempo > 1.06:
            raise ValueError(f'{clip["id"]}: shorten and regenerate the spoken explanation ({length}s in {slot}s)')
        aligned = RAW / (clip['id'] + '-aligned.wav')
        subprocess.run(['ffmpeg', '-y', '-v', 'error', '-i', str(source), '-af',
                        f'atempo={tempo},aresample=48000', '-ar', '48000', '-ac', '1',
                        '-c:a', 'pcm_s16le', str(aligned)], check=True)
        with wave.open(str(aligned)) as audio:
            samples = array.array('h', audio.readframes(audio.getnframes()))
        start = round(clip['start'] * 48000)
        if start + len(samples) > round(clip['end'] * 48000):
            raise ValueError('Speech exceeds its measured visual cue window')
        mixed[start:start + len(samples)] = samples
        segments.append({**clip, 'sourceDuration': length, 'tempo': tempo,
                         'actualAudioEnd': (start + len(samples)) / 48000})
        print(f'{clip["id"]}: starts {clip["start"]:.2f}s, ends {(start + len(samples)) / 48000:.2f}s', flush=True)
    with wave.open(str(RAW / (film_id + '.wav')), 'wb') as audio:
        audio.setparams((1, 2, 48000, 0, 'NONE', 'not compressed'))
        audio.writeframes(mixed.tobytes())
    results[film_id] = {'duration': film['duration'], 'segments': segments}
(ROOT / 'docs/recordings/short-narration-timing.json').write_text(json.dumps(results, indent=2) + '\n')
