/* Lead screen: Approve as Agent / Reject for website agent registrations. */
define('custom:views/lead/detail', ['views/detail'], function (Dep) {

    return Dep.extend({

        setup: function () {
            Dep.prototype.setup.call(this);

            var self = this;
            var web = function () { return String(self.model.get('description') || '').indexOf('AGENT REGISTRATION') === 0 /* HKP30: only real agent sign-ups can be approved */ && self.model.get('source') === 'Web Site' && self.model.get('status') !== 'Converted' && self.model.get('status') !== 'Dead'; };

            if (!this.getUser().isAdmin()) { return; }

            this.addMenuItem('buttons', {
                name: 'approveAgent',
                label: 'Approve as Agent',
                style: 'success',
                action: 'approveAgent',
                hidden: !web()
            });
            this.addMenuItem('buttons', {
                name: 'rejectAgent',
                label: 'Reject',
                style: 'danger',
                action: 'rejectAgent',
                hidden: !web()
            });

            this.addMenuItem('buttons', {
                name: 'leadLogin',
                label: 'Login Details',
                style: 'primary',
                action: 'leadLogin',
                hidden: this.model.get('status') !== 'Converted'
            });

            this.listenTo(this.model, 'sync change:status', function () {
                if (this.model.get('status') === 'Converted') { this.showHeaderActionItem('leadLogin'); } else { this.hideHeaderActionItem('leadLogin'); }
                if (web()) { this.showHeaderActionItem('approveAgent'); this.showHeaderActionItem('rejectAgent'); }
                else { this.hideHeaderActionItem('approveAgent'); this.hideHeaderActionItem('rejectAgent'); }
            });
        },

        actionApproveAgent: function () {
            var self = this, esc = function (x) { return String(x || '').replace(/[&<>"]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]; }); };
            Espo.Ui.notify('Please wait...');
            Espo.Ajax.getRequest('AgentApply/Owners', {leadId: self.model.id}).then(function (o) {
                Espo.Ui.notify(false);
                var opts = (o.owners || []).map(function (u) { return '<option value="' + esc(u.id) + '"' + (u.id === o.default ? ' selected' : '') + '>' + esc(u.name) + (u.level !== 'Admin' ? ' (' + esc(u.level.toUpperCase()) + ')' : '') + '</option>'; }).join('');
                var html = '<div style="font-size:14px"><p>Create the login for <b>' + esc(self.model.get('accountName') || 'this agency') + '</b>.</p>' +
                    '<p style="margin:0 0 4px;font-size:11px;font-weight:800;letter-spacing:.6px;color:#6b7b99">CAME FROM</p><p style="margin:0 0 10px;font-weight:700">' + esc(o.came || 'WEBSITE (NO LINK)') + '</p>' +
                    '<p style="margin:0 0 4px;font-size:11px;font-weight:800;letter-spacing:.6px;color:#6b7b99">GOES UNDER</p><select class="form-control hk-nocaps" id="hk-owner">' + opts + '</select>' +
                    '<p style="margin:10px 0 0;font-size:12px;color:#5f7391">Under an Agent, the person is created as a SUB AGENT of that agent. Under the admin or a Sub Admin, a new AGENT company is created.</p></div>';
                self.createView('hkOwnerPick', 'views/modal', {
                    headerText: 'Approve agent application',
                    templateContent: html,
                    buttonList: [{name: 'ok', label: 'Approve', style: 'success', onClick: function (dialog) {
                        var pid = (document.getElementById('hk-owner') || {}).value || '';
                        dialog.close();
                        self.doApprove(pid);
                    }}, {name: 'cancel', label: 'Cancel'}]
                }, function (v) { v.render(); });
            }, function () { Espo.Ui.notify(false); });
        },

        doApprove: function (parentId) {
            var self = this;
            {
                Espo.Ui.notify('Creating account...');
                Espo.Ajax.postRequest('AgentApply/Approve', {leadId: self.model.id, parentId: parentId}).then(function (r) {
                    Espo.Ui.notify(false);
                    self.model.fetch();
                    var esc = function (x) { return String(x || '').replace(/[&<>]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]; }); };
                    var wa = (r.phone || '').replace(/\D/g, '').replace(/^00/, ''); if (/^0/.test(wa)) { wa = '92' + wa.replace(/^0+/, ''); } else if (/^3\d{9}$/.test(wa)) { wa = '92' + wa; }
                    var html = '<div style="font-size:14px"><p><b>Account created.</b> ' + (r.underSubAdmin ? 'Placed under ' + esc(r.underName || 'the chosen owner') + ' in their My Team' + (r.level === 'Sub Agent' ? ' as a Sub Agent.' : '.') : 'Placed under you in My Team.') + '</p>' +
                        '<p>' + (r.mailed ? 'The login was also sent by e-mail.' : 'Nothing was e-mailed (no mail server is set up yet). Copy the message below and send it yourself.') + '</p>' +
                        '<textarea class="hk-nocaps" readonly rows="11" style="width:100%;font-family:inherit;font-size:13px;padding:10px;text-transform:none!important;border:1px solid #cbd5e1;border-radius:8px">' + esc(r.message) + '</textarea></div>';
                    var buttons = [{name: 'copy', label: 'Copy message', style: 'primary', onClick: function () {
                        try { navigator.clipboard.writeText(r.message); Espo.Ui.success('Copied'); } catch (e) { Espo.Ui.warning('Select the text and copy it'); }
                    }}];
                    if (wa) {
                        buttons.push({name: 'wa', html: '<svg viewBox="0 0 24 24" width="20" height="20" style="vertical-align:-4px;margin-right:7px" fill="#fff"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>WhatsApp', style: 'success', onClick: function () { window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(r.message), '_blank'); }});
                    }
                    (function(){if(!document.getElementById('hk-wa-css')){var st=document.createElement('style');st.id='hk-wa-css';st.textContent='.modal-footer .btn[data-name=wa],.modal-dialog .btn[data-name=wa],.btn[data-name=wa]{background:#25D366!important;border-color:#25D366!important;color:#fff!important;font-weight:700}.btn[data-name=wa]:hover{background:#1ebe5a!important;border-color:#1ebe5a!important}';document.head.appendChild(st);}})();
                    buttons.push({name: 'close', label: 'Close'});
                    self.createView('hkApproved', 'views/modal', {
                        headerText: 'Agent approved',
                        templateContent: html,
                        buttonList: buttons
                    }, function (v) { v.render(); });
                }, function () { Espo.Ui.notify(false); });
            }
        },

        actionLeadLogin: function () {
            var self = this;
            var acc = this.model.get('createdAccountId');
            if (!acc) { Espo.Ui.warning('No agent account is linked to this application.'); return; }
            Espo.Ajax.getRequest('CTravelAgent', {maxSize: 1, where: [{type: 'equals', attribute: 'accountId', value: acc}]}).then(function (res) {
                var a = (res.list || [])[0];
                if (!a) { Espo.Ui.warning('The agent record was not found.'); return; }
                Espo.Ui.confirm('The old password cannot be shown again. This gives the agent a NEW temporary password (the old one stops working). Continue?', {confirmText: 'Show login details', cancelText: 'Cancel'}, function () {
                    Espo.Ui.notify('Please wait...');
                    Espo.Ajax.postRequest('AgentApply/Credentials', {agentId: a.id}).then(function (r) {
                        Espo.Ui.notify(false);
                        var esc = function (x) { return String(x || '').replace(/[&<>]/g, function (c) { return {'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]; }); };
                    var wa = (r.phone || '').replace(/\D/g, '').replace(/^00/, ''); if (/^0/.test(wa)) { wa = '92' + wa.replace(/^0+/, ''); } else if (/^3\d{9}$/.test(wa)) { wa = '92' + wa; }
                    var html = '<div style="font-size:14px"><p><b>New temporary password issued.</b> The previous password no longer works.</p>' +
                        '<p>' + (r.mailed ? 'The login was also sent by e-mail.' : 'Nothing was e-mailed (no mail server is set up yet). Copy the message below and send it yourself.') + '</p>' +
                        '<textarea class="hk-nocaps" readonly rows="11" style="width:100%;font-family:inherit;font-size:13px;padding:10px;text-transform:none!important;border:1px solid #cbd5e1;border-radius:8px">' + esc(r.message) + '</textarea></div>';
                    var buttons = [{name: 'copy', label: 'Copy message', style: 'primary', onClick: function () {
                        try { navigator.clipboard.writeText(r.message); Espo.Ui.success('Copied'); } catch (e) { Espo.Ui.warning('Select the text and copy it'); }
                    }}];
                    if (wa) {
                        buttons.push({name: 'wa', html: '<svg viewBox="0 0 24 24" width="20" height="20" style="vertical-align:-4px;margin-right:7px" fill="#fff"><path d="M17.472 14.382c-.297-.149-1.758-.867-2.03-.967-.273-.099-.471-.148-.67.15-.197.297-.767.966-.94 1.164-.173.199-.347.223-.644.075-.297-.15-1.255-.463-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.298-.347.446-.52.149-.174.198-.298.298-.497.099-.198.05-.371-.025-.52-.075-.149-.669-1.612-.916-2.207-.242-.579-.487-.5-.669-.51-.173-.008-.371-.01-.57-.01-.198 0-.52.074-.792.372-.272.297-1.04 1.016-1.04 2.479 0 1.462 1.065 2.875 1.213 3.074.149.198 2.096 3.2 5.077 4.487.709.306 1.262.489 1.694.625.712.227 1.36.195 1.871.118.571-.085 1.758-.719 2.006-1.413.248-.694.248-1.289.173-1.413-.074-.124-.272-.198-.57-.347m-5.421 7.403h-.004a9.87 9.87 0 01-5.031-1.378l-.361-.214-3.741.982.998-3.648-.235-.374a9.86 9.86 0 01-1.51-5.26c.001-5.45 4.436-9.884 9.888-9.884 2.64 0 5.122 1.03 6.988 2.898a9.825 9.825 0 012.893 6.994c-.003 5.45-4.437 9.884-9.885 9.884m8.413-18.297A11.815 11.815 0 0012.05 0C5.495 0 .16 5.335.157 11.892c0 2.096.547 4.142 1.588 5.945L.057 24l6.305-1.654a11.882 11.882 0 005.683 1.448h.005c6.554 0 11.89-5.335 11.893-11.893a11.821 11.821 0 00-3.48-8.413Z"/></svg>WhatsApp', style: 'success', onClick: function () { window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(r.message), '_blank'); }});
                    }
                    (function(){if(!document.getElementById('hk-wa-css')){var st=document.createElement('style');st.id='hk-wa-css';st.textContent='.modal-footer .btn[data-name=wa],.modal-dialog .btn[data-name=wa],.btn[data-name=wa]{background:#25D366!important;border-color:#25D366!important;color:#fff!important;font-weight:700}.btn[data-name=wa]:hover{background:#1ebe5a!important;border-color:#1ebe5a!important}';document.head.appendChild(st);}})();
                    buttons.push({name: 'close', label: 'Close'});
                    self.createView('hkApproved', 'views/modal', {
                        headerText: 'Agent login details',
                        templateContent: html,
                        buttonList: buttons
                    }, function (v) { v.render(); });
                }, function () { Espo.Ui.notify(false); });
                });
            });
        },

        actionRejectAgent: function () {
            var self = this;
            Espo.Ui.confirm('Reject this application? It will be marked Dead.', {confirmText: 'Reject', cancelText: 'Cancel'}, function () {
                Espo.Ajax.postRequest('AgentApply/Reject', {leadId: self.model.id}).then(function () {
                    Espo.Ui.success('Rejected');
                    self.model.fetch();
                });
            });
        }
    });
});
