import sys
p=sys.argv[1]; s=open(p).read()
if 'HKPHONE223' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',a[:70],s.count(a)); sys.exit(1)
    s=s.replace(a,b)
# the phone list loads only the booking ID, so stage and status are not known there: ask the track page's own data instead
rep("""(m.get('stage') === 'UB' || m.get('stage') === 'TV') && m.get('flowStatus') !== 'Cancelled' && m.get('flowStatus') !== 'Expired') { self.hkPhone(tr, id, m); }""","""true) { self.hkPhone(tr, id, m); } /* HKPHONE223 */""")
rep("""var key = (m.get('stage') || '') + '|' + (m.get('flowStatus') || ''), t = self.hkTrk[id];""","""var t = self.hkTrk[id], key = 'x';
            if (t && Date.now() - t.at > 30000) { t = null; }""")
rep("""            var box = c.querySelector('.hk-ph');
            if (!box) {""","""            var box = c.querySelector('.hk-ph');
            if (t && t.none) { if (box) { box.remove(); } return; }
            if (!box) {""")
rep("""            if (t && t.key === key) {""","""            if (t && !t.none) {""")
rep("""if ((!t || t.key !== key) && !self.hkTrkBusy[id]) {""","""if (!t && !self.hkTrkBusy[id]) {""")
rep("""self.hkTrk[id] = {key: key, done: r.done, total: r.total, action: r.action}; }).catch(function (x) { if (x) { x.errorIsHandled = true; } self.hkTrk[id] = {key: key, done: 0, total: 7, action: false}; })""","""self.hkTrk[id] = {at: Date.now(), done: r.done, total: r.total, action: r.action, none: !!r.cancelled}; }).catch(function (x) { if (x) { x.errorIsHandled = true; } self.hkTrk[id] = {at: Date.now(), none: true}; })""")
open(p,'w').write(s); print('patched')
