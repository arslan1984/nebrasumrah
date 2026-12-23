define('custom:views/my-team/index3', ['view'], function (Dep) {

    return Dep.extend({

        templateContent: '<div class="hk-team-host"></div>',

        setup: function () {
            this.data = null;
            this.mode = 'list';
            this.wait(this.load());
        },

        load: function () {
            var base = document.baseURI.replace(/[?#].*$/, '').replace(/\/portal(\/.*)?$/, '/'); if (base.charAt(base.length - 1) !== '/') { base = base.replace(/[^\/]*$/, ''); }
            this.base = base;
            var self = this;
            this.offices = {};
            var of = fetch(base + 'client/custom/res/offices/offices.json?v=' + Date.now(), {cache: 'no-store'}).then(function (r) { return r.ok ? r.json() : {}; }).then(function (m) { self.offices = m || {}; }, function () {});
            return Promise.all([Espo.Ajax.getRequest('MyTeam/Data').then(function (d) { this.data = d; }.bind(this)), of]);
        },

        /* the person's office logo (Sub Admin and his office staff); everybody else gets the Nebras emblem */
        logoOf: function (u) {
            var key = u.userName;
            if (u.level === 'Office Staff') {
                var boss = (this.data.team || []).filter(function (x) { return x.id === u.parentId; })[0];
                key = boss ? boss.userName : '';
            }
            var f = this.offices[String(key || '').toLowerCase()];
            var src = f ? this.base + 'client/custom/res/offices/' + f : this.base + '?entryPoint=hkFavicon';
            return '<img class="lgo" src="' + src + '" alt="">';
        },

        /* "FURQAN FURQAN" (a one-word name saved twice) shows once */
        nm: function (n) {
            var m = /^(\S+)\s+(\S+)$/.exec(String(n || '').trim());
            return m && m[1].toLowerCase() === m[2].toLowerCase() ? m[1] : String(n || '');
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
                '.hkt .nmc{display:flex;align-items:center;gap:10px}.hkt .nmc .lgo{width:44px;height:30px;object-fit:contain;flex:none;border-radius:6px}' +
                '.hkt .tog{display:flex;gap:6px;margin-top:10px}.hkt .tog button{border:1px solid #d9b25f;background:transparent;color:#f3d98b;border-radius:20px;padding:5px 14px;font-weight:800;cursor:pointer;font-size:12px}.hkt .tog button.on{background:#d9b25f;color:#0b2a5b}' +
                '.hkt .tree{padding:22px 18px;overflow:auto}.hkt .tree ul{list-style:none;margin:0;padding-left:30px;position:relative}.hkt .tree>ul{padding-left:0}' +
                '.hkt .tree li{position:relative;padding:6px 0 6px 22px}.hkt .tree ul ul>li:before{content:"";position:absolute;left:-14px;top:0;bottom:0;border-left:2px solid #c9d4ea}.hkt .tree ul ul>li:last-child:before{bottom:auto;height:26px}' +
                '.hkt .tree ul ul>li:after{content:"";position:absolute;left:-14px;top:25px;width:34px;border-top:2px solid #c9d4ea}' +
                '.hkt .nd{display:inline-flex;align-items:center;gap:10px;background:#fff;border:1px solid #cdd6e6;border-left:5px solid #0b2a5b;border-radius:10px;padding:8px 14px;box-shadow:0 2px 8px rgba(11,42,91,.08);min-width:230px}' +
                '.hkt .nd.Sub-Admin{border-left-color:#16438c}.hkt .nd.Agent{border-left-color:#d9a02f}.hkt .nd.Sub-Agent{border-left-color:#1a8f4c}.hkt .nd.root{background:#0b2a5b;color:#f3d98b;border-left-color:#d9b25f}' +
                '.hkt .nd small{opacity:.75;display:block}.hkt .nd .cnt{margin-left:auto;background:#eef2fa;border-radius:20px;padding:2px 9px;font-size:11px;font-weight:800;color:#0b2a5b}.hkt .nd.off{opacity:.55}' +
                '.hkt .none{background:#fff7e0;border:1px solid #e8cf86;border-radius:12px;padding:14px 18px;margin-top:18px}' +
                '</style>';
        },

        draw: function () {
            var d = this.data, self = this, h = this.css();
            h += '<div class="hkt"><div class="hero"><div><h2>My Team</h2><p>You are: <b>' + this.esc(d.level) + '</b>. You see and manage only the people you added' + (d.level === 'Super Admin' ? ' (and everyone else)' : '') + '.</p></div><div class="add">' +
                d.canCreate.map(function (l) { return '<button data-add="' + l + '"><i class="fas fa-user-plus"></i> ADD ' + l.toUpperCase() + '</button>'; }).join('') + (d.level === 'Super Admin' ? '<button data-vs="1"><i class="fas fa-file-alt"></i> VOUCHER SETTINGS</button>' : '') + '<div class="tog" style="width:100%"><button data-mode="list" class="' + (this.mode === 'tree' ? '' : 'on') + '"><i class="fas fa-list"></i> LIST</button><button data-mode="tree" class="' + (this.mode === 'tree' ? 'on' : '') + '"><i class="fas fa-sitemap"></i> TREE</button></div></div></div>';
            if (d.level === 'Sub Admin' || d.level === 'Agent') {
                var lk = 'https://nebrasumrah.com/?apply=1&ref=' + encodeURIComponent(d.myUserName);
                h += '<div class="tbl" style="margin-bottom:12px;padding:12px 16px"><div style="font-size:11px;font-weight:800;letter-spacing:.6px;color:#6b7b99;margin-bottom:6px">MY SIGN-UP LINK</div><div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center"><input class="form-control hk-nocaps" readonly value="' + this.esc(lk) + '" style="flex:1;min-width:260px;text-transform:none!important">' +
                    '<button class="btn btn-primary" data-copylink="1">COPY</button><a class="btn btn-default" target="_blank" href="https://wa.me/?text=' + encodeURIComponent('Register with Nebras Umrah: ' + lk) + '">SHARE ON WHATSAPP</a></div>' +
                    '<div style="font-size:12px;color:#5f7391;margin-top:6px">Anyone who registers through this link ' + (d.level === 'Agent' ? 'applies as your SUB AGENT' : 'applies as an AGENT under you') + (d.level === 'Sub Admin' ? '. You approve them here and they appear in your team. The admin sees every approval.' : '. The admin approves, then they appear in your team.') + '</div></div>';
                h += '<div class="tbl" style="margin-bottom:12px"><div style="padding:10px 16px;font-size:11px;font-weight:800;letter-spacing:.6px;color:#6b7b99">MY APPLICATIONS (ONLY THE ONES FROM MY LINK)</div>' + (d.apps && d.apps.length ? '<table><thead><tr><th>Agency</th><th>City</th><th>Status</th>' + (d.level === 'Sub Admin' ? '<th></th>' : '') + '</tr></thead><tbody>' + d.apps.map(function (a) { return '<tr><td><b>' + self.esc(a.agency) + '</b></td><td>' + self.esc(a.city) + '</td><td>' + self.esc(a.status) + '</td>' + (d.level === 'Sub Admin' ? '<td class="act">' + (a.canAct ? '<button data-app="approve" data-id="' + a.id + '">Approve</button><button data-app="reject" data-id="' + a.id + '">Reject</button>' : '') + '</td>' : '') + '</tr>'; }).join('') + '</tbody></table>' : '<div class="empty" style="padding:14px">No one has applied through your link yet.</div>') + '</div>';
            }
            if (!d.canCreate.length) { h += '<div class="none">Your level cannot add people. Ask your agent or the office to add a login for you.</div>'; }
            h += '<div class="tbl">';
            if (this.mode === 'tree') {
                h += '<div class="tree">' + this.tree() + '</div>';
            } else if (!d.team.length) {
                h += '<div class="empty">Nobody has been added yet.</div>';
            } else {
                h += '<table><thead><tr><th>Name</th><th>Level</th><th>Username</th><th>Login page</th><th>Agent</th>' + (d.level === 'Super Admin' ? '<th>Reports to</th>' : '') + '<th>Status</th><th></th></tr></thead><tbody>' + d.team.map(function (u) {
                    return '<tr><td><div class="nmc">' + self.logoOf(u) + '<span><b>' + self.esc(self.nm(u.name)) + '</b><br><small>' + self.esc(u.email) + '</small></span></div></td><td><span class="pill ' + u.level.replace(' ', '-') + '">' + self.esc(u.level) + '</span></td><td>' + self.esc(u.userName) + '</td><td class="lg">' + self.loginCell(u) + '</td><td>' + self.esc(u.agent) + '</td>' + (d.level === 'Super Admin' ? '<td>' + self.esc(u.reportsTo) + '</td>' : '') +
                        '<td class="' + (u.active ? 'on' : 'off') + '">' + (u.active ? 'ACTIVE' : 'STOPPED') + '</td><td class="act"><button data-act="toggle" data-id="' + u.id + '" data-on="' + (u.active ? 1 : 0) + '">' + (u.active ? 'Stop' : 'Start') + '</button><button data-act="pass" data-id="' + u.id + '">New password</button>' + (d.canCreate.length ? '<button data-act="level" data-id="' + u.id + '">Change level</button>' : '') + (u.level === 'Office Staff' && (d.level === 'Super Admin' || d.level === 'Sub Admin') ? '<button data-act="deptrights" data-id="' + u.id + '">Department rights</button>' : '') + (d.level === 'Super Admin' ? '<button data-act="perm" data-id="' + u.id + '" data-n="' + self.esc(u.name) + '">Permissions</button>' : '') + '<button class="del" data-act="del" data-id="' + u.id + '" data-n="' + self.esc(u.name) + '">Delete</button></td></tr>';
                }).join('') + '</tbody></table>';
            }
            h += '</div></div>';
            this.$el.html(h);
            this.$el.find('[data-app]').on('click', function () { self.appAct($(this).attr('data-app'), $(this).attr('data-id')); });
            this.$el.find('[data-mode]').on('click', function () { self.mode = $(this).attr('data-mode'); self.draw(); });
            this.$el.find('[data-vs]').on('click', function () { self.voucherSettings(); });
            this.$el.find('[data-add]').on('click', function () { self.form($(this).attr('data-add')); });
            this.$el.find('[data-copylink]').on('click', function () { var i = $(this).closest('div').find('input')[0]; try { navigator.clipboard.writeText(i.value); Espo.Ui.success('Link copied'); } catch (e) { i.select(); document.execCommand('copy'); Espo.Ui.success('Link copied'); } });
            this.$el.find('[data-act]').on('click', function () {
                var id = $(this).attr('data-id');
                var act = $(this).attr('data-act');
                if (act === 'deptrights') { /* HKRIGHTSBTN227 */ Backbone.history.navigate('#CPackageBooking/rights', {trigger: true}); } else if (act === 'toggle') { self.toggle(id, $(this).attr('data-on') !== '1'); } else if (act === 'level') { self.levelForm(id); } else if (act === 'perm') { self.perm(id, $(this).attr('data-n')); } else if (act === 'del') { self.remove(id, $(this).attr('data-n')); } else { self.pass(id); }
            });
        },


        /* HKSUBAPP220: a Sub Admin approves or rejects the applications that came through his own link */
        appAct: function (act, id) {
            var self = this, esc = function (x) { return String(x || '').replace(/[&<>]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]; }); };
            if (act === 'reject') {
                Espo.Ui.confirm('Reject this application?', {confirmText: 'Reject', cancelText: 'Cancel'}, function () {
                    Espo.Ajax.postRequest('AgentApply/Reject', {leadId: id}).then(function () { Espo.Ui.success('Rejected'); self.load ? self.load() : self.reRender(); });
                });
                return;
            }
            Espo.Ui.notify('Creating account...');
            Espo.Ajax.postRequest('AgentApply/Approve', {leadId: id}).then(function (r) {
                Espo.Ui.notify(false);
                var wa = (r.phone || '').replace(/\D/g, '').replace(/^00/, ''); if (/^0/.test(wa)) { wa = '92' + wa.replace(/^0+/, ''); } else if (/^3\d{9}$/.test(wa)) { wa = '92' + wa; }
                var html = '<div style="font-size:14px"><p><b>Agent approved.</b> The agent is now in your team. Send the login below.</p><textarea class="hk-nocaps" readonly rows="11" style="width:100%;font-size:13px;padding:10px;text-transform:none!important;border:1px solid #cbd5e1;border-radius:8px">' + esc(r.message) + '</textarea></div>';
                var b = [{name: 'copy', label: 'Copy message', style: 'primary', onClick: function () { try { navigator.clipboard.writeText(r.message); Espo.Ui.success('Copied'); } catch (e) { Espo.Ui.warning('Select the text and copy it'); } }}];
                if (wa) { b.push({name: 'wa', label: 'Send on WhatsApp', onClick: function () { window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(r.message), '_blank'); }}); }
                b.push({name: 'close', label: 'Close'});
                self.createView('hkApproved', 'views/modal', {headerText: 'Agent approved', templateContent: html, buttonList: b}, function (v) { v.render(); v.once('remove', function () { self.load ? self.load() : self.reRender(); }); });
            });
        },

        loginCell: function (u) {
            /* HKLINK87: agents sign in at crm.nebrasumrah.com/portal, office staff and Sub Admins at crm.nebrasumrah.com, the administrator at nebrasumrah.com */
            var lv = u.level, portal = lv === 'Agent' || lv === 'Sub Agent', admin = lv === 'Super Admin',
                url = portal ? 'https://crm.nebrasumrah.com/portal/' : (admin ? 'https://nebrasumrah.com/?staff=1' : 'https://crm.nebrasumrah.com/?staff=1'),
                lab = portal ? 'Agent portal' : (admin ? 'Admin CRM' : 'Staff CRM');
            return '<b style="font-size:12px;color:#0b2a5b">' + lab + '</b><br><a href="' + url + '" target="_blank" style="font-size:11px;white-space:nowrap!important;word-break:normal!important;display:inline-block">' + this.esc(url.replace(/^https?:\/\//, '')) + '</a>';
        },

        node: function (u, kids) {
            var n = kids.length;
            return '<li><div class="nd ' + u.level.replace(' ', '-') + (u.active === false ? ' off' : '') + '"><i class="fas ' + ({'Sub Admin': 'fa-user-cog', 'Agent': 'fa-user-tie', 'Sub Agent': 'fa-user'}[u.level] || 'fa-user') + '"></i><div><b>' + this.esc(u.agent || this.nm(u.name)) + '</b><small>' + this.esc(u.level) + (u.agent ? ' &middot; ' + this.esc(this.nm(u.name)) : '') + (u.active === false ? ' &middot; STOPPED' : '') + '</small></div>' + (n ? '<span class="cnt">' + n + '</span>' : '') + '</div>' + this.kids(kids) + '</li>';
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
            var opts = d.canCreate.filter(function (l) { return l !== u.level; });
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

        /* Voucher Settings (Super Admin only): times, contact lines and wording printed on every voucher */
        voucherSettings: function () {
            var self = this;
            Espo.Ajax.getRequest('HkPerm/Voucher').then(function (d) {
                var old = document.getElementById('hk-vs-box'); if (old) { old.remove(); }
                var prevOv = document.body.style.overflow; document.body.style.overflow = 'hidden';
                var F = [['checkInTime', 'Check-in time', 'e.g. 4:00 PM'], ['checkOutTime', 'Check-out time', 'e.g. 12:00 PM'],
                    ['supportMakkah', 'Makkah support number', 'e.g. +966 5X XXX XXXX'], ['supportMadinah', 'Madinah support number', 'e.g. +966 5X XXX XXXX'], ['supportTransport', 'Transport support number', 'e.g. +966 5X XXX XXXX'], ['email', 'Email', ''], ['website', 'Website', ''],
                    ['office', 'Office address', 'shown as OUR OFFICE'], ['blessing', 'Blessing line', ''], ['closing', 'Closing line', '']];
                var el = document.createElement('div'); el.id = 'hk-vs-box';
                el.style.cssText = 'position:fixed;inset:0;z-index:20000;background:rgba(7,29,66,.55);display:flex;align-items:center;justify-content:center;padding:16px';
                el.innerHTML = '<style>#hk-vs-box .bx{background:#fff;border:2px solid #d9b25f;border-radius:14px;width:620px;max-width:96vw;max-height:92vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.35);color:#0b2a5b}' +
                    '#hk-vs-box .hd{background:linear-gradient(135deg,#0b2a5b,#071d44);color:#f3d98b;padding:13px 18px;border-bottom:3px solid #d9b25f}#hk-vs-box .hd b{font-size:15px;letter-spacing:.4px;display:block}#hk-vs-box .hd small{color:#9fb3d6;font-size:12px}' +
                    '#hk-vs-box .bd{overflow:auto;padding:14px 18px;display:grid;grid-template-columns:1fr 1fr;gap:10px 14px}#hk-vs-box .bd .w{grid-column:1/-1}' +
                    '#hk-vs-box label{display:block;font-size:11px;letter-spacing:.08em;font-weight:700;color:#a8793a;margin:0 0 3px;text-transform:uppercase}#hk-vs-box input{width:100%;box-sizing:border-box;border:1px solid #e2c87f;border-radius:8px;padding:8px 10px;font-size:13px;color:#0b2a5b;background:#fff}#hk-vs-box input:focus{outline:2px solid #e7c873}' +
                    '#hk-vs-box .ft{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:11px 18px;border-top:1px solid #efe3c3;background:#fff8e8}#hk-vs-box .ft small{color:#6b7b99}' +
                    '#hk-vs-box .ft button{border-radius:999px;padding:8px 22px;font-weight:700;cursor:pointer;border:1px solid #cdd6e6;background:#fff;color:#0b2a5b}#hk-vs-box .ft button.ok{background:linear-gradient(135deg,#f6e0a0,#d2a948);border:0}' +
                    '@media(max-width:560px){#hk-vs-box .bd{grid-template-columns:1fr}}</style>' +
                    '<div class="bx"><div class="hd"><b>VOUCHER SETTINGS</b><small>Printed on every voucher. Changes apply to all vouchers as soon as you save.</small></div><div class="bd">' +
                    F.map(function (f, i) { return '<div class="' + (i >= 7 ? 'w' : '') + '"><label>' + f[1] + '</label><input data-k="' + f[0] + '" maxlength="200" placeholder="' + f[2] + '" value="' + self.esc(d[f[0]] || '') + '"></div>'; }).join('') +
                    '</div><div class="ft"><small>Check-in and check-out are required.</small><div style="display:flex;gap:10px"><button type="button" class="no">Cancel</button><button type="button" class="ok">Save</button></div></div></div>';
                document.body.appendChild(el);
                var $el = $(el);
                function close() { document.body.style.overflow = prevOv; $(document).off('keydown.hkvs'); el.remove(); }
                $el.on('mousedown', function (e) { if (e.target === el) { close(); } });
                $(document).on('keydown.hkvs', function (e) { if (e.key === 'Escape') { close(); } });
                $el.find('.no').on('click', close);
                $el.find('.ok').on('click', function () {
                    var data = {}; $el.find('input').each(function () { data[$(this).attr('data-k')] = $(this).val(); });
                    if (!String(data.checkInTime).trim() || !String(data.checkOutTime).trim()) { Espo.Ui.error('Check-in and check-out time are required.'); return; }
                    var b = $(this); b.prop('disabled', true).text('Saving...');
                    Espo.Ajax.postRequest('HkPerm/VoucherSave', data).then(function () { close(); Espo.Ui.success('Voucher settings saved.'); }, function (xhr) {
                        b.prop('disabled', false).text('Save');
                        Espo.Ui.error((xhr && xhr.getResponseHeader && xhr.getResponseHeader('X-Status-Reason')) || 'Could not save.');
                        if (xhr) { xhr.errorIsHandled = true; }
                    });
                });
            }, function (xhr) {
                Espo.Ui.error((xhr && xhr.getResponseHeader && xhr.getResponseHeader('X-Status-Reason')) || 'Could not open voucher settings.');
                if (xhr) { xhr.errorIsHandled = true; }
            });
        },

        /* HKP28 voucher option inside the Permissions box: an agent's vouchers are Draft only unless this is ticked (saved at once) */
        hkVp: function ($el, uid) {
            Espo.Ajax.getRequest('User/' + uid).then(function (u) { /* HKP29: portal users hold their company in accountsIds */
                var acc = (u && (u.accountId || (u.accountsIds || [])[0])) || '';
                if (!acc) { return; }
                return Espo.Ajax.getRequest('CTravelAgent', {maxSize: 1, select: 'portalVoucherPending', where: [{type: 'equals', attribute: 'accountId', value: acc}]}).then(function (r) {
                    var a = r && r.list && r.list[0];
                    if (!a) { return; }
                    var box = $('<div style="padding:10px 18px;border-top:1px solid #efe3c3;background:#fff"><label style="display:flex;align-items:flex-start;gap:10px;margin:0;cursor:pointer"><input type="checkbox" style="width:17px;height:17px;accent-color:#d2a948;margin-top:2px;flex:none"><span><b style="display:block;color:#0b2a5b;font-size:13px">VOUCHERS: THIS AGENT MAY SEND A VOUCHER AS PENDING</b><small style="color:#6b7b99">Off: the agent can only save vouchers as Draft. Approving is always done by the office. This option is saved as soon as you tick it.</small></span></label></div>');
                    $el.find('.ft').before(box);
                    var cb = box.find('input').prop('checked', !!a.portalVoucherPending);
                    cb.on('change', function () {
                        var on = this.checked;
                        Espo.Ajax.putRequest('CTravelAgent/' + a.id, {portalVoucherPending: on}).then(function () {
                            Espo.Ui.success(on ? 'This agent can now send vouchers as Pending.' : 'This agent\'s vouchers are Draft only.');
                        }, function (x) {
                            cb.prop('checked', !on);
                            Espo.Ui.error((x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'Could not save this option.');
                            if (x) { x.errorIsHandled = true; }
                        });
                    });
                });
            }).catch(function (x) { if (x) { x.errorIsHandled = true; } });
        },

        /* Permissions (Super Admin only): tick which menu items a person can use */
        perm: function (id, name) {
            var self = this;
            Espo.Ajax.getRequest('HkPerm/Tree', {id: id}).then(function (d) {
                var old = document.getElementById('hk-perm-box'); if (old) { old.remove(); }
                var prevOv = document.body.style.overflow; document.body.style.overflow = 'hidden';
                var n = 0;
                function draw(nodes, depth) {
                    return nodes.map(function (x) {
                        if (x.group) {
                            return '<div class="hkp-g"><label class="hkp-gh"><input type="checkbox" class="hkp-ga"><b>' + self.esc(x.label) + '</b><span class="hkp-c"></span></label><div class="hkp-k">' + draw(x.kids, depth + 1) + '</div></div>';
                        }
                        n++;
                        return '<label class="hkp-r' + (x.locked ? ' lckd' : '') + '"' + (x.locked ? ' title="This person\'s role cannot open this screen. Tick it and Save to give access."' : '') + '><input type="checkbox" class="hkp-i" data-key="' + self.esc(x.key) + '"' + (x.on ? ' checked' : '') + '><span>' + self.esc(x.label) + '</span>' + (x.locked ? '<em style="margin-left:auto;font-style:normal;font-size:11px;color:#a8793a">&#128274; NO ACCESS</em>' : '') + '</label>';
                    }).join('');
                }
                var el = document.createElement('div');
                el.id = 'hk-perm-box';
                el.style.cssText = 'position:fixed;inset:0;z-index:20000;background:rgba(7,29,66,.55);display:flex;align-items:center;justify-content:center;padding:16px';
                el.innerHTML = '<style>#hk-perm-box .bx{background:#fff;border:2px solid #d9b25f;border-radius:14px;width:760px;max-width:96vw;max-height:92vh;display:flex;flex-direction:column;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.35);color:#0b2a5b}' +
                    '#hk-perm-box .hd{background:linear-gradient(135deg,#0b2a5b,#071d44);color:#f3d98b;padding:13px 18px;border-bottom:3px solid #d9b25f}#hk-perm-box .hd b{font-size:15px;letter-spacing:.4px;display:block}#hk-perm-box .hd small{color:#9fb3d6;font-size:12px}' +
                    '#hk-perm-box .lk{background:#fff8e8;border-bottom:1px solid #efe3c3;padding:8px 18px;font-size:12px;color:#a8793a;font-weight:600}' +
                    '#hk-perm-box .tl{display:flex;gap:8px;padding:8px 18px;border-bottom:1px solid #efe3c3}#hk-perm-box .tl button{border:1px solid #e2c87f;background:#fff;color:#0b2a5b;border-radius:999px;padding:4px 14px;font-weight:700;font-size:12px;cursor:pointer}#hk-perm-box .tl button:hover{background:#fdf3d3}' +
                    '#hk-perm-box .bd{overflow:auto;padding:10px 18px;columns:2;column-gap:22px;flex:1}#hk-perm-box .hkp-g{break-inside:avoid;margin:0 0 12px;border:1px solid #efe3c3;border-radius:10px;overflow:hidden}' +
                    '#hk-perm-box .hkp-gh{display:flex;align-items:center;gap:8px;margin:0;padding:7px 10px;background:#fff8e8;cursor:pointer;font-size:12px;letter-spacing:.04em;color:#a8793a}#hk-perm-box .hkp-gh b{flex:1;color:#0b2a5b}#hk-perm-box .hkp-c{font-weight:400;color:#6b7b99;font-size:11px}' +
                    '#hk-perm-box .hkp-r{display:flex;align-items:center;gap:8px;margin:0;padding:5px 10px 5px 14px;cursor:pointer;font-weight:600;font-size:13px;color:#0b2a5b}#hk-perm-box .hkp-r:hover{background:#fdf3d3}#hk-perm-box .hkp-r.off span{color:#9fb3d6;font-weight:400}' +
                    '#hk-perm-box input[type=checkbox]{width:17px;height:17px;accent-color:#d2a948;margin:0;flex:none}' +
                    '#hk-perm-box .ft{display:flex;gap:10px;align-items:center;justify-content:space-between;padding:11px 18px;border-top:1px solid #efe3c3;background:#fff8e8}#hk-perm-box .ft small{color:#6b7b99}' +
                    '#hk-perm-box .ft button{border-radius:999px;padding:8px 22px;font-weight:700;cursor:pointer;border:1px solid #cdd6e6;background:#fff;color:#0b2a5b}#hk-perm-box .ft button.ok{background:linear-gradient(135deg,#f6e0a0,#d2a948);border:0;color:#0b2a5b}' +
                    '@media(max-width:640px){#hk-perm-box .bd{columns:1}}</style>' +
                    '<div class="bx"><div class="hd"><b>PERMISSIONS &mdash; ' + self.esc(String(name || d.name).toUpperCase()) + '</b><small>Tick what this person can open. Ticking a screen also gives this person access to it. Nothing changes until you press Save.</small></div>' +
                    '<div class="lk">&#128274; NO ACCESS = the role of this person cannot open that screen yet. Tick it and Save to give access to this person only. Records: everyone still sees only their own records.</div>' +
                    '<div class="tl"><button type="button" data-t="all">Tick all</button><button type="button" data-t="none">Untick all</button><button type="button" data-t="reset">Standard menu</button></div>' +
                    '<div class="bd">' + draw(d.tree, 0) + '</div>' +
                    '<div class="ft"><small class="cnt"></small><div style="display:flex;gap:10px"><button type="button" class="no">Cancel</button><button type="button" class="ok">Save</button></div></div></div>';
                document.body.appendChild(el);
                var $el = $(el);
                self.hkVp($el, id);
                function sync() {
                    $el.find('.hkp-g').each(function () {
                        var all = $(this).find('.hkp-i'), on = all.filter(':checked').length;
                        $(this).find('.hkp-ga').prop('checked', on === all.length && on > 0).prop('indeterminate', on > 0 && on < all.length);
                        $(this).find('.hkp-c').first().text(on + ' of ' + all.length);
                    });
                    $el.find('.hkp-r').each(function () { $(this).toggleClass('off', !$(this).find('input').prop('checked')); });
                    $el.find('.cnt').text($el.find('.hkp-i:checked').length + ' of ' + $el.find('.hkp-i').length + ' items on');
                }
                function close() { document.body.style.overflow = prevOv; $(document).off('keydown.hkperm'); el.remove(); }
                $el.on('change', '.hkp-i', sync);
                $el.on('change', '.hkp-ga', function () { $(this).closest('.hkp-g').find('.hkp-i').prop('checked', this.checked); sync(); });
                $el.on('click', '[data-t]', function () {
                    var t = $(this).attr('data-t');
                    if (t === 'reset') {
                        Espo.Ajax.postRequest('HkPerm/Reset', {id: id}).then(function () { close(); Espo.Ui.success('Back to the standard menu.'); });
                    } else { $el.find('.hkp-i').prop('checked', t === 'all'); sync(); }
                });
                $el.on('mousedown', function (e) { if (e.target === el) { close(); } });
                $(document).on('keydown.hkperm', function (e) { if (e.key === 'Escape') { close(); } });
                $el.find('.no').on('click', close);
                $el.find('.ok').on('click', function () {
                    var keys = $el.find('.hkp-i:checked').map(function () { return $(this).attr('data-key'); }).get();
                    var b = $(this); b.prop('disabled', true).text('Saving...');
                    Espo.Ajax.postRequest('HkPerm/Save', {id: id, keys: keys}).then(function () { close(); Espo.Ui.success('Permissions saved. Ticked screens now open for this person. They see the new menu next time the page loads.'); }, function (xhr) {
                        b.prop('disabled', false).text('Save');
                        Espo.Ui.error((xhr && xhr.getResponseHeader && xhr.getResponseHeader('X-Status-Reason')) || 'Could not save.');
                        if (xhr) { xhr.errorIsHandled = true; }
                    });
                });
                sync();
            }, function (xhr) {
                Espo.Ui.error((xhr && xhr.getResponseHeader && xhr.getResponseHeader('X-Status-Reason')) || 'Could not open permissions.');
                if (xhr) { xhr.errorIsHandled = true; }
            });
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
