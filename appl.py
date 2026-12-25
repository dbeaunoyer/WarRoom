import json,re
c=None
for l in open('/root/.claude/projects/-home-user/a586982e-7b62-5109-8afc-4fa969594493.jsonl'):
    if 'function angles(motif' not in l: continue
    try: o=json.loads(l)
    except: continue
    m=o.get('message',{}).get('content')
    if isinstance(m,list):
        for b in m:
            if b.get('type')=='tool_use' and 'function angles(motif' in b['input'].get('command','') and 'rv2.cjs' in b['input']['command']: c=b['input']['command']
py=c.split("python3 - <<'E'\n",1)[1].split("\nE\n",1)[0]
a='''i=s.index("    a(1400, () =>"); j=s.index("    // Pour fermer proprement"); k=s.index("    const coupe = ",i);'''
assert py.count(a)==1
py=py.replace(a,'''i=k=s.index("    const coupe = "); j=s.index("    // Pour fermer proprement");''')
open('appl.py','w').write(py)
open('suite.sh','w').write(c[c.index("node --check src/reprise.js"):])