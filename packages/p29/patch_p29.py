import sys, os
f = sys.argv[1] if len(sys.argv) > 1 else os.environ['APP'] + '/client/custom/src/views/my-team/index3.js'
s = open(f, encoding='utf-8').read()
if 'HKP29' in s:
    print('SKIP'); sys.exit(0)
pairs = [
 ("Espo.Ajax.getRequest('User/' + uid, {select: 'accountId'}).then(function (u) {\n                if (!u || !u.accountId) { return; }",
  "Espo.Ajax.getRequest('User/' + uid).then(function (u) { /* HKP29: portal users hold their company in accountsIds */\n                var acc = (u && (u.accountId || (u.accountsIds || [])[0])) || '';\n                if (!acc) { return; }"),
 ("value: u.accountId}]}", "value: acc}]}"),
]
for a, b in pairs:
    if s.count(a) != 1:
        print('ANCHOR-MISSING', a[:60]); sys.exit(1)
    s = s.replace(a, b)
open(f, 'w', encoding='utf-8').write(s); print('OK')
