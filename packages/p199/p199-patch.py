import re, sys, os, shutil
root, bak, undo = sys.argv[1], sys.argv[2], sys.argv[3] == 'undo'
pat = re.compile(r'<p class="credit small">.*?</p>', re.S)
new = '<p class="credit small">&copy; NebrasCRM</p>'
hits = []
for d in ('html',):
    for dp, dn, fn in os.walk(os.path.join(root, d)):
        for f in fn:
            p = os.path.join(dp, f)
            try: s = open(p, encoding='utf-8').read()
            except Exception: continue
            if 'class="credit small"' in s: hits.append(p)
if undo:
    for p in hits:
        b = os.path.join(bak, os.path.relpath(p, root))
        if os.path.exists(b): shutil.copy2(b, p); print('restored', p)
    sys.exit(0)
if not hits:
    print('STOP: no template with the footer found. Nothing changed.'); sys.exit(1)
for p in hits:
    s = open(p, encoding='utf-8').read()
    n, c = pat.subn(new, s)
    if c == 0: print('skip', p); continue
    b = os.path.join(bak, os.path.relpath(p, root)); os.makedirs(os.path.dirname(b), exist_ok=True)
    if not os.path.exists(b): shutil.copy2(p, b)
    open(p, 'w', encoding='utf-8').write(n)
    print('patched', p, c)
