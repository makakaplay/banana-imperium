"""Copy an already-tested production build into a GitHub Pages branch folder."""
from pathlib import Path
import argparse, hashlib, shutil
p=argparse.ArgumentParser(description=__doc__);p.add_argument('production',type=Path);p.add_argument('output',type=Path);a=p.parse_args()
assert (a.production/'index.html').is_file(), 'Not a Vite production directory'
assert not a.output.exists() or not any(a.output.iterdir()), 'Use a new empty directory'
for f in a.production.rglob('*'):
 if f.is_symlink(): raise SystemExit('Not copying symlinks')
 if f.is_file() and (f.name.startswith('.') or f.suffix=='.map'):raise SystemExit(f'Unexpected file {f.name}')
shutil.copytree(a.production,a.output,dirs_exist_ok=True)
(a.output/'.nojekyll').write_text('\n')
(a.output/'README.md').write_text('# Banana Imperium · Visual Renaissance\n\nStatic browser release 2.0.0. Play from GitHub Pages. Use `?mode=survey` to explore freely. Saved games stay in browser storage and do not travel between hosting origins.\n\nThe art is original to the game. Three.js is distributed under the MIT license.\n',encoding='utf-8')
for f in sorted(a.output.rglob('*')):
 if f.is_file():
  print(hashlib.sha256(f.read_bytes()).hexdigest(),f.relative_to(a.output))
