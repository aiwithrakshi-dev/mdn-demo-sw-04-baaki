#!/usr/bin/env python3
# Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984
"""Build verbatim narration captions from actual ASR word timing, not interpolated timing.

Usage: python3 scripts/caption-product-tour.py <transcription.json>
The speech script is authoritative for spelling/punctuation; ASR supplies timing.
"""
import difflib
import json
import pathlib
import re
import sys
import textwrap

ROOT = pathlib.Path(__file__).resolve().parents[1]
MEDIA = ROOT / 'docs/recordings/product-tour'
script = json.loads((MEDIA / 'narration-script.json').read_text())
chapters = json.loads((MEDIA / 'chapters.json').read_text())['chapters']
asr = json.loads(pathlib.Path(sys.argv[1]).read_text())
words = asr['words']
expected = []
for chapter in chapters:
    expected.extend(script['segments'][chapter['id']].split())


def norm(word):
    return re.sub(r'[^a-z0-9]', '', word.lower())


mapping = {}
matcher = difflib.SequenceMatcher(None, [norm(w) for w in expected],
                                  [norm(w['text']) for w in words], autojunk=False)
for tag, a, b, c, d in matcher.get_opcodes():
    if tag == 'equal' or (tag == 'replace' and b - a == d - c):
        mapping.update({i: c + i - a for i in range(a, b)})
    if tag != 'equal':
        print('ASR spelling/tokenization difference:', tag, expected[a:b], [w['text'] for w in words[c:d]])


def stamp(seconds):
    ms = round(seconds * 1000)
    hour, ms = divmod(ms, 3600000)
    minute, ms = divmod(ms, 60000)
    second, ms = divmod(ms, 1000)
    return f'{hour:02}:{minute:02}:{second:02}.{ms:03}'


cues = []
cursor = 0
for chapter in chapters:
    tokens = script['segments'][chapter['id']].split()
    offset = cursor
    group = []
    groups = []
    for token in tokens:
        group.append(token)
        if len(' '.join(group)) >= 62 or token.endswith(('.', ';', '?', '!')):
            groups.append(group)
            group = []
    if group:
        groups.append(group)
    for group in groups:
        first, last = offset, offset + len(group) - 1
        # Caption boundaries must have directly measured timestamps. Never estimate missing words.
        if first not in mapping or last not in mapping:
            raise ValueError(f'Unmapped caption boundary: {" ".join(group)}. Review ASR alignment.')
        start, end = words[mapping[first]]['start'], words[mapping[last]]['end']
        end = min(chapter['start'] + chapter['duration'], end + 0.12)
        start = max(chapter['start'], start)
        if end <= start:
            raise ValueError('Invalid caption timing')
        text = '\n'.join(textwrap.wrap(' '.join(group), width=42, break_long_words=False))
        cues.append({'start': start, 'end': end, 'text': text})
        offset += len(group)
    cursor += len(tokens)

for index in range(len(cues) - 1):
    cues[index]['end'] = min(cues[index]['end'], cues[index + 1]['start'])
    if cues[index]['end'] <= cues[index]['start']:
        raise ValueError('Overlapping or zero-length captions')

vtt = 'WEBVTT\n\n' + '\n\n'.join(
    f'{i + 1}\n{stamp(cue["start"])} --> {stamp(cue["end"])}\n{cue["text"]}'
    for i, cue in enumerate(cues)) + '\n'
(ROOT / 'client/public/media/baaki-product-tour-narrated.vtt').write_text(vtt)
(MEDIA / 'narration-caption-timing.json').write_text(json.dumps({
    'source': 'Measured ASR word timestamps; canonical script spelling and punctuation',
    'cues': cues}, indent=2) + '\n')
transcript = ['# Baaki — narrated product walkthrough', '',
              'Real screen recording; 2:38. English explanatory narration. All business data is fictional.', '',
              f'Voice: `{script["voice"]}` · Locale: `{script["language"]}`.', '']
for chapter in chapters:
    transcript.extend([f'## {stamp(chapter["start"])} — {chapter["title"]}', '',
                       script['segments'][chapter['id']], ''])
(MEDIA / 'TRANSCRIPT.md').write_text('\n'.join(transcript))
print(f'Wrote {len(cues)} measured-time, verbatim caption cues and the complete transcript.')
