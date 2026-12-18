define('custom:views/staff-login/index6', ['view'], function (Dep) {
    return Dep.extend({
        templateContent: '<div class="hk-staff-host"></div>',
        setup: function () { this.wait(this.load()); },
        load: function () { return Espo.Ajax.getRequest('StaffLogin/Data').then(function (d) { this.data = d; }.bind(this)); },
        dt: function (v) {
            if (!v) { return '-'; }
            var d = new Date(String(v).replace(' ', 'T') + 'Z');
            return isNaN(d) ? '-' : d.getDate() + ' ' + ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'][d.getMonth()] + ' ' + d.getFullYear();
        },
        esc: function (v) { return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); },
        afterRender: function () { this.draw(); },
        opts: function (sel) {
            return this.data.departments.map(function (d) { return '<option' + (d === sel ? ' selected' : '') + '>' + d + '</option>'; }).join('');
        },
        scr: function (tabs) {
            var sc = this.data.screens || {}, all = !tabs || !tabs.length;
            return '<div class="scr" style="display:flex;gap:8px;flex-wrap:wrap;max-width:330px" title="Tick the screens this login sees in the staff app. Nothing ticked = all screens.">' + Object.keys(sc).map(function (k) {
                return '<label style="margin:0;font-weight:700;text-transform:none;font-size:12px;cursor:pointer;display:inline-flex;gap:4px;align-items:center"><input type="checkbox" data-scr="' + k + '"' + (!all && tabs.indexOf(k) > -1 ? ' checked' : '') + ' style="margin:0"> ' + sc[k] + '</label>';
            }).join('') + (all ? '<small style="color:#4a6fa5;width:100%">All screens</small>' : '') + '</div>';
        },
        draw: function () {
            var d = this.data, self = this, h = '<style>.hks{margin:0;padding:6px 4px 40px;color:#0b2a5b}' +
                '.hks .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 60%,#16438c);border-bottom:4px solid #d9b25f;border-radius:16px;padding:22px 26px;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}' +
                '.hks h2{margin:0 0 4px;color:#f3d98b;font-weight:800}.hks p{margin:0;opacity:.9}' +
                '.hks .btn1{background:#d9b25f;color:#0b2a5b;border:0;border-radius:10px;padding:10px 16px;font-weight:800;cursor:pointer}' +
                '.hks .warn{background:#fff7e0;border:1px solid #e8cf86;border-radius:12px;padding:12px 16px;margin-top:16px}' +
                '.hks .tbl{background:#fff;border:1px solid #dbe3f0;border-radius:14px;margin-top:18px;overflow:auto}.hks table{width:100%;border-collapse:collapse}' +
                '.hks th{background:#0b2a5b;color:#f3d98b;font-size:11px;text-align:left;padding:10px 8px;text-transform:uppercase;white-space:nowrap;vertical-align:middle}.hks td{padding:9px 8px;border-top:1px solid #edf1f8;font-size:12.5px;white-space:nowrap;vertical-align:middle}.hks td.wr{white-space:normal;word-break:break-all;max-width:190px;line-height:1.3}.hks td.act{white-space:nowrap}.hks .sm{padding:4px 8px;margin-left:3px}.hks select{max-width:120px}' +
                '.hks .on{color:#1a7a43;font-weight:800}.hks .off{color:#b3263a;font-weight:800}.hks select,.hks input{border:1px solid #cdd6e6;border-radius:8px;padding:6px 8px}' +
                '.hks .sm.dl{border-color:#e3a3ac;color:#b3263a}.hks .sm.dl:hover{background:#b3263a;color:#fff}.hks .sm{border:1px solid #cdd6e6;background:#fff;border-radius:8px;padding:4px 10px;margin-left:4px;cursor:pointer;color:#0b2a5b;font-weight:700}' +
                '.hks .form{background:#fff;border:1px solid #dbe3f0;border-radius:14px;padding:16px;margin-top:18px;display:none;gap:10px;flex-wrap:wrap;align-items:end}' +
                '.hks .form label{display:block;font-size:11px;font-weight:800;margin-bottom:3px;text-transform:uppercase}</style>';
            h += '<div class="hks"><div class="hero"><div><h2>Staff</h2><p>Office logins. Pick the department and the right role is applied automatically.</p></div><button class="btn1" data-a="new"><i class="fas fa-user-plus"></i> ADD STAFF</button></div>';
            if (d.missing.length) { h += '<div class="warn">These roles do not exist yet, so those departments cannot be used: <b>' + this.esc(d.missing.join(', ')) + '</b>. Create them once in Administration &rarr; Roles.</div>'; }
            h += '<div class="form" data-f="form">' + [['firstName', 'First name'], ['lastName', 'Last name'], ['userName', 'Username'], ['emailAddress', 'E-mail'], ['password', 'Password (8+)']].map(function (f) {
                return '<div><label>' + f[1] + '</label><input data-k="' + f[0] + '" type="' + (f[0] === 'password' ? 'password' : 'text') + '"></div>'; }).join('') +
                '<div><label>Department</label><select data-k="department">' + this.opts('') + '</select></div><button class="btn1" data-a="save">SAVE</button></div>';
            var shown = d.staff.filter(function (s) { return !self.dept || s.department === self.dept; });
            h += '<div class="chips" style="display:flex;gap:8px;flex-wrap:wrap;margin-top:16px">' + [''].concat(d.departments).map(function (n) {
                var c = d.staff.filter(function (s) { return !n || s.department === n; }).length;
                return '<button type="button" class="chip" data-dept="' + self.esc(n) + '" style="border:1px solid #e2c87f;border-radius:999px;padding:5px 14px;font-weight:700;font-size:12px;cursor:pointer;' + ((self.dept || '') === n ? 'background:#0b2a5b;color:#e7c873;border-color:#0b2a5b' : 'background:#fff;color:#0b2a5b') + '">' + (n || 'All') + ' (' + c + ')</button>';
            }).join('') + '</div>';
            h += '<div class="tbl"><table><thead><tr><th>Name</th><th>Username</th><th>E-mail</th><th>Login page</th><th>Department</th><th>App screens</th><th>Role</th><th>Status</th><th>Last login</th><th>Added</th><th></th></tr></thead><tbody>' + shown.map(function (s) {
                return '<tr data-id="' + s.id + '"><td>' + self.esc(s.name) + '</td><td>' + self.esc(s.userName) + '</td><td class="wr">' + self.esc(s.email || '-') + '</td><td class="wr"><b>Main CRM</b><br><small style="color:#4a6fa5">' + self.esc(location.origin + location.pathname) + '</small></td><td>' + (s.self || s.admin ? 'Admin' : '<select data-dept>' + (s.department ? '' : '<option value="">- none -</option>') + self.opts(s.department) + '</select>') + '</td><td class="act">' + (s.self || s.admin ? 'All' : self.scr(s.tabs)) + '</td><td>' + self.esc(s.role || '-') + '</td>' +
                    '<td class="' + (s.active ? 'on' : 'off') + '">' + (s.active ? 'Active' : 'Disabled') + '</td><td>' + self.dt(s.lastAccess) + '</td><td>' + self.dt(s.created) + '</td><td class="act">' + (s.self || s.admin ? '' : '<button class="sm" data-a="toggle">' + (s.active ? 'Disable' : 'Enable') + '</button><button class="sm" data-a="pass">Password</button><button class="sm dl" data-a="del">Delete</button>') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
            this.$el.find('.hk-staff-host').html(h);
            var $r = this.$el.find('.hks');
            var err = function (xhr) { var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : ''; Espo.Ui.error(m || 'Could not save.'); if (xhr) { xhr.errorIsHandled = true; } };
            var reload = function () { self.load().then(function () { self.draw(); }); };
            $r.find('[data-dept]').on('click', function () { self.dept = $(this).attr('data-dept'); self.draw(); });
            $r.find('[data-a=new]').on('click', function () { $r.find('[data-f=form]').css('display', 'flex'); });
            $r.find('[data-a=save]').on('click', function () {
                var v = {}; $r.find('[data-k]').each(function () { v[$(this).data('k')] = $(this).val(); });
                Espo.Ajax.postRequest('StaffLogin/Create', v).then(function () { Espo.Ui.success('Staff added.'); reload(); }, err);
            });
            $r.find('[data-dept]').on('change', function () {
                Espo.Ajax.postRequest('StaffLogin/SetDepartment', {id: $(this).closest('tr').data('id'), department: $(this).val()}).then(function () { Espo.Ui.success('Department changed.'); reload(); }, function (x) { err(x); reload(); });
            });
            $r.find('[data-scr]').on('change', function () {
                var $tr = $(this).closest('tr'), tabs = [];
                $tr.find('[data-scr]:checked').each(function () { tabs.push(String($(this).data('scr'))); });
                Espo.Ajax.postRequest('StaffLogin/SetTabs', {id: $tr.data('id'), tabs: tabs}).then(function () { Espo.Ui.success(tabs.length ? 'Screens saved.' : 'All screens.'); reload(); }, err);
            });
            $r.find('[data-a=toggle]').on('click', function () {
                var id = $(this).closest('tr').data('id'), s = d.staff.filter(function (x) { return x.id === id; })[0];
                Espo.Ajax.postRequest('MyTeam/SetActive', {id: id, active: !s.active}).then(reload, err);
            });
            $r.find('[data-a=del]').on('click', function () {
                var id = $(this).closest('tr').data('id'), nm = $(this).closest('tr').children().first().text();
                $('#hk-dl').remove();
                var $m = $('<div id="hk-dl" style="position:fixed;inset:0;z-index:2000;background:rgba(7,29,66,.55);display:flex;align-items:center;justify-content:center"><div style="background:#fff;border-radius:16px;border-bottom:4px solid #d9b25f;width:min(420px,92vw);box-shadow:0 20px 50px rgba(7,29,66,.4);overflow:hidden">' +
                    '<div style="background:linear-gradient(135deg,#7a0f1f,#a3202f);color:#f3d98b;padding:14px 20px;font-weight:800;font-size:16px">Delete staff login</div>' +
                    '<div style="padding:18px 20px;color:#0b2a5b;font-size:13px">Delete <b></b>? Their login stops working at once.<div class="pe" style="color:#b3263a;font-size:12px;min-height:18px;margin-top:8px"></div>' +
                    '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px"><button type="button" class="c" style="height:36px;min-width:84px;border-radius:18px;border:1.5px solid #c9a646;background:#fff;color:#0b2a5b;font-weight:800;cursor:pointer">Cancel</button>' +
                    '<button type="button" class="o" style="height:36px;min-width:84px;border-radius:18px;border:0;background:#b3263a;color:#fff;font-weight:800;cursor:pointer">Delete</button></div></div></div></div>');
                $m.find('b').text(nm);
                $('body').append($m);
                $m.find('.c').on('click', function () { $m.remove(); });
                $m.on('mousedown', function (e) { if (e.target === $m[0]) { $m.remove(); } });
                $m.find('.o').on('click', function () {
                    Espo.Ajax.postRequest('MyTeam/Remove', {id: id}).then(function () { $m.remove(); Espo.Ui.success('Removed.'); reload(); }, function (x) { var mm = x && x.getResponseHeader ? x.getResponseHeader('X-Status-Reason') : ''; $m.find('.pe').text(mm || 'Could not delete.'); if (x) { x.errorIsHandled = true; } });
                });
            });
            $r.find('[data-a=pass]').on('click', function () {
                var id = $(this).closest('tr').data('id'), nm = $(this).closest('tr').children().first().text();
                $('#hk-pw').remove();
                var $m = $('<div id="hk-pw" style="position:fixed;inset:0;z-index:2000;background:rgba(7,29,66,.55);display:flex;align-items:center;justify-content:center"><div style="background:#fff;border-radius:16px;border-bottom:4px solid #d9b25f;width:min(420px,92vw);box-shadow:0 20px 50px rgba(7,29,66,.4);overflow:hidden;font-family:inherit">' +
                    '<div style="background:linear-gradient(135deg,#071d42,#0b2a5b 60%,#16438c);color:#f3d98b;padding:14px 20px;font-weight:800;font-size:16px">New password</div>' +
                    '<div style="padding:18px 20px"><div style="color:#0b2a5b;font-size:13px;margin-bottom:8px">Set a new password for <b></b> (8 or more characters).</div>' +
                    '<input type="password" autocomplete="new-password" style="width:100%;height:40px;border:1.5px solid #cfd8e6;border-radius:10px;padding:0 12px;color:#0b2a5b">' +
                    '<div class="pe" style="color:#b3263a;font-size:12px;min-height:18px;margin-top:6px"></div>' +
                    '<div style="display:flex;gap:8px;justify-content:flex-end;margin-top:6px"><button type="button" class="c" style="height:36px;min-width:84px;border-radius:18px;border:1.5px solid #c9a646;background:#fff;color:#0b2a5b;font-weight:800;cursor:pointer">Cancel</button>' +
                    '<button type="button" class="o" style="height:36px;min-width:84px;border-radius:18px;border:0;background:linear-gradient(135deg,#0b2a5b,#16438c);color:#f3d98b;font-weight:800;cursor:pointer">Save</button></div></div></div></div>');
                $m.find('b').text(nm);
                $('body').append($m);
                var $i = $m.find('input').focus();
                var save = function () {
                    var p = $i.val();
                    if (p.length < 8) { $m.find('.pe').text('The password needs at least 8 characters.'); $i.css('border-color', '#b3263a'); return; }
                    Espo.Ajax.postRequest('MyTeam/SetPassword', {id: id, password: p}).then(function () { $m.remove(); Espo.Ui.success('Password changed.'); }, function (x) { var mm = x && x.getResponseHeader ? x.getResponseHeader('X-Status-Reason') : ''; $m.find('.pe').text(mm || 'Could not save.'); if (x) { x.errorIsHandled = true; } });
                };
                $m.find('.o').on('click', save);
                $m.find('.c').on('click', function () { $m.remove(); });
                $i.on('keydown', function (e) { if (e.which === 13) { save(); } if (e.which === 27) { $m.remove(); } });
                $m.on('mousedown', function (e) { if (e.target === $m[0]) { $m.remove(); } });
            });
        }
    });
});
