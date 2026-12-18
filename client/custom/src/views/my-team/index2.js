define('custom:views/my-team/index2', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-team-host"></div>',

        setup: function () {
            this.data = null;
            this.mode = 'list';
            this.wait(Promise.all([this.load(), this.loadOffices()]));
        },

        load: function () {
            return Espo.Ajax.getRequest('MyTeam/Data').then(function (d) { this.data = d; }.bind(this));
        },

        esc: function (v) {
            return String(v == null ? '' : v).replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; });
        },

        remove: function (id, name) {
            var self = this;
            if (!id || id === 'undefined' || !document.body.contains(this.el)) { return; }
            if (!name || name === 'undefined') { name = 'this user'; }
            Espo.Ui.confirm('Delete ' + name + '? The login stops working at once. This cannot be undone from here.', {confirmText: 'Delete', cancelText: 'Cancel'}, function () {
                Espo.Ajax.postRequest('MyTeam/Remove', {id: id}).then(function () { Espo.Ui.success('Removed.'); self.load().then(function () { self.draw(); }); }, function (xhr) {
                    var m = xhr && xhr.getResponseHeader ? xhr.getResponseHeader('X-Status-Reason') : ''; Espo.Ui.error(m || 'Could not remove.'); if (xhr) { xhr.errorIsHandled = true; }
                });
            });
        },

        afterRender: function () { this.draw(); },

        css: function () {
            return '<style>.hkt{margin:0;padding:6px 4px 40px;color:#0b2a5b}' +
                '.hkt .hero{background:linear-gradient(135deg,#071d42,#0b2a5b 60%,#16438c);border-bottom:4px solid #d9b25f;border-radius:16px;padding:22px 26px;color:#fff;display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap}' +
                '.hkt .hero h2{margin:0 0 4px;color:#f3d98b;font-weight:800;letter-spacing:.3px}.hkt .hero p{margin:0;opacity:.9}' +
                '.hkt .add{display:flex;gap:8px;flex-wrap:wrap}.hkt .add button{background:#d9b25f;color:#0b2a5b;border:0;border-radius:10px;padding:10px 16px;font-weight:800;cursor:pointer}' +
                '.hkt .add button:hover{background:#f3d98b}' +
                '.hkt .tbl{background:#fff;border:1px solid #dbe3f0;border-radius:14px;margin-top:18px;overflow-x:auto;box-shadow:0 4px 14px rgba(11,42,91,.07)}' +
                '.hkt table{width:100%;border-collapse:collapse}.hkt th{background:#0b2a5b;color:#f3d98b;font-size:11px;letter-spacing:.8px;text-align:left;padding:11px 10px;text-transform:uppercase;white-space:nowrap}' +
                '.hkt td{white-space:nowrap;vertical-align:middle;padding:11px 10px;border-top:1px solid #edf1f8;font-size:13px}.hkt tr:hover td{background:#f6f9fe}' +
                '.hkt .pill{display:inline-block;white-space:nowrap;border-radius:20px;padding:3px 11px;font-size:11px;font-weight:800;letter-spacing:.4px}' +
                '.hkt .Sub-Admin{background:#e3ecfb;color:#16438c}.hkt .Agent{background:#fdf1d3;color:#8a5a00}.hkt .Sub-Agent{background:#e4f5ea;color:#1a7a43}.hkt .Super-Admin{background:#0b2a5b;color:#f3d98b}' +
                '.hkt .on{color:#1a7a43;font-weight:800}.hkt .off{color:#b3263a;font-weight:800}' +
                '.hkt .act button{border:1px solid #cdd6e6;background:#fff;border-radius:8px;padding:4px 10px;margin-right:4px;white-space:nowrap;cursor:pointer;color:#0b2a5b;font-weight:700;font-size:12px}' +
                '.hkt .act button:hover{background:#0b2a5b;color:#f3d98b}' +
                '.hkt td.act{white-space:nowrap}.hkt td.act button{margin-bottom:0}.hkt td.act button.del{border-color:#e3a3ac;color:#b3263a}.hkt td.act button.del:hover{background:#b3263a;color:#fff}.hkt td.lg *{white-space:normal!important;word-break:break-all}.hkt td.lg{white-space:normal;word-break:break-all;max-width:210px;line-height:1.3}.hkt th,.hkt td{padding-left:8px;padding-right:8px}' +
                '.hkt .empty{padding:34px;text-align:center;color:#7b8aa8}' +
                '.hkt .tog{display:flex;gap:6px;margin-top:10px}.hkt .tog button{border:1px solid #d9b25f;background:transparent;color:#f3d98b;border-radius:20px;padding:5px 14px;font-weight:800;cursor:pointer;font-size:12px}.hkt .tog button.on{background:#d9b25f;color:#0b2a5b}' +
                '.hkt .tree{padding:22px 18px;overflow:auto}.hkt .tree ul{list-style:none;margin:0;padding-left:30px;position:relative}.hkt .tree>ul{padding-left:0}' +
                '.hkt .tree li{position:relative;padding:6px 0 6px 22px}.hkt .tree ul ul>li:before{content:"";position:absolute;left:-14px;top:0;bottom:0;border-left:2px solid #c9d4ea}.hkt .tree ul ul>li:last-child:before{bottom:auto;height:26px}' +
                '.hkt .tree ul ul>li:after{content:"";position:absolute;left:-14px;top:25px;width:34px;border-top:2px solid #c9d4ea}' +
                '.hkt .nd{display:inline-flex;align-items:center;gap:10px;background:#fff;border:1px solid #cdd6e6;border-left:5px solid #0b2a5b;border-radius:10px;padding:8px 14px;box-shadow:0 2px 8px rgba(11,42,91,.08);min-width:230px}' +
                '.hkt .nd.Sub-Admin{border-left-color:#16438c}.hkt .nd.Agent{border-left-color:#d9a02f}.hkt .nd.Sub-Agent{border-left-color:#1a8f4c}.hkt .nd.root{background:#0b2a5b;color:#f3d98b;border-left-color:#d9b25f}' +
                '.hkt .nd small{opacity:.75;display:block}.hkt .nd .cnt{margin-left:auto;background:#eef2fa;border-radius:20px;padding:2px 9px;font-size:11px;font-weight:800;color:#0b2a5b}.hkt .nd.off{opacity:.55}' +
                '.hkt .none{background:#fff7e0;border:1px solid #e8cf86;border-radius:12px;padding:14px 18px;margin-top:18px}' +
                '.hkt .pill.Office-Staff,.hkt .nd.Office-Staff{background:#e7f3ee;color:#1a6b45}.hkt .ofl{height:20px;max-width:90px;object-fit:contain;vertical-align:middle;margin-right:6px}' +
                '</style>';
        },

        draw: function () {
            var d = this.data, self = this, h = this.css();
            h += '<div class="hkt"><div class="hero"><div><h2>My Team</h2><p>You are: <b>' + this.esc(d.level) + '</b>. You see and manage only the people you added' + (d.level === 'Super Admin' ? ' (and everyone else)' : '') + '.</p></div><div class="add">' +
                d.canCreate.map(function (l) { return '<button data-add="' + l + '"><i class="fas fa-user-plus"></i> ADD ' + l.toUpperCase() + '</button>'; }).join('') + '<div class="tog" style="width:100%"><button data-mode="list" class="' + (this.mode === 'tree' ? '' : 'on') + '"><i class="fas fa-list"></i> LIST</button><button data-mode="tree" class="' + (this.mode === 'tree' ? 'on' : '') + '"><i class="fas fa-sitemap"></i> TREE</button></div></div></div>';
            if (!d.canCreate.length) { h += '<div class="none">Your level cannot add people. Ask your agent or the office to add a login for you.</div>'; }
            h += '<div class="tbl">';
            if (this.mode === 'tree') {
                h += '<div class="tree">' + this.tree() + '</div>';
            } else if (!d.team.length) {
                h += '<div class="empty">Nobody has been added yet.</div>';
            } else {
                h += '<table><thead><tr><th>Name</th><th>Level</th><th>Username</th><th>Login page</th><th>Agent</th><th>Reports to</th><th>Status</th><th></th></tr></thead><tbody>' + d.team.map(function (u) {
                    return '<tr><td>' + self.logoOf(u) + '<b>' + self.esc(u.name) + '</b><br><small>' + self.esc(u.email) + '</small></td><td><span class="pill ' + u.level.replace(' ', '-') + '">' + self.esc(u.level) + '</span></td><td>' + self.esc(u.userName) + '</td><td class="lg">' + self.loginCell(u) + '</td><td>' + self.esc(u.agent) + '</td><td>' + self.esc(u.reportsTo) + '</td>' +
                        '<td class="' + (u.active ? 'on' : 'off') + '">' + (u.active ? 'ACTIVE' : 'STOPPED') + '</td><td class="act"><button data-act="toggle" data-id="' + u.id + '" data-on="' + (u.active ? 1 : 0) + '">' + (u.active ? 'Stop' : 'Start') + '</button><button data-act="pass" data-id="' + u.id + '">New password</button>' + (d.canCreate.length && u.level !== 'Office Staff' ? '<button data-act="level" data-id="' + u.id + '">Change level</button>' : '') + '<button class="del" data-act="del" data-id="' + u.id + '" data-n="' + self.esc(u.name) + '">Delete</button></td></tr>';
                }).join('') + '</tbody></table>';
            }
            h += '</div></div>';
            this.$el.html(h);
            this.$el.find('[data-mode]').on('click', function () { self.mode = $(this).attr('data-mode'); self.draw(); });
            this.$el.find('[data-add]').on('click', function () { self.form($(this).attr('data-add')); });
            this.$el.find('[data-act]').on('click', function () {
                var id = $(this).attr('data-id');
                var act = $(this).attr('data-act');
                if (act === 'toggle') { self.toggle(id, $(this).attr('data-on') !== '1'); } else if (act === 'level') { self.levelForm(id); } else if (act === 'del') { self.remove(id, $(this).attr('data-n')); } else { self.pass(id); }
            });
        },


        loginCell: function (u) {
            var host = location.hostname, live = /(^|\.)nebrasumrah\.com$/i.test(host), apex = host.replace(/^crm\./i, ''), portal = u.level === 'Agent' || u.level === 'Sub Agent', label, url;
            if (live) {
                if (u.level === 'Office Staff') { label = 'Office CRM'; url = 'https://crm.' + apex + '/'; }
                else if (portal) { label = 'Agent portal'; url = 'https://crm.' + apex + '/portal/'; }
                else if (u.level === 'Super Admin') { label = 'Admin'; url = 'https://' + apex + '/'; }
                else { label = 'Office CRM'; url = 'https://crm.' + apex + '/'; }
            } else {
                var base = location.origin + location.pathname.replace(/index\.php$/, '');
                label = portal ? 'Agent portal' : 'Main CRM'; url = portal ? base + 'portal/' : base;
            }
            return '<b style="font-size:12px;color:#0b2a5b">' + label + '</b><br><a href="' + url + '" target="_blank" rel="noopener" style="font-size:11px;white-space:nowrap">' + this.esc(url.replace(/^https?:\/\//, '')) + '</a>';
        },

        node: function (u, kids) {
            var n = kids.length;
            return '<li><div class="nd ' + u.level.replace(' ', '-') + (u.active === false ? ' off' : '') + '"><i class="fas ' + ({'Sub Admin': 'fa-user-cog', 'Office Staff': 'fa-user-friends', 'Agent': 'fa-user-tie', 'Sub Agent': 'fa-user'}[u.level] || 'fa-user') + '"></i><div><b>' + this.esc(u.name) + '</b><small>' + this.esc(u.level) + (u.agent ? ' &middot; ' + this.esc(u.agent) : '') + (u.active === false ? ' &middot; STOPPED' : '') + '</small></div>' + (n ? '<span class="cnt">' + n + '</span>' : '') + '</div>' + this.kids(kids) + '</li>';
        },

        kids: function (list) {
            var self = this, all = this.data.team;
            if (!list.length) { return ''; }
            return '<ul>' + list.map(function (u) { return self.node(u, all.filter(function (x) { return x.parentId === u.id; })); }).join('') + '</ul>';
        },

        tree: function () {
            var d = this.data, self = this, ids = {};
            d.team.forEach(function (u) { ids[u.id] = true; });
            var orphan = function (u) { return u.parentId !== d.me && !ids[u.parentId]; };
            var top = d.team.filter(function (u) { return u.parentId === d.me || (orphan(u) && u.level === 'Sub Admin'); });
            var loose = d.team.filter(function (u) { return orphan(u) && u.level !== 'Sub Admin'; });
            var h = '<ul><li><div class="nd root"><i class="fas fa-crown"></i><div><b>' + this.esc(d.myName) + '</b><small>' + this.esc(d.level) + ' (you)</small></div>' + (top.length ? '<span class="cnt">' + top.length + '</span>' : '') + '</div>' + this.kids(top);
            if (loose.length) {
                h += '<ul><li><div class="nd" style="border-left-color:#8a96b0"><i class="fas fa-question-circle"></i><div><b>Not placed yet</b><small>No one above them. Use Change level to place them.</small></div><span class="cnt">' + loose.length + '</span></div>' + this.kids(loose) + '</li></ul>';
            }
            return h + '</li></ul>';
        },

        parentSel: function (level, exclude) {
            var d = this.data, lv = level === 'Agent' ? ['Sub Admin'] : (level === 'Sub Agent' ? ['Agent', 'Sub Admin'] : []);
            if (!lv.length || d.level === 'Agent') { return ''; }
            var self = this, list = d.team.filter(function (u) { return lv.indexOf(u.level) > -1 && u.id !== exclude; });
            return '<option value="">' + (d.level === 'Super Admin' && level === 'Agent' ? '- DIRECTLY UNDER ME -' : '- DIRECTLY UNDER ME -') + '</option>' + list.map(function (u) { return '<option value="' + u.id + '">' + self.esc(u.name) + ' (' + u.level + ')</option>'; }).join('');
        },


        offices: null,
        loadOffices: function () {
            var self = this;
            if (this.offices) { return Promise.resolve(); }
            var root = document.baseURI.replace(/[?#].*$/, '').replace(/\/portal(\/.*)?$/, '/');
            if (root.charAt(root.length - 1) !== '/') { root = root.replace(/[^\/]*$/, ''); }
            this.officeRoot = root + 'client/custom/res/offices/';
            return fetch(this.officeRoot + 'offices.json?v=' + Date.now(), {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : {}; }).then(function (j) { self.offices = j || {}; }, function () { self.offices = {}; });
        },
        /** small office logo before a name: a Sub Admin's own logo, or the logo of the office a staff member works for */
        logoOf: function (u) {
            if (!this.offices) { return ''; }
            var key = u.userName;
            if (u.level === 'Office Staff') {
                var p = this.data.team.filter(function (x) { return x.id === u.parentId; })[0];
                key = p ? p.userName : this.data.myUserName;
            }
            var f = this.offices[String(key || '').toLowerCase()];
            return f ? '<img class="ofl" src="' + this.esc(this.officeRoot + f) + '" alt="">' : '';
        },
        staffForm: function () {
            var self = this, d = this.data, lab = 'font-size:11px;font-weight:800;letter-spacing:.6px;color:#6b7b99;margin-bottom:3px';
            var bosses = d.team.filter(function (u) { return u.level === 'Sub Admin'; });
            var office = d.level === 'Super Admin' ? '<div style="margin-bottom:10px"><div style="' + lab + '">OFFICE (SUB ADMIN)</div><select class="form-control" data-f="bossId"><option value="">- CHOOSE -</option>' + bosses.map(function (u) { return '<option value="' + u.id + '">' + self.esc(u.name) + '</option>'; }).join('') + '</select></div>' : '';
            var body = office + this.field('FIRST NAME', 'firstName', 'data-up="1"') + this.field('LAST NAME', 'lastName', 'data-up="1"') + this.field('USERNAME (FOR LOGIN)', 'userName', 'autocomplete="off"') + this.field('E-MAIL', 'emailAddress', 'autocomplete="off"') +
                this.field('PASSWORD (MIN. 8 CHARACTERS)', 'password', 'type="password" autocomplete="new-password"') +
                '<div style="' + lab + '">SCREENS THIS PERSON CAN USE</div><div data-wrap="screens" style="display:flex;flex-wrap:wrap;gap:6px 14px;border:1px solid #dbe3f0;border-radius:8px;padding:8px 10px;max-height:190px;overflow:auto">' + (d.level === 'Super Admin' ? '<span style="opacity:.6">Choose the office first.</span>' : '<span style="opacity:.6">Loading...</span>') + '</div>';
            var el = this.box('ADD OFFICE STAFF', body, 'Add', function (el) {
                var v = {level: 'Office Staff', screens: []};
                $(el).find('[data-f]').each(function () { v[$(this).attr('data-f')] = $(this).val(); });
                $(el).find('[data-s]:checked').each(function () { v.screens.push($(this).attr('data-s')); });
                $(el).find('#hk-team-ok').prop('disabled', true);
                Espo.Ajax.postRequest('MyTeam/Create', v).then(function () { el.remove(); Espo.Ui.success('Office staff added.'); self.load().then(function () { self.draw(); }); }, function (xhr) {
                    $(el).find('#hk-team-ok').prop('disabled', false);
                    $(el).find('#hk-team-err').text((xhr && xhr.getResponseHeader && xhr.getResponseHeader('X-Status-Reason')) || 'Could not add.');
                    if (xhr) { xhr.errorIsHandled = true; }
                });
            });
            var load = function (bossId) {
                var q = d.level === 'Super Admin' ? '?bossId=' + encodeURIComponent(bossId) : '';
                Espo.Ajax.getRequest('MyTeam/Screens' + q).then(function (r) {
                    $(el).find('[data-wrap=screens]').html((r.screens || []).map(function (s) {
                        return '<label style="display:flex;align-items:center;gap:5px;font-weight:600;margin:0"><input type="checkbox" data-s="' + self.esc(s.key) + '"' + (s.key === 'Home' ? ' checked disabled' : ' checked') + '> ' + self.esc(s.label) + '</label>';
                    }).join('') || '<span style="opacity:.6">No screens found.</span>');
                }, function (x) { var m = ''; if (x) { x.errorIsHandled = true; m = (x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || ''; m = ' (' + (x.status || '?') + (m ? ': ' + m : '') + ')'; } $(el).find('[data-wrap=screens]').html('<span style="color:#b3263a">Could not load the screens' + $('<i>').text(m).html() + '.</span>'); });
            };
            if (d.level === 'Super Admin') { $(el).find('[data-f=bossId]').on('change', function () { if (this.value) { load(this.value); } }); } else { load(''); }
        },

        box: function (title, body, okText, onOk) {
            var old = document.getElementById('hk-team-box'); if (old) { old.remove(); }
            var el = document.createElement('div');
            el.id = 'hk-team-box';
            el.style.cssText = 'position:fixed;inset:0;z-index:20000;background:rgba(7,29,66,.55);display:flex;align-items:center;justify-content:center;overflow:auto;padding:16px';
            el.innerHTML = '<div style="background:#fff;border:2px solid #d9b25f;border-radius:14px;width:460px;max-width:96vw;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.35);color:#0b2a5b">' +
                '<div style="background:linear-gradient(90deg,#0b2a5b,#16438c);color:#f3d98b;padding:12px 18px;font-weight:800;letter-spacing:.5px;border-bottom:3px solid #d9b25f">' + title + '</div>' +
                '<div style="padding:16px 18px" id="hk-team-body">' + body + '</div><div id="hk-team-err" style="color:#b3263a;font-weight:700;padding:0 18px 8px"></div>' +
                '<div style="display:flex;gap:10px;justify-content:center;padding:0 18px 16px"><button class="btn btn-default" id="hk-team-no">Cancel</button><button class="btn btn-primary" id="hk-team-ok">' + okText + '</button></div></div>';
            document.body.appendChild(el);
            el.querySelector('#hk-team-no').onclick = function () { el.remove(); };
            el.querySelector('#hk-team-ok').onclick = function () { onOk(el); };
            $(el).find('input[data-up]').on('input', function () { var s = this.selectionStart; this.value = this.value.toUpperCase(); this.setSelectionRange(s, s); });
            return el;
        },

        field: function (label, name, extra) {
            return '<div style="margin-bottom:10px"><div style="font-size:11px;font-weight:800;letter-spacing:.6px;color:#6b7b99;margin-bottom:3px">' + label + '</div><input class="form-control" data-f="' + name + '" ' + (extra || '') + '></div>';
        },

        form: function (level) {
            if (level === 'Office Staff') { return this.staffForm(); }
            var self = this, d = this.data, needAgent = level !== 'Sub Admin' && d.level !== 'Agent';
            var agents = needAgent ? '<div style="margin-bottom:10px"><div style="font-size:11px;font-weight:800;letter-spacing:.6px;color:#6b7b99;margin-bottom:3px">TRAVEL AGENT (COMPANY)</div><select class="form-control" data-f="travelAgentId"><option value="">- CHOOSE -</option>' + d.agents.map(function (a) { return '<option value="' + a.id + '">' + self.esc(a.name) + '</option>'; }).join('') + '</select></div>' : '';
            var ps = this.parentSel(level, null);
            var under = ps ? '<div style="margin-bottom:10px"><div style="font-size:11px;font-weight:800;letter-spacing:.6px;color:#6b7b99;margin-bottom:3px">WORKS UNDER</div><select class="form-control" data-f="reportsToId">' + ps + '</select></div>' : '';
            var body = this.field('FIRST NAME', 'firstName', 'data-up="1"') + this.field('LAST NAME', 'lastName', 'data-up="1"') + this.field('USERNAME (FOR LOGIN)', 'userName', 'autocomplete="off"') + this.field('E-MAIL', 'emailAddress', 'autocomplete="off"') + under + agents +
                this.field('PASSWORD (MIN. 8 CHARACTERS)', 'password', 'type="password" autocomplete="new-password"');
            this.box('ADD ' + level.toUpperCase(), body, 'Add', function (el) {
                var v = {level: level};
                $(el).find('[data-f]').each(function () { v[$(this).attr('data-f')] = $(this).val(); });
                $(el).find('#hk-team-ok').prop('disabled', true);
                Espo.Ajax.postRequest('MyTeam/Create', v).then(function () { el.remove(); Espo.Ui.success(level + ' added.'); self.load().then(function () { self.draw(); }); }, function (xhr) {
                    $(el).find('#hk-team-ok').prop('disabled', false);
                    $(el).find('#hk-team-err').text((xhr && xhr.getResponseHeader && xhr.getResponseHeader('X-Status-Reason')) || 'Could not add.');
                    if (xhr) { xhr.errorIsHandled = true; }
                });
            });
        },


        levelForm: function (id) {
            var self = this, d = this.data, u = d.team.filter(function (x) { return x.id === id; })[0];
            var opts = d.canCreate.filter(function (l) { return l !== u.level && l !== 'Office Staff'; });
            if (!opts.length) { Espo.Ui.warning('Nothing to change: this person is already at the only level you can give.'); return; }
            var lab = 'font-size:11px;font-weight:800;letter-spacing:.6px;color:#6b7b99;margin-bottom:3px';
            var body = '<div style="margin-bottom:12px"><b>' + this.esc(u.name) + '</b> is now <span class="pill ' + u.level.replace(' ', '-') + '" style="display:inline-block;border-radius:20px;padding:2px 10px;font-size:11px;font-weight:800;background:#eef2fa">' + this.esc(u.level) + '</span></div>' +
                '<div style="margin-bottom:10px"><div style="' + lab + '">NEW LEVEL</div><select class="form-control" data-f="level">' + opts.map(function (l) { return '<option value="' + l + '">' + l + '</option>'; }).join('') + '</select></div>' +
                '<div data-wrap="agent" style="margin-bottom:10px;display:none"><div style="' + lab + '">TRAVEL AGENT (COMPANY)</div><select class="form-control" data-f="travelAgentId"><option value="">- CHOOSE -</option>' + d.agents.map(function (a) { return '<option value="' + a.id + '">' + self.esc(a.name) + '</option>'; }).join('') + '</select></div>' +
                '<div data-wrap="parent" style="margin-bottom:10px;display:none"><div style="' + lab + '">WORKS UNDER</div><select class="form-control" data-f="reportsToId"></select></div>' +
                '<div style="color:#8a5a00;background:#fff7e0;border:1px solid #e8cf86;border-radius:8px;padding:8px 10px;font-size:12px">The person keeps the same username and password. Their screens and what they can see change straight away. The change is written to the Change Log.</div>';
            var el = this.box('CHANGE LEVEL', body, 'Change', function (el) {
                var v = {id: id};
                $(el).find('[data-f]').each(function () { v[$(this).attr('data-f')] = $(this).val(); });
                $(el).find('#hk-team-ok').prop('disabled', true);
                Espo.Ajax.postRequest('MyTeam/SetLevel', v).then(function () { el.remove(); Espo.Ui.success('Level changed.'); self.load().then(function () { self.draw(); }); }, function (xhr) {
                    $(el).find('#hk-team-ok').prop('disabled', false);
                    $(el).find('#hk-team-err').text((xhr && xhr.getResponseHeader && xhr.getResponseHeader('X-Status-Reason')) || 'Could not change.');
                    if (xhr) { xhr.errorIsHandled = true; }
                });
            });
            var show = function () {
                var l = $(el).find('[data-f=level]').val(), toPortal = l !== 'Sub Admin', wasPortal = u.level !== 'Sub Admin';
                $(el).find('[data-wrap=agent]').toggle(toPortal && !wasPortal && d.level !== 'Agent');
                var ps = self.parentSel(l, id);
                $(el).find('[data-f=reportsToId]').html(ps);
                $(el).find('[data-wrap=parent]').toggle(!!ps);
            };
            $(el).find('[data-f=level]').on('change', show); show();
        },

        toggle: function (id, on) {
            var self = this;
            Espo.Ajax.postRequest('MyTeam/SetActive', {id: id, active: on}).then(function () { self.load().then(function () { self.draw(); }); });
        },

        pass: function (id) {
            this.box('NEW PASSWORD', this.field('PASSWORD (MIN. 8 CHARACTERS)', 'password', 'type="password" autocomplete="new-password"'), 'Save', function (el) {
                Espo.Ajax.postRequest('MyTeam/SetPassword', {id: id, password: $(el).find('[data-f=password]').val()}).then(function () { el.remove(); Espo.Ui.success('Password changed.'); }, function (xhr) {
                    $(el).find('#hk-team-err').text((xhr && xhr.getResponseHeader && xhr.getResponseHeader('X-Status-Reason')) || 'Could not save.');
                    if (xhr) { xhr.errorIsHandled = true; }
                });
            });
        }
    });
});
