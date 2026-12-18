import sys, os, json
A = os.environ.get('APP')
def P(rel): return (A + '/' + rel) if A else sys.argv[1] + '/' + rel
def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)

# 1 route
f = P('custom/Espo/Custom/Resources/routes.json'); R = json.loads(rd(f))
if not any(r.get('route') == '/HkSeen/:id' for r in R):
    R.append({'route': '/HkSeen/:id', 'method': 'post', 'actionClassName': 'Espo\\Custom\\Api\\HkSeen'})
    wr(f, json.dumps(R, indent=4, ensure_ascii=False)); print('OK route')
else: print('SKIP route')

# 2 field
f = P('custom/Espo/Custom/Resources/metadata/entityDefs/CPackageBooking.json'); d = json.loads(rd(f))
if 'seenAt' not in d['fields']:
    d['fields']['seenAt'] = {'type': 'datetime', 'readOnly': True, 'layoutListDisabled': True, 'layoutDetailDisabled': True, 'layoutMassUpdateDisabled': True}
    wr(f, json.dumps(d, indent=1)); print('OK field')
else: print('SKIP field')

# 3 Agent Applications: sign-ups only
f = P('client/custom/src/views/lead/detail.js'); s = rd(f)
if 'HKP30' not in s:
    a = "var web = function () { return self.model.get('source') === 'Web Site' &&"
    if s.count(a) != 1: print('ANCHOR-MISSING lead'); sys.exit(1)
    s = s.replace(a, "var web = function () { return String(self.model.get('description') || '').indexOf('AGENT REGISTRATION') === 0 /* HKP30: only real agent sign-ups can be approved */ && self.model.get('source') === 'Web Site' &&")
    wr(f, s); print('OK lead')
else: print('SKIP lead')

# 4 badges, list tags, filters, seen
f = P('client/custom/src/hk-badge.js'); s = rd(f)
if 'HKB30' not in s:
    a = "where: [{type: 'equals', attribute: 'status', value: 'New'}]"
    if s.count(a) != 1: print('ANCHOR-MISSING badge'); sys.exit(1)
    s = s.replace(a, "where: [{type: 'equals', attribute: 'status', value: 'New'}, {type: 'startsWith', attribute: 'description', value: 'AGENT REGISTRATION'}]")
    s += open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'hkb30.js'), encoding='utf-8').read()
    wr(f, s); print('OK badge')
else: print('SKIP badge')
