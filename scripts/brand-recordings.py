#!/usr/bin/env python3
# Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984
"""Brand delivered screen recordings without cropping product screens or changing timing.

Original masters are archived in the ignored raw folder before export. This command
is idempotent: it always starts from those unbranded masters, never a prior export.
Generate the two short-film WAVs documented in docs/recordings/branding-script.json first.
"""
import hashlib
import json
import pathlib
import shutil
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[1]
RECORDINGS = ROOT / 'docs/recordings'
RAW = RECORDINGS / 'raw/branding'
ORIGINALS = RAW / 'originals'
CREDIT = json.loads((ROOT / 'developer-attribution.json').read_text())
FONT = '/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf'
BOLD = '/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf'


def run(args):
    result = subprocess.run(args, capture_output=True, text=True)
    if result.returncode:
        raise RuntimeError(result.stderr)
    return result


def probe(path):
    return json.loads(run(['ffprobe', '-v', 'error', '-show_streams', '-show_format',
                           '-of', 'json', str(path)]).stdout)


def audio_hash(path):
    data = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', str(path),
                                    '-map', '0:a:0', '-c:a', 'copy', '-f', 'adts', '-'])
    return hashlib.sha256(data).hexdigest()


ORIGINALS.mkdir(parents=True, exist_ok=True)
for name, value in {
    'credit': 'Design and developed by', 'website': CREDIT['website'],
    'brand': CREDIT['brand'],
    'contact': 'Contact us on WhatsApp: ' + CREDIT['whatsappDisplay'],
}.items():
    (RAW / f'{name}.txt').write_text(value + '\n')

films = [
    {'id': 'tour', 'file': 'product-tour/baaki-product-tour-narrated.mp4',
     'output': 'product-tour/baaki-product-tour-narrated-branded.mp4'},
    {'id': 'landing', 'file': 'landing-scroll.mp4', 'output': 'landing-scroll.mp4',
     'voice': 'landing.wav', 'delay': 0.0},
    {'id': 'paid', 'file': 'paid-moment.mp4', 'output': 'paid-moment.mp4',
     'voice': 'paid.wav', 'delay': 0.0},
]
manifest = {'attribution': CREDIT, 'creditRailHeight': 80, 'films': []}
for film in films:
    current = RECORDINGS / film['file']
    source = ORIGINALS / (film['id'] + '.mp4')
    if not source.exists():
        shutil.copy2(current, source)
    info = probe(source)
    video = next(s for s in info['streams'] if s['codec_type'] == 'video')
    width, height = video['width'], video['height']
    length = float(info['format']['duration'])
    output = RECORDINGS / film['output']
    # A separate 80px credit rail preserves the entire screen and existing caption band.
    filters = ','.join([
        f'pad=iw:ih+80:0:0:color=0xF7F8F9',
        f'drawbox=x=0:y={height}:w=iw:h=1:color=0xE1E4E9:t=fill',
        f'drawtext=fontfile={FONT}:textfile={RAW / "credit.txt"}:fontcolor=0x59606B:fontsize=20:x=28:y={height + 13}',
        f'drawtext=fontfile={FONT}:textfile={RAW / "website.txt"}:fontcolor=0x0B6FB8:fontsize=19:x=28:y={height + 45}',
        f'drawtext=fontfile={BOLD}:textfile={RAW / "brand.txt"}:fontcolor=0x111418:fontsize=28:x=w-tw-28:y={height + 8}',
        f'drawtext=fontfile={FONT}:textfile={RAW / "contact.txt"}:fontcolor=0x59606B:fontsize=18:x=w-tw-28:y={height + 48}',
    ])
    args = ['ffmpeg', '-y', '-v', 'error', '-i', str(source)]
    if film.get('voice'):
        voice = RAW / film['voice']
        voice_length = float(probe(voice)['format']['duration'])
        if voice_length + film['delay'] > length:
            raise ValueError(f'{film["id"]}: shorten narration; it does not fit the actual recording')
        args += ['-i', str(voice), '-map', '0:v:0', '-map', '1:a:0', '-af',
                 f'loudnorm=I=-16:TP=-2:LRA=7,aresample=48000,asetpts=N/SR/TB,'
                 f'adelay={round(film["delay"] * 1000)}:all=1,apad=whole_len={round(length * 48000)},'
                 f'atrim=end_sample={round(length * 48000)},asetpts=N/SR/TB',
                 '-c:a', 'aac', '-b:a', '128k']
    else:
        args += ['-map', '0:v:0', '-map', '0:a:0', '-c:a', 'copy']
    args += ['-vf', filters, '-c:v', 'libx264', '-preset', 'fast', '-crf', '20',
             '-pix_fmt', 'yuv420p', '-r', '25', '-t', str(length), '-movflags', '+faststart',
             '-metadata', 'artist=mydesignnexus', '-metadata', 'copyright=' + CREDIT['credit'],
             '-metadata', 'comment=' + CREDIT['website'] + ' | WhatsApp ' + CREDIT['whatsappDisplay'],
             str(output)]
    print(f'Branding {film["id"]}: full {width}x{height} screen + 80px credit rail', flush=True)
    run(args)
    result = probe(output)
    assert abs(float(result['format']['duration']) - length) < 0.05
    item = {'id': film['id'], 'file': film['output'], 'duration': length,
            'width': width, 'height': height + 80, 'audio': True,
            'voiceDelay': film.get('delay', 0), 'sourceArchive': str(source.relative_to(ROOT))}
    if film['id'] == 'tour':
        item['sourceAudioSha256'] = audio_hash(source)
        item['finalAudioSha256'] = audio_hash(output)
        assert item['sourceAudioSha256'] == item['finalAudioSha256']
        # Historical local download names also receive the final watermarked film.
        for legacy in ['baaki-product-tour-narrated.mp4', 'baaki-product-tour.mp4']:
            legacy_path = RECORDINGS / 'product-tour' / legacy
            backup = ORIGINALS / legacy
            if not backup.exists():
                shutil.copy2(legacy_path, backup)
            shutil.copy2(output, legacy_path)
        run(['ffmpeg', '-y', '-v', 'error', '-ss', '2', '-i', str(output), '-frames:v', '1',
             str(RECORDINGS / 'product-tour/baaki-product-tour-branded-poster.jpg')])
    else:
        webm = output.with_suffix('.webm')
        backup = ORIGINALS / webm.name
        if not backup.exists():
            shutil.copy2(webm, backup)
        run(['ffmpeg', '-y', '-v', 'error', '-i', str(output), '-c:v', 'libvpx-vp9',
             '-deadline', 'realtime', '-cpu-used', '8', '-b:v', '0', '-crf', '32',
             '-c:a', 'libopus', '-b:a', '96k', str(webm)])
        item['webm'] = str(webm.relative_to(RECORDINGS))
    manifest['films'].append(item)
    print(f'Finished {film["id"]}: {length:.2f}s, narration present', flush=True)
(RECORDINGS / 'branding-manifest.json').write_text(json.dumps(manifest, indent=2) + '\n')
