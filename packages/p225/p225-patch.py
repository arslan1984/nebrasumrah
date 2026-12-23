import sys
which,p=sys.argv[1],sys.argv[2]; s=open(p).read()
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',which,a[:70].replace('\n',' '),s.count(a)); sys.exit(1)
    s=s.replace(a,b)
if 'HKAMEND225' in s: print(which,': already'); sys.exit(0)
if which=='php':
    blk=open(sys.argv[3]).read()
    rep("    /** HKTRANS224: the transport legs of a UB", blk+"    /** HKTRANS224: the transport legs of a UB")
    rep("'tlegs' => $i === 5 ? $this->transportLegs($e) : null,","'tlegs' => $i === 5 ? $this->transportLegs($e) : null, 'amend' => array_slice(array_reverse((array) ($this->deptData($e)['fin']['amend'] ?? [])), 0, 20), 'canDecide' => $this->amendDecider($e), 'canAmend' => $this->amendAsker($e), 'total' => (float) $e->get('totalAmount'),")
    rep("'canDelegate' => $this->rightsLevel() !== ''];","'canDelegate' => $this->rightsLevel() !== '', 'amend' => $this->pendingAmend()];")
if which=='dept':
    rep("""                h += '<p class="nt">Amendments, discounts (with approval) and posting to the agent ledger with cost and profit come in the next stage. The agent is still charged when the UV# is issued.</p>';""","""                /* HKAMEND225 */
                var TY = {discount: 'Discount', extra: 'Extra charge', price: 'Price correction'}, am = s.amend || [];
                h += '<div style="margin-top:14px;border-top:1px solid #e3cf9a;padding-top:10px"><b>Amendments</b> <span class="nt">(the sub admin of the office approves; the admin sees every change)</span>';
                if (s.canAmend) {
                    h += '<div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin-top:8px"><select id="amt" class="form-control"><option value="discount">Discount</option><option value="extra">Extra charge</option><option value="price">Price correction (+ or -)</option></select>' +
                        '<input id="ama" class="form-control hk-nocaps" placeholder="Amount in PKR"><input id="amr" class="form-control" placeholder="Reason (required)" style="grid-column:span 2"></div><button class="bt n" style="margin-top:8px" data-a="amend">' + (s.canDecide ? 'Apply amendment' : 'Request amendment') + '</button>';
                }
                if (am.length) {
                    h += '<table style="margin-top:10px"><thead><tr><th>When</th><th>Type</th><th>Amount</th><th>Reason</th><th>By</th><th>Status</th></tr></thead><tbody>' + am.map(function (a) {
                        var st = a.status === 'approved' ? '<span class="y">APPROVED' + (a.decidedBy ? ' by ' + e(a.decidedBy) : '') + '</span>' : a.status === 'rejected' ? '<span class="n">REJECTED' + (a.decidedBy ? ' by ' + e(a.decidedBy) : '') + '</span>' : '<span class="w">WAITING</span>' + (s.canDecide ? ' <button class="bt" data-a="adec" data-id="' + e(a.id) + '" data-d="approve">Approve</button> <button class="bt n" data-a="adec" data-id="' + e(a.id) + '" data-d="reject">Reject</button>' : '');
                        return '<tr><td>' + me.stamp(a.at) + '</td><td>' + e(TY[a.type] || a.type) + '</td><td>' + (a.delta < 0 ? '- ' : '+ ') + me.pk(Math.abs(a.delta)) + '</td><td>' + e(a.reason) + '</td><td>' + e(a.by) + '</td><td>' + st + '</td></tr>';
                    }).join('') + '</tbody></table>';
                }
                h += '<p class="nt">An approved amendment changes the booking total. The credit check and the invoice are then done again. Adding or removing a passenger and cancelling a UB are done as before. The agent is charged when the UV# is issued.</p></div>';""")
    rep("                else if (a === 'credit') {","""                else if (a === 'amend') {
                    Espo.Ajax.postRequest('CPackageBooking/action/amend', {id: me.bid, type: $r.find('#amt').val(), amount: String($r.find('#ama').val() || '').replace(/,/g, ''), reason: $r.find('#amr').val()}).then(function (x) { Espo.Ui.success(x.status === 'approved' ? 'Amendment applied.' : 'Sent for approval.'); me.load(); }).catch(function (x) { if (x) { x.errorIsHandled = true; } Espo.Ui.error((x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'Could not save.'); });
                }
                else if (a === 'adec') {
                    Espo.Ajax.postRequest('CPackageBooking/action/amendDecide', {id: me.bid, aid: $(this).attr('data-id'), decision: $(this).attr('data-d')}).then(function () { Espo.Ui.success('Done.'); me.load(); }).catch(function (x) { if (x) { x.errorIsHandled = true; } Espo.Ui.error((x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'Could not save.'); });
                }
                else if (a === 'credit') {""")
if which=='queue':
    rep("""            h += '<div class="bar"><span>Department Queue</span>""","""            /* HKAMEND225: amendments waiting for this login to decide */
            if ((r.amend || []).length) {
                h += '<div class="bar"><span>Amendments waiting for your approval</span><span>' + r.amend.length + '</span></div><div class="bd" style="margin-bottom:12px"><table><thead><tr><th>UB#</th><th>Agent</th><th>Type</th><th>Amount</th><th>Reason</th><th>Asked by</th><th></th></tr></thead><tbody>' + r.amend.map(function (a) {
                    return '<tr class="r"><td><a class="ub" href="#CPackageBooking/dept/id=' + e(a.id) + '&line=0">UB# ' + e(a.ub) + '</a></td><td>' + e(a.agent) + '</td><td>' + e(a.type) + '</td><td>' + (a.delta < 0 ? '- ' : '+ ') + 'PKR ' + Math.round(Math.abs(a.delta)).toLocaleString('en-US') + '</td><td>' + e(a.reason) + '</td><td>' + e(a.by) + '</td><td><button class="bt" data-ad="approve" data-u="' + e(a.id) + '" data-a="' + e(a.aid) + '">Approve</button> <button class="bt n" data-ad="reject" data-u="' + e(a.id) + '" data-a="' + e(a.aid) + '">Reject</button></td></tr>';
                }).join('') + '</tbody></table></div>';
            }
            h += '<div class="bar"><span>Department Queue</span>""")
    rep("""            this.$el.find('[data-t]').on('click',""","""            this.$el.find('[data-ad]').on('click', function () {
                Espo.Ajax.postRequest('CPackageBooking/action/amendDecide', {id: $(this).attr('data-u'), aid: $(this).attr('data-a'), decision: $(this).attr('data-ad')}).then(function () { Espo.Ui.success('Done.'); me.load ? me.load() : 0; }).catch(function (x) { if (x) { x.errorIsHandled = true; } Espo.Ui.error((x && x.getResponseHeader && x.getResponseHeader('X-Status-Reason')) || 'Could not save.'); });
            });
            this.$el.find('[data-t]').on('click',""")
open(p,'w').write(s); print(which,': patched')
