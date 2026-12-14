#!/usr/bin/env python3
"""Build the static submission zip with index.html at the archive root."""
from pathlib import Path
from zipfile import ZipFile, ZIP_DEFLATED
import hashlib

root = Path(__file__).resolve().parents[1]
out = root / 'dist' / 'gaiwan-teahouse.zip'
out.parent.mkdir(exist_ok=True)
include = ['index.html', 'styles.css', 'README.md', 'LICENSE']
include += [str(p.relative_to(root)) for p in sorted((root / 'src').glob('*.js'))]
include += ['assets/cover.png', 'assets/thumbnail.png']
with ZipFile(out, 'w', ZIP_DEFLATED, compresslevel=9) as zf:
    for rel in include:
        zf.write(root / rel, rel)
digest = hashlib.sha256(out.read_bytes()).hexdigest()
print(f'{out} ({out.stat().st_size} bytes)')
print(f'sha256 {digest}')
with ZipFile(out) as zf:
    for name in zf.namelist():
        print(name)
