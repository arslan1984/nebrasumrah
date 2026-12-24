define('custom:views/c-package-booking/review1', ['view'], function (Dep) {

    var MON = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    var LBL = ['Pending', 'In progress', 'Done'];
    var NOTE = {pending: 'WRITE WHAT WE ARE WAITING FOR', correction: 'WRITE WHAT THE AGENT MUST CORRECT'};

    return Dep.extend({

        templateContent: '<div class="hk-rvw"></div>',

        setup: function () {
            this.bid = this.options.id;
            this.mode = '';
            this.busy = false;
        },

        esc: function (s) { return $('<div>').text(s == null ? '' : s).html(); },
        day: function (d) { var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(d || ''); return m ? parseInt(m[3], 10) + ' ' + MON[parseInt(m[2], 10) - 1] + ' ' + m[1] : ''; },
        stamp: function (s) {
            if (!s) { return ''; }
            var d = new Date(String(s).replace(' ', 'T') + 'Z');
            if (isNaN(d.getTime())) { return ''; }
            var p = d.toLocaleDateString('en-GB', {day: '2-digit', month: 'numeric', year: 'numeric', timeZone: 'Asia/Karachi'}).split('/');
            return parseInt(p[0], 10) + ' ' + MON[parseInt(p[1], 10) - 1] + ' ' + p[2] + ', ' + d.toLocaleTimeString('en-GB', {hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Karachi'});
        },

        css: function () {
            if ($('#hk-rv-css').length) { return; }
            $('head').append('<style id="hk-rv-css">' +
                '.hk-rvw{max-width:1100px;margin:0 auto;padding:6px 0 30px;font-size:13px;color:#0b2a5b}' +
                '.hk-rv .bar{display:flex;justify-content:space-between;align-items:center;background:linear-gradient(135deg,#071d42,#0b2a5b 55%,#16438c);color:#f3d98b;border-radius:10px 10px 0 0;padding:12px 18px;font-weight:700;border-bottom:4px solid #d9b25f}' +
                '.hk-rv .bar b{color:#fff}.hk-rv .bd{background:#fff;border:1px solid #e3cf9a;border-top:0;border-radius:0 0 10px 10px;padding:16px 18px;margin-bottom:16px}' +
                '.hk-rv .ck{display:flex;gap:10px;align-items:flex-start;padding:7px 0;border-bottom:1px solid #f1ead6}.hk-rv .ck:last-child{border:0}' +
                '.hk-rv .mk{width:20px;height:20px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;color:#fff;font-size:12px;font-weight:700;flex:none;margin-top:1px}' +
                '.hk-rv .mk.y{background:#1b7a3a}.hk-rv .mk.w{background:#c2410c}.hk-rv .mk.n{background:#b91c1c}' +
                '.hk-rv .ck small{display:block;color:#64748b;font-size:12px}' +
                '.hk-rv .btns{display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}' +
                '.hk-rv button.bt{border:1.5px solid #0b2a5b;background:#fff;color:#0b2a5b;border-radius:8px;padding:8px 14px;font-weight:700;cursor:pointer;font-size:12.5px}' +
                '.hk-rv button.bt.on{background:#0b2a5b;color:#f3d98b}.hk-rv button.bt.d{border-color:#b91c1c;color:#b91c1c}.hk-rv button.bt.gold{background:linear-gradient(135deg,#b8892e,#f0d37c 50%,#c9a646);border-color:#0b2a5b}' +
                '.hk-rv button.bt[disabled]{opacity:.45;cursor:not-allowed}' +
                '.hk-rv .nb{margin-top:10px;border:1px dashed #c9a646;border-radius:8px;padding:10px 12px;background:#fffaf0}' +
                '.hk-rv textarea{width:100%;min-height:64px;margin-top:6px;border:1.5px solid #c9a646;border-radius:8px;padding:8px;text-transform:uppercase;font-size:13px}.hk-rv textarea.err{border-color:#b91c1c}' +
                '.hk-rv .dep{display:grid;grid-template-columns:1fr 150px 200px;gap:10px;align-items:center;padding:8px 0;border-bottom:1px solid #f1ead6}.hk-rv .dep:last-of-type{border:0}' +
                '.hk-rv .chip{display:inline-block;border-radius:12px;padding:3px 12px;font-weight:700;font-size:12px;cursor:pointer;border:1px solid transparent}' +
                '.hk-rv .hold{margin:-2px 0 8px 14px;padding:6px 10px;border-left:3px solid #d9b25f;background:#fff8e8;font-size:12px;color:#0b2a5b}.hk-rv .hold .hl{padding:2px 0}.hk-rv .hold .hs{display:inline-block;border-radius:10px;padding:1px 9px;font-weight:700;font-size:11px}.hk-rv .hold .hs.y{background:#dcfce7;color:#166534}.hk-rv .hold .hs.n{background:#fdecee;color:#8a1a24}.hk-rv .hold .rechk{display:inline-block;margin-top:4px;font-weight:700;color:#16438c;cursor:pointer;text-decoration:underline}' +
                '.hk-rv .chip.off{opacity:.5;cursor:not-allowed}.hk-rv .chip.s0{background:#eef2f7;color:#475569}.hk-rv .chip.s1{background:#fff3cd;color:#8a5a00}.hk-rv .chip.s2{background:#dcfce7;color:#166534}' +
                '.hk-rv .lg{list-style:none;margin:0;padding:0}.hk-rv .lg li{padding:5px 0;border-bottom:1px solid #f1ead6;font-size:12.5px}.hk-rv .lg small{color:#64748b}' +
                '.hk-rv .st{background:#fff3cd;color:#8a5a00;border-radius:12px;padding:3px 12px;font-size:12px;font-weight:700}' +
                '.hk-rv a.back{color:#0b2a5b;font-weight:700;text-decoration:none}' +
                '</style>');
        },

        afterRender: function () {
            this.css();
            var me = this;
            if (window.__hkLive) { window.__hkLive.watch(this, ['CPackageBooking'], function () { if (me.mode || me.busy) { return; } me.afterRender(); }); }
            Espo.Ajax.getRequest('CPackageBooking/' + this.bid).then(function (b) {
                me.b = b;
                return Promise.all([
                    Espo.Ajax.getRequest('CPackage/' + b.packageId).catch(function (x) { if (x) { x.errorIsHandled = true; } return {}; }),
                    Espo.Ajax.getRequest('CPackageBooking/action/reviewState', {id: me.bid})
                ]);
            }).then(function (r) {
                me.g = r[0] || {}; me.rs = r[1] || {};
                me.draw();
            }).catch(function (x) {
                if (x) { x.errorIsHandled = true; }
                me.$el.find('.hk-rvw').html('<div class="hk-rv"><div class="bd">This booking is not waiting for review. <a class="back" href="#CPackageBooking">Back to Package Bookings</a></div></div>');
            });
        },

        checks: function () {
            var b = this.b, g = this.g, e = this.esc.bind(this), me = this, out = [];
            var pax = []; try { pax = JSON.parse(b.passengers || '[]') || []; } catch (x) {}
            var legs = []; ['outbound', 'inbound'].forEach(function (k) { if (k === 'inbound' && g.groupType !== 'Return/Two way') { return; } try { legs = legs.concat(JSON.parse(g[k] || '[]') || []); } catch (x) {} });
            var missing = pax.filter(function (p) { return !p.passport || !p.passportExpiry || !(p.givenName || p.name); });
            out.push([missing.length ? 'n' : 'y', 'Agent and passengers', e(b.agentName || '') + ' · ' + pax.length + ' pax' + (missing.length ? ' · ' + missing.length + ' with missing details' : '')]);
            var dep = g.departureDate || (legs[0] && legs[0].depDate) || '', lim = '';
            if (dep) { var d = new Date(dep + 'T00:00:00'); d.setMonth(d.getMonth() + 6); lim = d.toISOString().slice(0, 10); }
            var shortP = pax.map(function (p, i) { return {p: p, i: i}; }).filter(function (o) { return lim && o.p.passportExpiry && o.p.passportExpiry < lim; });
            out.push([shortP.length ? 'w' : 'y', 'Passport information', shortP.length ? shortP.map(function (o) { return 'Passenger ' + (o.i + 1) + ': passport expires ' + me.day(o.p.passportExpiry) + ', under 6 months at departure'; }).join('<br>') : 'All passports valid for 6 months or more at departure']);
            var last = legs.length ? legs[legs.length - 1] : {};
            out.push(['y', 'Package and travel dates', e((g.route || '') + ' · ' + me.day(dep) + (last.arrDate || last.depDate ? ' to ' + me.day(last.arrDate || last.depDate) : ''))]);
            out.push([g.makkahHotel || g.madinahHotel ? 'y' : 'w', 'Hotels', e('Makkah ' + (g.makkahHotel || '').trim() + ' ' + (g.makkahNights || 0) + ' nights · Madinah ' + (g.madinahHotel || '').trim() + ' ' + (g.madinahNights || 0) + ' nights')]);
            out.push([legs.length ? 'y' : 'w', 'Flight and transport', e((g.airlineName || '') + ' · ' + legs.map(function (l) { return (l.flightCode || '') + ' ' + (l.flightNo || '') + ' ' + (l.depCode || '') + '-' + (l.destCode || ''); }).join(' / '))]);
            var paid = Number(b.paidAmount || 0), tot = Number(b.totalAmount || 0);
            out.push([paid >= tot && tot > 0 ? 'y' : 'w', 'Financial and payment', 'PKR ' + tot.toLocaleString('en-US') + (paid >= tot && tot > 0 ? ' · payment received' : ' · ' + (b.paymentMethod === 'On Account' ? 'on agent account' : 'payment not received yet'))]);
            /* HKDEP187: a check turns green once the department that owns it has marked its line Done */
            var L = {1: 2, 3: 3, 4: 4, 5: 0};
            Object.keys(L).forEach(function (i) {
                var x = me.rs && me.rs.depts && me.rs.depts[L[i]];

                if (x && x.s === 2) {
                    out[i][0] = 'y';
                    out[i][2] = (+i === 5 ? 'PKR ' + tot.toLocaleString('en-US') + ' · cleared by Finance' : out[i][2]) + '<br><b>Done by ' + e(x.by) + ' · ' + me.stamp(x.at) + '</b>';
                }
            });
            return out;
        },

        /* HKHOLD190: the space held in the Kurki for each hotel of the booking (no confirmation number before the UV) */
        holdHtml: function (rs) {
            var e = this.esc.bind(this), me = this, L = rs.hold || [], h = '<div class="hold">';
            if (!L.length) { return h + '<small>Space in the Kurki is held when the booking becomes UB.</small></div>'; }
            var man = rs.manual || {}; /* HKMAN263 */
            L.forEach(function (l, k) {
                var by = l.state === 'Book by hand', okm = by && man[k], ok = l.state === 'Held' || okm;
                h += '<div class="hl"><span class="hs ' + (ok ? 'y' : 'n') + '">' + (l.state === 'Held' ? 'Held' : okm ? 'Booked by hand' : e(l.state)) + '</span> <b>' + e(l.hotel) + '</b> · ' + me.day(l.in) + ' to ' + me.day(l.out) + (l.state === 'Held' ? ' · rooms ' + e(l.roomNos) + ' · confirmation after UV' : (l.state === 'No space' ? ' · the hotel has no free rooms for these dates' : '')) + (by && rs.mine.indexOf(3) >= 0 ? ' <a class="rechk" data-mh="' + k + '" data-on="' + (okm ? 0 : 1) + '" style="margin-left:8px;cursor:pointer;font-weight:700;text-decoration:underline">' + (okm ? 'Undo' : 'Mark booked by hand') + '</a>' : '') + '</div>';
            });
            if (rs.mine.indexOf(3) >= 0) { h += '<a class="rechk" data-hold="1">Check space again</a>'; }
            return h + '</div>';
        },

        draw: function () {
            var me = this, b = this.b, rs = this.rs, e = this.esc.bind(this), all = rs.depts.every(function (x) { return x.s === 2; });
            var h = '<div class="hk-rv"><div style="margin-bottom:8px;display:flex;justify-content:space-between"><a class="back" href="#CPackageBooking"><i class="fas fa-arrow-left"></i> Package Bookings</a>' + (rs.isAdmin ? '<a class="back" href="#CPackageBooking/rights"><i class="fas fa-user-shield"></i> Staff rights</a>' : '') + '</div>';
            h += '<div class="bar"><span><b>UB# ' + e(b.name) + '</b> · review</span><span class="st">' + e(rs.flowStatus) + '</span></div><div class="bd">';
            this.checks().forEach(function (c) { h += '<div class="ck"><span class="mk ' + c[0] + '">' + (c[0] === 'y' ? '✓' : c[0] === 'n' ? '✕' : '!') + '</span><div><b>' + c[1] + '</b><small>' + c[2] + '</small></div></div>'; });
            h += '<div class="btns"><button class="bt' + (this.mode === 'pending' ? ' on' : '') + '" data-m="pending">Pending</button><button class="bt" data-act="draft">Save Final Draft</button><button class="bt d' + (this.mode === 'correction' ? ' on' : '') + '" data-m="correction">Request Correction</button></div>';
            if (this.mode) {
                h += '<div class="nb"><b>' + (this.mode === 'pending' ? 'Pending' : 'Request Correction') + '</b>' + (this.mode === 'correction' ? ' · the agent gets it as Awaiting Corrections' : ' · the status stays as it is and the reason is recorded') + '<textarea id="hk-rv-note" placeholder="' + NOTE[this.mode] + '"></textarea><div class="btns"><button class="bt on" data-act="send">' + (this.mode === 'pending' ? 'Save reason' : 'Send to agent') + '</button><button class="bt" data-m="">Cancel</button></div></div>';
            }
            if (rs.note && rs.flowStatus === 'Awaiting Corrections') { h += '<div class="nb"><b>Sent to agent:</b> ' + e(rs.note) + '</div>'; }
            h += '</div>';
            h += '<div class="bar"><span>Departments</span><span>' + (all ? 'All 7 done' : rs.depts.filter(function (x) { return x.s !== 2; }).length + ' of 7 still open') + '</span></div><div class="bd">';
            rs.names.forEach(function (n, i) {
                var x = rs.depts[i];
                h += '<div class="dep"><div><b>' + e(n) + '</b></div><div><span class="chip s' + x.s + (rs.mine.indexOf(i) < 0 ? ' off' : '') + '" data-line="' + i + '"' + (rs.mine.indexOf(i) < 0 ? ' title="This line belongs to another department"' : '') + '>' + LBL[x.s] + '</span></div><div>' + (rs.mine.indexOf(i) < 0 ? '' : '<small style="color:#64748b">' + (x.s === 2 ? 'by ' + e(x.by) + ' · ' + me.stamp(x.at) : (x.s === 1 ? 'in progress · ' + e(x.by) : 'still pending')) + '</small>') + (i !== 6 && rs.mine.indexOf(i) >= 0 ? /* HKHOT262: the Hotel line gets its workspace too (Mark booked by hand) */ /* HKASG261: only the person the line is assigned to sees its status text and Open workspace */ ' <a href="#CPackageBooking/dept/id=' + me.bid + '&line=' + i + '" style="font-weight:700;color:#0b2a5b">Open workspace</a>' : '') + '</div></div>'; /* HKDEPT213 */
                if (i === 3) { h += me.holdHtml(rs); }
            });
            h += '<div class="btns"><button class="bt gold" data-act="cft"' + (all && rs.canConfirm ? '' : ' disabled') + '>Confirm for Travelling</button></div>';
            h += '<small style="color:#64748b;display:block;margin-top:6px">' + (!all ? 'Available only when all seven lines are Done.' : (rs.canConfirm ? 'This issues the UV# and charges the agent. The travel voucher (TV) is then made automatically.' : 'You do not have the right to Confirm for Travelling. Ask the admin.')) + '</small></div>';
            if (rs.log.length) {
                h += '<div class="bar"><span>History</span><span></span></div><div class="bd"><ul class="lg">';
                rs.log.slice().reverse().forEach(function (l) { h += '<li><b>' + e(l.act === 'line' ? 'Department' : l.act === 'pending' ? 'Pending' : l.act === 'draft' ? 'Final Draft' : l.act === 'correction' ? 'Correction requested' : l.act === 'resubmit' ? 'Resubmitted' : l.act === 'hold' ? 'Kurki space' : 'Confirmed') + '</b> · ' + e(l.note) + '<br><small>' + e(l.by) + ' · ' + me.stamp(l.at) + '</small></li>'; });
                h += '</ul></div>';
            }
            this.$el.find('.hk-rvw').html(h + '</div>');
            var $r = this.$el.find('.hk-rvw');
            $r.find('[data-m]').on('click', function () { me.mode = $(this).attr('data-m'); me.draw(); });
            $r.find('[data-act="draft"]').on('click', function () { me.post('review', {id: me.bid, act: 'draft'}, 'Final Draft saved.'); });
            $r.find('[data-act="send"]').on('click', function () {
                var v = String($r.find('#hk-rv-note').val() || '').trim();
                if (!v) { $r.find('#hk-rv-note').addClass('err').focus(); Espo.Ui.warning('Write the reason first.'); return; }
                me.post('review', {id: me.bid, act: me.mode, note: v}, me.mode === 'pending' ? 'Reason saved.' : 'Sent to the agent.', function () { me.mode = ''; });
            });
            $r.find('[data-hold]').on('click', function () { me.post('hold', {id: me.bid}, 'Space checked again.'); });
            $r.find('[data-mh]').on('click', function () { var on = +$(this).attr('data-on') === 1; me.post('deptSave', {id: me.bid, line: 3, act: 'manual', i: +$(this).attr('data-mh'), on: on}, on ? 'Marked as booked by hand.' : 'Mark removed.'); });
            $r.find('[data-line]').on('click', function () {
                var i = +$(this).attr('data-line');
                if (rs.mine.indexOf(i) < 0) { Espo.Ui.warning('This line belongs to another department.'); return; }
                me.post('department', {id: me.bid, line: i, state: (rs.depts[i].s + 1) % 3}, '');
            });
            $r.find('[data-act="cft"]').on('click', function () {
                if (!all || !rs.canConfirm) { return; }
                me.confirm('Confirm UB# ' + b.name + ' for travelling? The UV# is issued, the agent is charged and the travel voucher (TV) is made automatically.', function () {
                    me.post('confirmTravel', {id: me.bid}, 'Confirmed for travelling. UV# issued.', function () { window.location.hash = '#CPackageBooking/receipt/id=' + me.bid; });
                });
            });
        },

        post: function (a, data, ok, after) {
            var me = this;
            if (this.busy) { return; }
            this.busy = true;
            Espo.Ajax.postRequest('CPackageBooking/action/' + a, data).then(function () {
                if (ok) { Espo.Ui.success(ok); }
                if (after) { after(); }
                if (a === 'confirmTravel') { return; }
                return Espo.Ajax.getRequest('CPackageBooking/action/reviewState', {id: me.bid}).then(function (r) { me.rs = r; me.busy = false; me.draw(); });
            }).catch(function (x) { if (x && x.errorIsHandled === undefined) { x.errorIsHandled = false; } }).then(function () { me.busy = false; });
        }
    });
});
