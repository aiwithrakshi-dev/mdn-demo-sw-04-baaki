#!/usr/bin/env python3
# Design and developed by https://www.mydesignnexus.in/ | mydesignnexus | WhatsApp: +91 8861 241984
"""Add requested project developer credit as comments, preserving all existing code.

Dependencies, platform-managed assets, generated code, JSON/lockfiles, and applied
SQL migrations are never rewritten. The manifest covers those formats at project level.
"""
import json
import pathlib
import re
import subprocess

ROOT = pathlib.Path(__file__).resolve().parents[1]
ATTRIBUTION = json.loads((ROOT / 'developer-attribution.json').read_text())
TEXT = ATTRIBUTION['credit'] + ' | mydesignnexus | WhatsApp: ' + ATTRIBUTION['whatsappDisplay']
FILES = subprocess.check_output(['git', 'ls-files', '--cached', '--others', '--exclude-standard', '-z'], cwd=ROOT).decode().split('\0')
EXTENSIONS = {'.ts', '.tsx', '.js', '.mjs', '.cjs', '.py', '.css', '.html'}
tagged = []
covered = []
for name in sorted(set(FILES)):
    path = ROOT / name
    if not name or not path.is_file():
        continue
    if path.suffix == '.sql':
        covered.append({'file': name, 'reason': 'Applied migration: preserve checksum and history'})
        continue
    if path.suffix not in EXTENSIONS:
        continue
    original = path.read_text()
    generated_header = re.search(
        r'^\s*(?://|/\*|\*|#|<!--)[^\n]*(?:@generated|auto-generated|DO NOT EDIT)',
        original[:1500], re.I | re.M)
    if '/__manus__/' in name or generated_header:
        covered.append({'file': name, 'reason': 'Platform-managed or generated source: do not rewrite'})
        continue
    if TEXT not in original[:1000]:
        if path.suffix == '.py':
            comment = '# ' + TEXT + '\n'
        elif path.suffix == '.html':
            comment = '<!-- ' + TEXT + ' -->\n'
        else:
            comment = '/* ' + TEXT + ' */\n'
        lines = original.splitlines(keepends=True)
        position = 1 if lines and lines[0].startswith('#!') else 0
        if path.suffix == '.py' and position < len(lines) and re.search(r'coding[:=]', lines[position]):
            position += 1
        lines.insert(position, comment)
        path.write_text(''.join(lines))
    tagged.append(name)
manifest = {'attribution': ATTRIBUTION, 'commentedSourceFiles': tagged,
            'coveredWithoutRewriting': covered,
            'nonCommentableFormats': 'JSON, lockfiles and binary assets inherit developer-attribution.json; their formats and third-party licenses are unchanged.'}
(ROOT / 'docs/SOURCE_ATTRIBUTION.json').write_text(json.dumps(manifest, indent=2) + '\n')
print(f'Project attribution present in {len(tagged)} source files; {len(covered)} generated/migration files preserved.')
