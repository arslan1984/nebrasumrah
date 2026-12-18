import sys, os, json
A = os.environ.get('APP')
def P(rel): return (A + '/' + rel) if A else sys.argv[1] + '/' + rel
def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)
HERE = os.path.dirname(os.path.abspath(__file__))

# 1 route for leads
f = P('custom/Espo/Custom/Resources/routes.json'); R = json.loads(rd(f))
if not any(r.get('route') == '/HkSeen/:entity/:id' for r in R):
    R.append({'route': '/HkSeen/:entity/:id', 'method': 'post', 'actionClassName': 'Espo\\Custom\\Api\\HkSeen'})
    wr(f, json.dumps(R, indent=4, ensure_ascii=False)); print('OK route')
else: print('SKIP route')

# 2 Lead.seenAt
f = P('custom/Espo/Custom/Resources/metadata/entityDefs/Lead.json')
d = json.loads(rd(f)) if os.path.isfile(f) else {}
d.setdefault('fields', {})
if 'seenAt' not in d['fields']:
    d['fields']['seenAt'] = {'type': 'datetime', 'readOnly': True, 'layoutListDisabled': True, 'layoutDetailDisabled': True, 'layoutMassUpdateDisabled': True}
    wr(f, json.dumps(d, indent=1)); print('OK lead field')
else: print('SKIP lead field')

# 3 replace the HKB30 block with HKB31
f = P('client/custom/src/hk-badge.js'); s = rd(f)
if 'HKB31' not in s:
    i = s.find('/* HKB30')
    if i < 0: print('ANCHOR-MISSING HKB30'); sys.exit(1)
    s = s[:i] + rd(os.path.join(HERE, 'hkb31.js'))
    wr(f, s); print('OK badge')
else: print('SKIP badge')

# 4 My Team: website customers are not agents or sub-admins
f = P('custom/Espo/Custom/Controllers/MyTeam.php'); s = rd(f)
if 'HKP31' not in s:
    a = "            $acc = $this->accountOf($u);\n            $rep = "
    if s.count(a) != 1: print('ANCHOR-MISSING myteam'); sys.exit(1)
    s = s.replace(a, "            $acc = $this->accountOf($u);\n\n            /* HKP31: website customers (direct customers) are not agents or sub-admins */\n            $an = $acc ? (string) ($this->em->getEntityById('Account', $acc)?->get('name')) : '';\n\n            if ($u->isPortal() && stripos($an, 'WEBSITE ') === 0) {\n                continue;\n            }\n\n            $rep = ")
    wr(f, s); print('OK myteam')
else: print('SKIP myteam')
