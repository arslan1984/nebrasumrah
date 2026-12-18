define('custom:views/staff-login/index3', ['view'], function (Dep) {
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
        draw: function () {
            var d = this.data, self = this, h = '<style>.hks{margin:0;padding:6px 4px 40px;color:#0b2a5b}' +
                '.hks .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 60%,#16438c);border-bottom:4px solid #d9b25f;border-radius:16px;padding:22px 26px;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}' +
                '.hks h2{margin:0 0 4px;color:#f3d98b;font-weight:800}.hks p{margin:0;opacity:.9}' +
                '.hks .btn1{background:#d9b25f;color:#0b2a5b;border:0;border-radius:10px;padding:10px 16px;font-weight:800;cursor:pointer}' +
                '.hks .warn{background:#fff7e0;border:1px solid #e8cf86;border-radius:12px;padding:12px 16px;margin-top:16px}' +
                '.hks .tbl{background:#fff;border:1px solid #dbe3f0;border-radius:14px;margin-top:18px;overflow:auto}.hks table{width:100%;border-collapse:collapse}' +
                '.hks th{background:#0b2a5b;color:#f3d98b;font-size:11px;text-align:left;padding:11px 10px;text-transform:uppercase}.hks td{padding:10px;border-top:1px solid #edf1f8;font-size:13px;white-space:nowrap}' +
                '.hks .on{color:#1a7a43;font-weight:800}.hks .off{color:#b3263a;font-weight:800}.hks select,.hks input{border:1px solid #cdd6e6;border-radius:8px;padding:6px 8px}' +
                '.hks .sm{border:1px solid #cdd6e6;background:#fff;border-radius:8px;padding:4px 10px;margin-left:4px;cursor:pointer;color:#0b2a5b;font-weight:700}' +
                '.hks .form{background:#fff;border:1px solid #dbe3f0;border-radius:14px;padding:16px;margin-top:18px;display:none;gap:10px;flex-wrap:wrap;align-items:end}' +
                '.hks .form label{display:block;font-size:11px;font-weight:800;margin-bottom:3px;text-transform:uppercase}</style>';
            h += '<div class="hks"><div class="hero"><div><h2>Staff</h2><p>Office logins. Pick the department and the right role is applied automatically.</p></div><button class="btn1" data-a="new"><i class="fas fa-user-plus"></i> ADD STAFF</button></div>';
            if (d.missing.length) { h += '<div class="warn">These roles do not exist yet, so those departments cannot be used: <b>' + this.esc(d.missing.join(', ')) + '</b>. Create them once in Administration &rarr; Roles.</div>'; }
            h += '<div class="form" data-f="form">' + [['firstName', 'First name'], ['lastName', 'Last name'], ['userName', 'Username'], ['emailAddress', 'E-mail'], ['password', 'Password (8+)']].map(function (f) {
                return '<div><label>' + f[1] + '</label><input data-k="' + f[0] + '" type="' + (f[0] === 'password' ? 'password' : 'text') + '"></div>'; }).join('') +
                '<div><label>Department</label><select data-k="department">' + this.opts('') + '</select></div><button class="btn1" data-a="save">SAVE</button></div>';
            h += '<div class="tbl"><table><thead><tr><th>Name</th><th>Username</th><th>E-mail</th><th>Login page</th><th>Department</th><th>Role</th><th>Status</th><th>Last login</th><th>Added</th><th></th></tr></thead><tbody>' + d.staff.map(function (s) {
                return '<tr data-id="' + s.id + '"><td>' + self.esc(s.name) + '</td><td>' + self.esc(s.userName) + '</td><td>' + self.esc(s.email || '-') + '</td><td><b>Main CRM</b><br><small style="color:#4a6fa5">' + self.esc(location.origin + location.pathname) + '</small></td><td>' + (s.self || s.admin ? 'Admin' : '<select data-dept>' + (s.department ? '' : '<option value="">- none -</option>') + self.opts(s.department) + '</select>') + '</td><td>' + self.esc(s.role || '-') + '</td>' +
                    '<td class="' + (s.active ? 'on' : 'off') + '">' + (s.active ? 'Active' : 'Disabled') + '</td><td>' + self.dt(s.lastAccess) + '</td><td>' + self.dt(s.created) + '</td><td>' + (s.self || s.admin ? '' : '<button class="sm" data-a="toggle">' + (s.active ? 'Disable' : 'Enable') + '</button><button class="sm" data-a="pass">Password</button>') + '</td></tr>'; }).join('') + '</tbody></table></div></div>';
            this.$el.find('.hk-staff-host').html(h);
            var $r = this.$el.find('.hks');
            var err = function (xhr) { var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : ''; Espo.Ui.error(m || 'Could not save.'); if (xhr) { xhr.errorIsHandled = true; } };
            var reload = function () { self.load().then(function () { self.draw(); }); };
            $r.find('[data-a=new]').on('click', function () { $r.find('[data-f=form]').css('display', 'flex'); });
            $r.find('[data-a=save]').on('click', function () {
                var v = {}; $r.find('[data-k]').each(function () { v[$(this).data('k')] = $(this).val(); });
                Espo.Ajax.postRequest('StaffLogin/Create', v).then(function () { Espo.Ui.success('Staff added.'); reload(); }, err);
            });
            $r.find('[data-dept]').on('change', function () {
                Espo.Ajax.postRequest('StaffLogin/SetDepartment', {id: $(this).closest('tr').data('id'), department: $(this).val()}).then(function () { Espo.Ui.success('Department changed.'); reload(); }, function (x) { err(x); reload(); });
            });
            $r.find('[data-a=toggle]').on('click', function () {
                var id = $(this).closest('tr').data('id'), s = d.staff.filter(function (x) { return x.id === id; })[0];
                Espo.Ajax.postRequest('MyTeam/SetActive', {id: id, active: !s.active}).then(reload, err);
            });
            $r.find('[data-a=pass]').on('click', function () {
                var p = window.prompt('New password (8+ characters)'); if (!p) { return; }
                Espo.Ajax.postRequest('MyTeam/SetPassword', {id: $(this).closest('tr').data('id'), password: p}).then(function () { Espo.Ui.success('Password changed.'); }, err);
            });
        }
    });
});
