"""Build the prototype: inline icons + shared reducer into site/index.html and write the Netlify Function."""
import re, json, os
ROOT = os.path.dirname(os.path.abspath(__file__))
ICONS = os.environ.get('TABLER_DIR') or next((d for d in [os.path.join(ROOT, 'node_modules/@tabler/icons/icons/outline/'), '/home/claude/redo/node_modules/@tabler/icons/icons/outline/'] if os.path.isdir(d)), '')
if not ICONS.endswith('/'): ICONS += '/'
src = open(f'{ROOT}/src/app.html').read()
reducer = open(f'{ROOT}/src/reducer.js').read()
src = src.replace('/*__REDUCER__*/', reducer)
names = sorted(n for n in set(re.findall(r"'([a-z0-9-]{1,30})'", src)) if os.path.exists(ICONS + n + '.svg'))
icons = {}
for n in names:
    s = open(ICONS + n + '.svg').read()
    s = re.sub(r'<!--.*?-->', '', s, flags=re.S); s = re.sub(r'\s+', ' ', s).strip()
    s = re.sub(r'\s(class|width|height)="[^"]*"', '', s)
    icons[n] = s
used = set(re.findall(r"ic\('([a-z0-9-]+)'", src))
missing = sorted(used - set(icons))
if missing: print('MISSING ICONS', missing)
out = src.replace('/*__ICONS__*/{}', json.dumps(icons))
os.makedirs(f'{ROOT}/site', exist_ok=True)
open(f'{ROOT}/site/index.html', 'w').write(out)
os.makedirs(f'{ROOT}/netlify/functions', exist_ok=True)
open(f'{ROOT}/netlify/functions/reducer.mjs', 'w').write('// generated from src/reducer.js by build.py\n' + reducer + '\nexport { applyAction, emptyState };\n')
open(f'{ROOT}/netlify/functions/api.mjs', 'w').write(open(f'{ROOT}/src/api.mjs').read())
print('icons', len(icons), 'bytes', len(out))
