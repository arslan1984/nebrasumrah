define('custom:views/c-change-request/detail', ['views/detail'], function (Dep) {

    return Dep.extend({

        setup: function () {
            Dep.prototype.setup.call(this);

            this.listenTo(this.model, 'sync', this.hkButtons.bind(this));
            this.hkButtons();
        },

        hkButtons: function () {
            this.removeMenuItem('hkApprove');
            this.removeMenuItem('hkReject');

            if (this.model.get('status') === 'Pending' && this.getUser().isAdmin()) {
                this.addMenuItem('buttons', {name: 'hkApprove', html: '<i class="fas fa-check"></i> Approve', style: 'success', action: 'hkApprove'}, true);
                this.addMenuItem('buttons', {name: 'hkReject', html: '<i class="fas fa-times"></i> Reject', style: 'danger', action: 'hkReject'}, true);
            }
        },

        actionHkApprove: function () { this.hkAsk('approve'); },
        actionHkReject: function () { this.hkAsk('reject'); },

        hkAsk: function (decision) {
            var self = this, ok = decision === 'approve';
            var old = document.getElementById('hk-cr-box');

            if (old) { old.remove(); }

            var box = document.createElement('div');
            box.id = 'hk-cr-box';
            box.style.cssText = 'position:fixed;inset:0;z-index:20000;background:rgba(7,29,66,.55);display:flex;align-items:center;justify-content:center;font-family:inherit';
            box.innerHTML = '<div style="background:#fff;border:2px solid #d9b25f;border-radius:14px;width:440px;max-width:92vw;overflow:hidden;box-shadow:0 20px 50px rgba(0,0,0,.35)">' +
                '<div style="background:' + (ok ? 'linear-gradient(90deg,#0b2a5b,#16438c)' : 'linear-gradient(90deg,#7a1020,#b3263a)') + ';color:#f3d98b;padding:12px 18px;font-weight:800;letter-spacing:.5px;border-bottom:3px solid #d9b25f">' + (ok ? 'APPROVE THIS CHANGE?' : 'REJECT THIS CHANGE?') + '</div>' +
                '<div style="padding:16px 18px;color:#0b2a5b"><div style="font-weight:700;margin-bottom:8px"></div>' +
                '<textarea id="hk-cr-note" rows="3" placeholder="Note for ' + this.model.get('requester') + ' (optional)" style="width:100%;border:1px solid #cdd6e6;border-radius:8px;padding:8px;text-transform:none"></textarea></div>' +
                '<div style="display:flex;gap:10px;justify-content:center;padding:0 18px 16px"><button id="hk-cr-no" class="btn btn-default">Cancel</button><button id="hk-cr-yes" class="btn ' + (ok ? 'btn-success' : 'btn-danger') + '">' + (ok ? 'Approve' : 'Reject') + '</button></div></div>';
            box.querySelector('div div:nth-child(2) div').textContent = this.model.get('name');
            document.body.appendChild(box);

            box.querySelector('#hk-cr-no').onclick = function () { box.remove(); };
            box.querySelector('#hk-cr-yes').onclick = function () {
                var note = box.querySelector('#hk-cr-note').value;
                box.querySelector('#hk-cr-yes').disabled = true;

                Espo.Ajax.postRequest('ChangeRequest/Decide', {id: self.model.id, decision: decision, note: note}).then(function () {
                    box.remove();
                    self.model.fetch();
                    Espo.Ui.success(ok ? 'Approved and applied.' : 'Rejected.');
                }, function () {
                    box.remove();
                });
            };
        }
    });
});
