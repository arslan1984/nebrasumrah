import sys, os
A = os.environ.get('APP'); HERE = os.path.dirname(os.path.abspath(__file__))
def P(rel): return (A + '/' if A else sys.argv[1] + '/') + rel
def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)
f = P('client/custom/src/hk-badge.js'); s = rd(f)
if 'HKB33' not in s:
    i = s.find('/* HKB32')
    if i < 0: print('ANCHOR-MISSING HKB32'); sys.exit(1)
    wr(f, s[:i] + rd(os.path.join(HERE, 'hkb33.js'))); print('OK badge')
else: print('SKIP badge')
f = P('client/custom/src/views/lead/detail.js'); s = rd(f)
a = "hidden: this.model.get('status') !== 'Converted'\n"
if 'HKP33' not in s:
    if s.count(a) != 1: print('ANCHOR-MISSING lead'); sys.exit(1)
    s = s.replace(a, "hidden: !agentLead() || this.model.get('status') !== 'Converted' /* HKP33 */\n")
    b = "            if (!this.getUser().isAdmin()) { return; }\n"
    if s.count(b) != 1: print('ANCHOR-MISSING lead2'); sys.exit(1)
    s = s.replace(b, "            var agentLead = function () { return String(self.model.get('description') || '').indexOf('AGENT REGISTRATION') === 0; };\n" + b)
    c = "if (this.model.get('status') === 'Converted') { this.showHeaderActionItem('leadLogin'); }"
    if s.count(c) != 1: print('ANCHOR-MISSING lead3'); sys.exit(1)
    s = s.replace(c, "if (agentLead() && this.model.get('status') === 'Converted') { this.showHeaderActionItem('leadLogin'); }")
    wr(f, s); print('OK lead')
else: print('SKIP lead')
