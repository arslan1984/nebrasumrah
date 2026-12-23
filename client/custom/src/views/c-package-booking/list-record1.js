define('custom:views/c-package-booking/list-record1', ['views/record/list'], function (Dep) {

    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

    function pkt(s) {
        if (!s) { return ''; }
        var d = new Date(String(s).replace(' ', 'T') + 'Z');
        if (isNaN(d.getTime())) { return ''; }
        var t = d.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi'});
        var p = d.toLocaleDateString('en-GB', {day: '2-digit', month: 'numeric', year: 'numeric', timeZone: 'Asia/Karachi'}).split('/');
        return parseInt(p[0], 10) + ' ' + MON[parseInt(p[1], 10) - 1] + ' ' + p[2] + ', ' + t;
    }

    function dmy(s) {
        var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(s || '');
        return m ? parseInt(m[3], 10) + ' ' + MON[parseInt(m[2], 10) - 1] + ' ' + m[1] : '';
    }

    function sector(p) {
        var legs = [];
        ['outbound', 'inbound'].forEach(function (k) {
            if (k === 'inbound' && p.groupType !== 'Return/Two way') { return; }
            try { legs = legs.concat(JSON.parse(p[k] || '[]') || []); } catch (x) {}
        });
        var codes = [];
        legs.forEach(function (l, i) {
            if (i === 0 && l.depCode) { codes.push(l.depCode); }
            if (l.destCode && codes[codes.length - 1] !== l.destCode) { codes.push(l.destCode); }
        });
        return codes.length > 1 ? codes.join('-') : (p.route || '');
    }

    return Dep.extend({

        afterRender: function () {
            Dep.prototype.afterRender.call(this);
            var self = this;
            var hkRj = function (done) { var t = window.__hkRjAt || 0; if (Date.now() - t < 60000) { return; } window.__hkRjAt = Date.now(); try { fetch('?entryPoint=RunJobs', {credentials: 'same-origin', headers: {'X-Requested-With': 'XMLHttpRequest'}}).then(function (r) { return r.json(); }).then(function (j) { if (j && j.released > 0) { window.HKPK = null; if (done) { done(); } } }).catch(function () {}); } catch (e) {} };
            hkRj(function () { if (self.collection && self.collection.fetch) { self.collection.fetch(); } });
            this.hkRun();
            if (this.hkObs) { this.hkObs.disconnect(); }
            if (window.MutationObserver && this.el) {
                this.hkObs = new MutationObserver(function () { self.hkRun(); });
                this.hkObs.observe(this.el, {childList: true, subtree: true});
            }
        },

        onRemove: function () {
            if (this.hkObs) { this.hkObs.disconnect(); }
            if (Dep.prototype.onRemove) { Dep.prototype.onRemove.call(this); }
        },

        /* HKPHONE222: on a phone the list shows only the booking ID, so the agent gets the status and a Track button under it */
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

        hkStyle: function () {
            if (document.getElementById('hk-pbl')) { return; }
            var s = document.createElement('style');
            s.id = 'hk-pbl';
            s.textContent = '.hk-cf{display:inline-block;background:linear-gradient(135deg,#b8892e,#f0d37c 50%,#c9a646);color:#0b2a5b!important;font-weight:700;font-size:12px;border-radius:8px;padding:7px 12px;border:1px solid #0b2a5b;cursor:pointer;white-space:nowrap;text-decoration:none!important}.hk-cf:hover{filter:brightness(1.06)}.hk-cx{color:#94a3b8;font-size:11px;white-space:nowrap}td.hk-act,th.hk-act{text-align:center}';
            document.head.appendChild(s);
        },

        hkRun: function () {
            var self = this, root = this.el;
            if (!root || !this.collection) { return; }
            this.hkStyle();
            var user = this.getUser && this.getUser(), portal = !!(user && user.isPortal && user.isPortal()), canConf = !!(user && ((user.isPortal && user.isPortal()) || (user.isAdmin && user.isAdmin())));
            var th = root.querySelector('thead th[data-name="totalAmount"]');
            if (th && !root.querySelector('thead th.hk-act')) {
                var h = document.createElement('th');
                h.className = 'hk-act'; h.textContent = 'ACTION';
                th.parentNode.insertBefore(h, th.nextSibling);
            }
            var need = {};
            var rows = root.querySelectorAll('tbody tr[data-id]');
            Array.prototype.forEach.call(rows, function (tr) {
                var id = tr.getAttribute('data-id'), m = self.collection.get(id);
                if (!m) { return; }
                var pc = tr.querySelector('td[data-name="package"]');
                if (pc && pc.getAttribute('data-hk') !== '1') {
                    var pk = (self.hkPk || {})[m.get('packageId')];
                    if (pk) {
                        pc.textContent = [sector(pk), dmy(pk.departureDate), (pk.airlineName || '').toUpperCase()].filter(Boolean).join('  ·  ');
                        pc.setAttribute('data-hk', '1'); pc.style.visibility = '';
                    } else if (m.get('packageId')) {
                        if (self.hkPk && self.hkPk[m.get('packageId')] === false) { pc.style.visibility = ''; pc.setAttribute('data-hk', '1'); }
                        else { pc.style.visibility = 'hidden'; need[m.get('packageId')] = 1; }
                    }
                }
                var he = tr.querySelector('td[data-name="holdExpiry"]');
                if (he && he.getAttribute('data-hk') !== '1' && m.get('holdExpiry')) { he.textContent = pkt(m.get('holdExpiry')); he.setAttribute('data-hk', '1'); }
                if (portal) {
                    ['agent', 'package'].forEach(function (n) {
                        var c = tr.querySelector('td[data-name="' + n + '"]');
                        var a = c && c.querySelector('a');
                        if (a) { var sp = document.createElement('span'); sp.textContent = a.textContent; a.parentNode.replaceChild(sp, a); }
                    });
                    var ba = tr.querySelector('td[data-name="name"] a');
                    if (ba) { ba.setAttribute('href', '#CPackageBooking/receipt/id=' + id); }
                }
                if (portal && !root.querySelector('thead th[data-name="totalAmount"]') && (m.get('stage') === 'UB' || m.get('stage') === 'TV') && m.get('flowStatus') !== 'Cancelled' && m.get('flowStatus') !== 'Expired') { self.hkPhone(tr, id, m); }
                if (!tr.querySelector('td.hk-act')) {
                    var tt = tr.querySelector('td[data-name="totalAmount"]');
                    if (tt) {
                        var td = document.createElement('td');
                        td.className = 'hk-act cell';
                        var live = (m.get('stage') || 'UR') === 'UR' && (m.get('flowStatus') === 'Reserved' || m.get('flowStatus') === 'Awaiting Passenger Details') && m.get('holdExpiry') && new Date(String(m.get('holdExpiry')).replace(' ', 'T') + 'Z').getTime() > Date.now();
                        if (live && canConf) {
                            var b = document.createElement('a');
                            b.className = 'hk-cf'; b.href = '#CPackageBooking/confirm/id=' + id; b.textContent = m.get('flowStatus') === 'Awaiting Passenger Details' ? 'Send passport' : 'Click here to confirm';
                            td.appendChild(b);
                        } else if (portal && m.get('stage') === 'UB' && m.get('flowStatus') === 'Awaiting Corrections') {
                            var cb = document.createElement('a');
                            cb.className = 'hk-cf'; cb.href = '#CPackageBooking/confirm/id=' + id; cb.textContent = 'Correct now';
                            td.appendChild(cb);
                        } else if (!portal && m.get('stage') === 'UB' && m.get('flowStatus') !== 'Expired' && m.get('flowStatus') !== 'Cancelled' && m.get('flowStatus') !== 'Confirmed for Travel') {
                            var rb = document.createElement('a');
                            rb.className = 'hk-cf'; rb.href = '#CPackageBooking/review/id=' + id; rb.textContent = 'Review';
                            td.appendChild(rb);
                        } else if ((m.get('stage') || 'UR') === 'UR' && m.get('flowStatus') === 'Expired') {
                            td.innerHTML = '<span class="hk-cx">Hold expired</span>';
                        }
                        /* HKTRACK221: the agent can follow every booking step by step */
                        if (portal && (m.get('stage') === 'UB' || m.get('stage') === 'TV') && m.get('flowStatus') !== 'Cancelled' && m.get('flowStatus') !== 'Expired') {
                            var tk = document.createElement('a');
                            tk.className = 'hk-cf'; tk.href = '#CPackageBooking/track/id=' + id; tk.textContent = 'Track'; tk.style.marginLeft = td.firstChild ? '6px' : '0';
                            td.appendChild(tk);
                        }
                        tt.parentNode.insertBefore(td, tt.nextSibling);
                    }
                }
            });
            var ids = Object.keys(need);
            if (ids.length && !this.hkBusy) {
                this.hkBusy = true;
                this.hkPk = this.hkPk || {};
                Espo.Ajax.getRequest('CPackage', {select: 'route,departureDate,airlineName,groupType,outbound,inbound', maxSize: 200, where: [{type: 'in', attribute: 'id', value: ids}]}).then(function (r) {
                    ((r && r.list) || []).forEach(function (p) { self.hkPk[p.id] = p; });
                    ids.forEach(function (i) { if (!self.hkPk[i]) { self.hkPk[i] = false; } });
                }).catch(function (x) {
                    if (x) { x.errorIsHandled = true; }
                    ids.forEach(function (i) { self.hkPk[i] = false; });
                }).then(function () { self.hkBusy = false; self.hkRun(); });
            }
        }
    });
});
