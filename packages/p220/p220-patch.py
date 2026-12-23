import sys
which,p=sys.argv[1],sys.argv[2]; s=open(p).read()
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',which,a[:70].replace('\n',' '),s.count(a)); sys.exit(1)
    s=s.replace(a,b)
if 'HKSUBAPP220' in s: print(which,': already'); sys.exit(0)
if which=='apply':
    rep("""        if (!$this->user->isAdmin()) {
            throw new Forbidden('Only the admin can approve agent applications.');
        }
        $b = $request->getParsedBody();""","""        $b = $request->getParsedBody();""")
    rep("""            throw new BadRequest('Application not found.');
        }

        return $lead;
    }
""","""            throw new BadRequest('Application not found.');
        }

        /* HKSUBAPP220: the admin for every application; a Sub Admin only for the ones that came through his own link */
        if (!$this->user->isAdmin() && !($this->subAdminOwns($lead))) {
            throw new Forbidden('You can approve only the applications that came through your own link.');
        }

        return $lead;
    }

    private function subAdminOwns(\\Espo\\ORM\\Entity $lead): bool
    {
        return \\Espo\\Custom\\Classes\\HotelKurki\\Approval\\Rules::levelOf($this->user) === 'Sub Admin'
            && trim(self::line((string) $lead->get('description'), 'Referral owner')) === $this->user->getId();
    }

    /** a Sub Admin's approval or rejection is told to the admin and written to the change log */
    private function audit(\\Espo\\ORM\\Entity $lead, string $what): void
    {
        if ($this->user->isAdmin()) {
            return;
        }

        $who = (string) ($this->user->get('name') ?: $this->user->get('userName'));
        $ag = strtoupper((string) $lead->get('accountName'));

        try {
            $this->em->createEntity('CChangeLog', ['name' => 'Agent application ' . $ag . ' - ' . $what, 'actor' => $who, 'actorId' => $this->user->getId(), 'level' => 'Sub Admin',
                'action' => 'Updated', 'targetType' => 'Agent application', 'targetId' => $lead->getId(), 'targetName' => $ag, 'details' => $who . ' ' . $what . ' the application of ' . $ag, 'changes' => '[]']);
        } catch (\\Throwable $x) {
        }

        $this->notify($this->adminIds(), strtoupper($who) . ' ' . strtoupper($what) . ' THE APPLICATION OF ' . $ag . '.');
    }
""")
    rep("""        $lead->set('status', 'Dead');
        $this->em->saveEntity($lead);
""","""        $lead->set('status', 'Dead');
        $this->em->saveEntity($lead);
        $this->audit($lead, 'rejected');
""")
    rep("""        if ($pick !== '' && $pick !== $this->user->getId()) {""","""        if (!$this->user->isAdmin()) {
            $pick = $this->user->getId(); /* a Sub Admin's approval always lands in his own team */
        }

        if ($pick !== '' && $pick !== $this->user->getId()) {""")
    rep("""        if ($own) {
            $parent = $own->getId();
        }
""","""        if ($own) {
            $parent = $own->getId();
        }

        if (!$this->user->isAdmin()) {
            $own = null;
            $parent = $this->user->getId();
        }
""")
    rep("""        $this->em->saveEntity($lead);

        if ($own) {""","""        $this->em->saveEntity($lead);
        $this->audit($lead, 'approved');

        if ($own) {""")
if which=='team':
    rep("""'status' => $st === 'Converted' ? 'APPROVED' : ($st === 'Dead' ? 'REJECTED' : 'WAITING FOR ADMIN'), 'at'""","""'id' => $l->getId(), 'canAct' => $lv === 'Sub Admin' && $st !== 'Converted' && $st !== 'Dead', 'status' => $st === 'Converted' ? 'APPROVED' : ($st === 'Dead' ? 'REJECTED' : ($lv === 'Sub Admin' ? 'WAITING FOR YOU' : 'WAITING FOR ADMIN')), 'at'""")
    s=s.replace('private function applications(): array','/* HKSUBAPP220 */\n    private function applications(): array',1)
if which=='apply': s=s.replace('private function subAdminOwns','/* HKSUBAPP220 */\n    private function subAdminOwns',1) if 'HKSUBAPP220' not in s else s
if which=='js':
    rep("""<th>Status</th></tr></thead><tbody>' + d.apps.map(""","""<th>Status</th>' + (d.level === 'Sub Admin' ? '<th></th>' : '') + '</tr></thead><tbody>' + d.apps.map(""")
    rep("""'</td><td>' + self.esc(a.status) + '</td></tr>'; }).join('')""","""'</td><td>' + self.esc(a.status) + '</td>' + (d.level === 'Sub Admin' ? '<td class="act">' + (a.canAct ? '<button data-app="approve" data-id="' + a.id + '">Approve</button><button data-app="reject" data-id="' + a.id + '">Reject</button>' : '') + '</td>' : '') + '</tr>'; }).join('')""")
    rep("""'. The admin approves, then they appear in your team.</div></div>';""","""(d.level === 'Sub Admin' ? '. You approve them here and they appear in your team. The admin sees every approval.' : '. The admin approves, then they appear in your team.') + '</div></div>';""")
    rep("""            this.$el.find('[data-mode]').on('click',""","""            this.$el.find('[data-app]').on('click', function () { self.appAct($(this).attr('data-app'), $(this).attr('data-id')); });
            this.$el.find('[data-mode]').on('click',""")
    rep("""        loginCell: function (u) {""","""        /* HKSUBAPP220: a Sub Admin approves or rejects the applications that came through his own link */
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
                var wa = (r.phone || '').replace(/\\D/g, '').replace(/^00/, ''); if (/^0/.test(wa)) { wa = '92' + wa.replace(/^0+/, ''); } else if (/^3\\d{9}$/.test(wa)) { wa = '92' + wa; }
                var html = '<div style="font-size:14px"><p><b>Agent approved.</b> The agent is now in your team. Send the login below.</p><textarea class="hk-nocaps" readonly rows="11" style="width:100%;font-size:13px;padding:10px;text-transform:none!important;border:1px solid #cbd5e1;border-radius:8px">' + esc(r.message) + '</textarea></div>';
                var b = [{name: 'copy', label: 'Copy message', style: 'primary', onClick: function () { try { navigator.clipboard.writeText(r.message); Espo.Ui.success('Copied'); } catch (e) { Espo.Ui.warning('Select the text and copy it'); } }}];
                if (wa) { b.push({name: 'wa', label: 'Send on WhatsApp', onClick: function () { window.open('https://wa.me/' + wa + '?text=' + encodeURIComponent(r.message), '_blank'); }}); }
                b.push({name: 'close', label: 'Close'});
                self.createView('hkApproved', 'views/modal', {headerText: 'Agent approved', templateContent: html, buttonList: b}, function (v) { v.render(); v.once('remove', function () { self.load ? self.load() : self.reRender(); }); });
            });
        },

        loginCell: function (u) {""")
open(p,'w').write(s); print(which,': patched')
