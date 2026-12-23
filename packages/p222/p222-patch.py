import sys
p=sys.argv[1]; s=open(p).read()
if 'HKPHONE222' in s: print('already'); sys.exit(0)
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',a[:70],s.count(a)); sys.exit(1)
    s=s.replace(a,b)
rep("        hkStyle: function () {","""        /* HKPHONE222: on a phone the list shows only the booking ID, so the agent gets the status and a Track button under it */
        hkPhone: function (tr, id, m) {
            var self = this, c = tr.querySelector('td[data-name="name"]');
            if (!c) { return; }
            self.hkTrk = self.hkTrk || {}; self.hkTrkBusy = self.hkTrkBusy || {};
            var key = (m.get('stage') || '') + '|' + (m.get('flowStatus') || ''), t = self.hkTrk[id];
            var box = c.querySelector('.hk-ph');
            if (!box) { box = document.createElement('div'); box.className = 'hk-ph'; box.style.cssText = 'margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;align-items:center'; c.appendChild(box); }
            var chip = function (txt, bg, fg) { return '<span style="display:inline-block;border-radius:12px;padding:3px 12px;font-size:12px;font-weight:700;background:' + bg + ';color:' + fg + '">' + txt + '</span>'; };
            var h = '';
            if (t && t.key === key) {
                h = t.action ? chip('ACTION NEEDED', '#fef3c7', '#b45309') : (t.done >= t.total ? chip('READY TO TRAVEL', '#dcfce7', '#166534') : chip('IN PROGRESS &middot; ' + t.done + ' OF ' + t.total, '#e0e7ff', '#1e3a8a'));
            }
            h += '<a href="#CPackageBooking/track/id=' + id + '" style="display:inline-block;border-radius:12px;padding:3px 14px;font-size:12px;font-weight:700;background:#0b2a5b;color:#f3d98b;text-decoration:none">Track</a>';
            if (box.getAttribute('data-h') !== h) { box.innerHTML = h; box.setAttribute('data-h', h); }
            $(box).find('a').off('click.hkph').on('click.hkph', function (ev) { ev.stopPropagation(); });
            if ((!t || t.key !== key) && !self.hkTrkBusy[id]) {
                self.hkTrkBusy[id] = true;
                Espo.Ajax.getRequest('CPackageBooking/action/track', {id: id}).then(function (r) { self.hkTrk[id] = {key: key, done: r.done, total: r.total, action: r.action}; }).catch(function (x) { if (x) { x.errorIsHandled = true; } self.hkTrk[id] = {key: key, done: 0, total: 7, action: false}; }).then(function () { self.hkTrkBusy[id] = false; self.hkRun(); });
            }
        },

        hkStyle: function () {""")
rep("                if (!tr.querySelector('td.hk-act')) {","""                if (portal && !root.querySelector('thead th[data-name="totalAmount"]') && (m.get('stage') === 'UB' || m.get('stage') === 'TV') && m.get('flowStatus') !== 'Cancelled' && m.get('flowStatus') !== 'Expired') { self.hkPhone(tr, id, m); }
                if (!tr.querySelector('td.hk-act')) {""")
open(p,'w').write(s); print('patched')
