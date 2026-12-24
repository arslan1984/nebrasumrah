define('custom:views/dashlets/sub-admin-dashboard', ['views/dashlets/abstract/base'], function (BaseView) {

    /* Sub Admin home: team numbers, own pending approvals, own recent changes, quick links. */
    return class extends BaseView {

        templateContent = '<div class="sad"><div class="sad-load">Loading...</div></div>';

        esc(s) {
            return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; });
        }

        afterRender() {
            this.paint(null);
            Promise.all([
                Espo.Ajax.getRequest('MyTeam/Data').catch(function (x) { if (x) { x.errorIsHandled = true; } return null; }),
                Espo.Ajax.getRequest('CChangeRequest', {maxSize: 6, orderBy: 'createdAt', order: 'desc', select: 'name,status,action,targetLabel,targetName,createdAt'}).catch(function (x) { if (x) { x.errorIsHandled = true; } return null; }),
                Espo.Ajax.getRequest('CChangeLog', {maxSize: 6, orderBy: 'createdAt', order: 'desc', select: 'name,action,targetType,targetName,createdAt'}).catch(function (x) { if (x) { x.errorIsHandled = true; } return null; }),
                Espo.Ajax.getRequest('CPackageBooking', {maxSize: 1, select: 'id', where: [{type: 'isNull', attribute: 'seenAt'}]}).catch(function (x) { if (x) { x.errorIsHandled = true; } return null; }), /* HKSAD257 */
                Espo.Ajax.getRequest('CPackageBooking', {maxSize: 1, select: 'id', where: [{type: 'equals', attribute: 'status', value: 'On Hold'}]}).catch(function (x) { if (x) { x.errorIsHandled = true; } return null; })
            ]).then(function (r) { this.paint({team: r[0], req: r[1], log: r[2], nb: r[3], hold: r[4]}); }.bind(this));
        }

        fmtDate(s) {
            var m = String(s || '').match(/^(\d{4})-(\d\d)-(\d\d)/);
            var n = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];

            return m ? parseInt(m[3], 10) + ' ' + n[parseInt(m[2], 10) - 1] + ' ' + m[1] : '';
        }

        paint(d) {
            var self = this, e = this.esc.bind(this), user = this.getUser(), el = this.$el.find('.sad');
            var name = user.get('name') || user.get('userName');
            var today = this.fmtDate(new Date().toISOString().slice(0, 10));
            var team = d && d.team ? d.team.team || [] : [];
            var count = function (f) { return team.filter(f).length; };
            var agents = count(function (u) { return u.level === 'Agent'; });
            var subs = count(function (u) { return u.level === 'Sub Agent'; });
            var on = count(function (u) { return u.active; });
            var off = team.length - on;
            var reqs = d && d.req ? d.req.list || [] : [];
            var pend = reqs.filter(function (x) { return x.status === 'Pending'; }).length;
            var logs = d && d.log ? d.log.list || [] : [];
            var tile = function (icon, label, val, hint, cls) {
                return '<div class="sad-tile ' + cls + '"><i class="fas ' + icon + '"></i><div><small>' + label + '</small><b>' + (d ? val : '-') + '</b><em>' + hint + '</em></div></div>';
            };
            var acl = this.getAcl();
            /* a button is shown only when the person's rights (and menu) give the screen */
            var go = function (icon, label, hash) {
                var ep = /^\?/.test(hash);
                var scope = hash === 'MyTeam' ? null : (ep ? (/bookingReport/.test(hash) ? 'CBooking' : 'CHotelVoucher') : hash.split('/')[0]);

                if (scope && !acl.check(scope, 'read')) { return ''; }

                return '<a class="sad-go" href="' + (ep ? hash : '#' + hash) + '"' + (ep ? ' target="_blank"' : '') + '><i class="fas ' + icon + '"></i>' + label + '</a>';
            };
            var rows = team.slice(0, 7).map(function (u) {
                return '<a class="sad-row" href="#MyTeam"><span class="sad-av">' + e((u.name || '?').charAt(0).toUpperCase()) + '</span><span class="sad-nm"><b>' + e(u.name) + '</b><small>' + e(u.level) + (u.agent ? ' &middot; ' + e(u.agent) : '') + '</small></span><span class="sad-st ' + (u.active ? 'on' : 'off') + '">' + (u.active ? 'ACTIVE' : 'STOPPED') + '</span></a>';
            }).join('') || '<div class="sad-empty">No agents added yet. Use <b>My Team</b> to add your first agent.</div>';
            var reqRows = reqs.slice(0, 5).map(function (x) {
                return '<div class="sad-line"><span class="sad-pill ' + String(x.status).toLowerCase() + '">' + e(String(x.status).toUpperCase()) + '</span><span class="sad-tx"><b>' + e(x.action) + ' ' + e(x.targetLabel || '') + '</b><small>' + e(x.targetName || '') + ' &middot; ' + e(self.fmtDate(x.createdAt)) + '</small></span></div>';
            }).join('') || '<div class="sad-empty">Nothing waiting for the Admin.</div>';
            var logRows = logs.slice(0, 5).map(function (x) {
                return '<div class="sad-line"><span class="sad-pill log">' + e(String(x.action).toUpperCase()) + '</span><span class="sad-tx"><b>' + e(x.targetType || '') + '</b><small>' + e(x.targetName || '') + ' &middot; ' + e(self.fmtDate(x.createdAt)) + '</small></span></div>';
            }).join('') || '<div class="sad-empty">No recent changes.</div>';

            var css = '<style>' +
                '.sad{font-family:"Inter","Segoe UI",Arial,sans-serif;color:#10243f;padding:2px}.sad *{box-sizing:border-box}.sad a{text-decoration:none}' +
                '.sad-load{padding:30px;text-align:center;color:#6b7f9b}' +
                '.sad-ban{display:flex;align-items:center;justify-content:space-between;gap:14px;flex-wrap:wrap;padding:20px 24px;border-radius:18px;margin-bottom:14px;background:linear-gradient(120deg,#041528,#0e3d73);border:1px solid rgba(217,178,95,.55);box-shadow:0 8px 24px rgba(4,21,40,.22)}' +
                '.sad-ban small{display:block;color:rgba(255,255,255,.8);font-size:14px}.sad-ban b{display:block;color:#f3d98b;font-size:28px;font-weight:800;line-height:1.15}.sad-ban em{display:block;margin-top:4px;color:rgba(255,255,255,.7);font-style:normal;font-size:12px}' +
                '.sad-gos{display:flex;gap:10px;flex-wrap:wrap}.sad-go{display:inline-flex;align-items:center;gap:8px;padding:10px 16px;border-radius:12px;background:linear-gradient(135deg,#d9b25f,#f1d9a0);color:#041528;font-weight:800;font-size:12.5px;letter-spacing:.3px;text-transform:uppercase}.sad .sad-go,.sad .sad-go:link,.sad .sad-go:visited,.sad .sad-go:hover,.sad .sad-go:focus,.sad .sad-go:active,.sad .sad-go i{color:#041528 !important;text-decoration:none}.sad .sad-go:hover,.sad .sad-go:focus{background:linear-gradient(135deg,#f1d9a0,#d9b25f)}' +
                '.sad-tiles{display:grid;grid-template-columns:repeat(4,1fr);gap:12px;margin-bottom:14px}' +
                '.sad-tile{display:flex;align-items:center;gap:14px;padding:16px 18px;border-radius:16px;background:#fff;border:1px solid #e3eaf4;border-left:5px solid #0e3d73;box-shadow:0 2px 10px rgba(16,36,63,.06)}.sad-tile i{font-size:22px;color:#0e3d73;width:30px;text-align:center}' +
                '.sad-tile small{display:block;font-size:11px;font-weight:800;letter-spacing:.7px;color:#6b7f9b;text-transform:uppercase}.sad-tile b{display:block;font-size:26px;line-height:1.1;color:#0b2a5b}.sad-tile em{display:block;font-size:11.5px;font-style:normal;color:#8a99b2}' +
                '.sad-tile.gold{border-left-color:#d9b25f}.sad-tile.gold i{color:#b8902f}.sad-tile.red{border-left-color:#c0504d}.sad-tile.red i{color:#c0504d}.sad-tile.green{border-left-color:#2e8b57}.sad-tile.green i{color:#2e8b57}' +
                '.sad-cols{display:grid;grid-template-columns:1.25fr 1fr;gap:12px}.sad-card{background:#fff;border:1px solid #e3eaf4;border-radius:16px;box-shadow:0 2px 10px rgba(16,36,63,.06);overflow:hidden;margin-bottom:12px}' +
                '.sad-hd{display:flex;align-items:center;justify-content:space-between;padding:13px 18px;background:#0b2a5b;color:#f3d98b;font-size:12px;font-weight:800;letter-spacing:.8px;text-transform:uppercase}.sad-hd a{color:#f3d98b;font-size:11px}' +
                '.sad-row{display:flex;align-items:center;gap:12px;padding:10px 18px;border-top:1px solid #edf1f8;color:inherit}.sad-row:first-of-type{border-top:0}.sad-row:hover{background:#f5f8fd}' +
                '.sad-av{width:34px;height:34px;border-radius:50%;background:#e8eefb;color:#0b2a5b;font-weight:800;display:flex;align-items:center;justify-content:center;flex:none}' +
                '.sad-nm{flex:1;min-width:0}.sad-nm b,.sad-tx b{display:block;font-size:13px;color:#10243f;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.sad-nm small,.sad-tx small{display:block;font-size:11.5px;color:#6b7f9b;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
                '.sad-st{font-size:10.5px;font-weight:800;letter-spacing:.5px}.sad-st.on{color:#1e7a46}.sad-st.off{color:#c0504d}' +
                '.sad-line{display:flex;align-items:center;gap:12px;padding:10px 18px;border-top:1px solid #edf1f8}.sad-line:first-of-type{border-top:0}.sad-tx{flex:1;min-width:0}' +
                '.sad-pill{flex:none;min-width:78px;text-align:center;padding:3px 9px;border-radius:20px;font-size:10px;font-weight:800;letter-spacing:.5px;background:#e8eefb;color:#0b2a5b}.sad-pill.pending{background:#fff3d6;color:#8a6a10}.sad-pill.approved{background:#dcf3e5;color:#1e7a46}.sad-pill.rejected{background:#fbe1e0;color:#a33a37}' +
                '.sad-empty{padding:22px 18px;color:#6b7f9b;font-size:12.5px}' +
                '@media(max-width:900px){.sad-tiles{grid-template-columns:repeat(2,1fr)}.sad-cols{grid-template-columns:1fr}}' +
                '.dashlet-body .sad a.sad-go,.dashlet-body .sad a.sad-go:hover,.dashlet-body .sad a.sad-go:focus,.dashlet-body .sad a.sad-go i{color:#041528 !important;font-weight:800 !important}.dashlet-body .sad .sad-hd a{color:#f3d98b !important}' +
                '</style>';

            el.html(css +
                '<div class="sad-ban"><div><small>Welcome back</small><b>' + e(name) + '</b><em>' + e(d && d.team && d.team.level || 'Sub Admin') + ' &middot; ' + e(today) + '</em></div><div class="sad-gos">' +
                go('fa-users-cog', 'My Team', 'MyTeam') + go('fa-receipt', 'Travel Vouchers', 'CHotelVoucher') + go('fa-calendar-check', 'Bookings', 'CBooking') + go('fa-passport', 'MOFA Groups', 'CMofaEntry/groups') + go('fa-chart-bar', 'Voucher Report', '?entryPoint=hotelVoucherReport') + go('fa-chart-line', 'Booking Report', '?entryPoint=bookingReport') + '</div></div>' +
                ((d && ((d.nb && +d.nb.total) || (d.hold && +d.hold.total))) ? '<a href="#CPackageBooking" style="display:flex;align-items:center;gap:10px;margin:0 0 10px;padding:9px 14px;border-radius:10px;background:#fde8e8;border:1px solid #e11d2e;color:#b42323;font-weight:800;text-decoration:none"><span style="background:#e11d2e;color:#fff;border-radius:99px;min-width:22px;height:22px;line-height:22px;text-align:center;padding:0 6px">' + ((d.nb && +d.nb.total) || 0) + '</span> NEW PACKAGE BOOKING(S) FROM YOUR AGENTS' + ((d.hold && +d.hold.total) ? ' &middot; ' + (+d.hold.total) + ' ON HOLD' : '') + '<span style="margin-left:auto">OPEN &rsaquo;</span></a>' : '') +
                '<div class="sad-tiles">' + tile('fa-user-tie', 'Agents', agents, 'travel agent logins', '') + tile('fa-user', 'Sub Agents', subs, 'under your agents', 'gold') +
                tile('fa-check-circle', 'Active logins', on, 'can sign in now', 'green') + tile('fa-hourglass-half', 'Waiting for Admin', pend, off ? off + ' login(s) stopped' : 'approvals pending', off || pend ? 'red' : 'green') + '</div>' +
                '<div class="sad-cols"><div><div class="sad-card"><div class="sad-hd">My team<a href="#MyTeam">View all &rsaquo;</a></div>' + rows + '</div></div>' +
                '<div><div class="sad-card"><div class="sad-hd">My requests to Admin<a href="#CChangeRequest">Open &rsaquo;</a></div>' + reqRows + '</div>' +
                '<div class="sad-card"><div class="sad-hd">Recent changes<a href="#CChangeLog">Open &rsaquo;</a></div>' + logRows + '</div></div></div>');
        }
    };
});
