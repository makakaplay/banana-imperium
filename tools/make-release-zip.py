"""Package the source and verified distribution, omitting hosting metadata."""
from pathlib import Path
import argparse,subprocess,zipfile,hashlib,json
p=argparse.ArgumentParser(description=__doc__);p.add_argument('output',type=Path);p.add_argument('--dist',type=Path);p.add_argument('--captures',type=Path);a=p.parse_args()
root=Path(__file__).resolve().parents[1]
a.output.parent.mkdir(exist_ok=True,parents=True)
files=subprocess.check_output(['git','ls-files','-z'],cwd=root).decode('utf-8').split('\0')
candidates={root/f for f in files if f and not f.startswith('.openai/')}
dist=(a.dist or root/'dist').resolve()
if not (dist/'index.html').is_file():raise SystemExit('Build and verify dist before packaging')
version=json.loads((root/'package.json').read_text())['version']
prefix=f'Banana_Imperium_{version}/'
screens=(a.captures.resolve() if a.captures else None)
with zipfile.ZipFile(a.output,'w',zipfile.ZIP_DEFLATED,compresslevel=7) as z:
 for f in sorted(candidates):
  if not f.is_file() or f.is_symlink():raise SystemExit(f'Expected regular release file: {f.relative_to(root)}')
  z.write(f,prefix+f.relative_to(root).as_posix())
 for f in sorted(dist.rglob('*')):
  if f.is_symlink():raise SystemExit(f'Unexpected symlink: {f}')
  if f.is_file():z.write(f,prefix+'dist/'+f.relative_to(dist).as_posix())
 if screens:
  for f in sorted(screens.rglob('*')):
   if f.is_file() and f.suffix.lower() in {'.png','.jpg','.webp'}:
    z.write(f,prefix+'screenshots/'+f.relative_to(screens).as_posix())
with zipfile.ZipFile(a.output) as z:
 assert z.testzip() is None
 assert prefix+'dist/index.html' in z.namelist()
 assert any(n.startswith(prefix+'dist/assets/macaque') and n.endswith('.glb') for n in z.namelist())
 assert prefix+'tools/avatar_marinus.blend' in z.namelist()
 print('files:',len(z.namelist()))
print('bytes:',a.output.stat().st_size)
print('sha256:',hashlib.sha256(a.output.read_bytes()).hexdigest())
