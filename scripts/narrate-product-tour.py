#!/usr/bin/env python3
# Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984
"""Align generated speech to the existing screen recording without changing its pictures.

Generate the WAV files listed in narration-script.json with the documented voice first.
This script never calls a model and never accesses the app database.
"""
import json
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[1]
MEDIA = ROOT / 'docs/recordings/product-tour'
RAW = ROOT / 'docs/recordings/raw/narration'
CHAPTERS = json.loads((MEDIA / 'chapters.json').read_text())
SCRIPT = json.loads((MEDIA / 'narration-script.json').read_text())
ARCHIVED_SOURCE = ROOT / 'docs/recordings/raw/branding/originals/baaki-product-tour.mp4'
SOURCE = ARCHIVED_SOURCE if ARCHIVED_SOURCE.exists() else MEDIA / 'baaki-product-tour.mp4'
OUTPUT = MEDIA / 'baaki-product-tour-narrated.mp4'


def run(args):
    result = subprocess.run(args, capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr)
    return result


def duration(path):
    return float(run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                      '-of', 'csv=p=0', str(path)]).stdout)


def loudness(path):
    result = run(['ffmpeg', '-hide_banner', '-i', str(path), '-af',
                  'loudnorm=I=-16:TP=-2:LRA=7:print_format=json', '-f', 'null', '-'])
    return json.loads(re.findall(r'\{[^{}]+\}', result.stderr)[-1])


RAW.mkdir(parents=True, exist_ok=True)
timings = []
parts = []
for chapter in CHAPTERS['chapters']:
    key = chapter['id']
    source = RAW / f'{key}.wav'
    length = duration(source)
    delay = 0.08
    # Close only tiny timing gaps. Longer speech must be rewritten and regenerated.
    tempo = max(1.0, (length + delay + 0.02) / chapter['duration'])
    if tempo > 1.06:
        raise ValueError(f'{key}: rewrite speech; required tempo {tempo:.3f} exceeds 1.06')
    output = RAW / f'{key}-aligned.wav'
    samples = round(chapter['duration'] * 48000)
    filters = (f'atempo={tempo:.9f},loudnorm=I=-17:TP=-2:LRA=7,'
               f'aresample=48000,asetpts=N/SR/TB,adelay=80:all=1,'
               f'apad=whole_len={samples},atrim=end_sample={samples},asetpts=N/SR/TB')
    run(['ffmpeg', '-y', '-v', 'error', '-i', str(source), '-af', filters,
         '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', str(output)])
    if abs(duration(output) - chapter['duration']) > 1 / 48000:
        raise ValueError(f'{key}: aligned audio duration differs from the scene')
    parts.append(output)
    timings.append({**chapter, 'text': SCRIPT['segments'][key],
                    'sourceVoiceSeconds': length, 'tempo': tempo,
                    'voiceStart': round(chapter['start'] + delay, 3),
                    'voiceEnd': round(chapter['start'] + delay + length / tempo, 3)})
    print(f'Aligned {key}: {length:.2f}s voice in {chapter["duration"]:.2f}s scene; tempo {tempo:.3f}', flush=True)

concat = RAW / 'aligned-parts.txt'
concat.write_text(''.join(f"file '{p}'\n" for p in parts))
joined = RAW / 'narration-aligned.wav'
run(['ffmpeg', '-y', '-v', 'error', '-f', 'concat', '-safe', '0', '-i', str(concat),
     '-c:a', 'pcm_s16le', str(joined)])
measurement = loudness(joined)
normalizer = ('loudnorm=I=-16:TP=-2:LRA=7:linear=true:'
              f'measured_I={measurement["input_i"]}:'
              f'measured_TP={measurement["input_tp"]}:'
              f'measured_LRA={measurement["input_lra"]}:'
              f'measured_thresh={measurement["input_thresh"]}:'
              f'offset={measurement["target_offset"]},aresample=48000')
normalized = RAW / 'narration-final.wav'
run(['ffmpeg', '-y', '-v', 'error', '-i', str(joined), '-af', normalizer,
     '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', str(normalized)])
run(['ffmpeg', '-y', '-v', 'error', '-i', str(SOURCE), '-i', str(normalized),
     '-map', '0:v:0', '-map', '1:a:0', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k',
     '-ar', '48000', '-t', str(CHAPTERS['duration']), '-movflags', '+faststart',
     '-metadata:s:a:0', 'language=eng', '-metadata',
     'comment=Real Baaki demo screen recording with generated explanatory narration', str(OUTPUT)])
(MEDIA / 'narration-timing.json').write_text(json.dumps({
    'duration': CHAPTERS['duration'], 'voice': SCRIPT['voice'], 'language': SCRIPT['language'],
    'audio': True, 'sourceVideo': SOURCE.name, 'outputVideo': OUTPUT.name,
    'chapters': timings}, indent=2) + '\n')
(MEDIA / 'audio-loudness.json').write_text(json.dumps({
    'targetIntegratedLufs': -16, 'targetTruePeakDbtp': -2,
    'beforeNormalization': measurement, 'encodedFinal': loudness(OUTPUT)}, indent=2) + '\n')
probe = run(['ffprobe', '-v', 'error', '-show_entries',
             'stream=codec_name,codec_type,width,height,r_frame_rate,sample_rate,channels:format=duration,size',
             '-of', 'json', str(OUTPUT)]).stdout
(MEDIA / 'technical.json').write_text(probe)
print(f'Finished {OUTPUT}: {duration(OUTPUT):.2f}s', flush=True)
