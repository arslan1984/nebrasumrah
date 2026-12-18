import sys, os
f = sys.argv[1] if len(sys.argv) > 1 else os.environ['APP'] + '/client/custom/src/views/my-team/index3.js'
s = open(f, encoding='utf-8').read()
if 'HKP28' in s:
    print('SKIP'); sys.exit(0)
a1 = "        /* Permissions (Super Admin only): tick which menu items a person can use */\n        perm: function (id, name) {"
a2 = "                document.body.appendChild(el);\n                var $el = $(el);\n                function sync() {"
for a in (a1, a2):
    if s.count(a) != 1:
        print('ANCHOR-MISSING', a[:60]); sys.exit(1)
method = r'''        /* HKP28 voucher option inside the Permissions box: an agent's vouchers are Draft only unless this is ticked (saved at once) */
        hkVp: function ($el, uid) {
            Espo.Ajax.getRequest('User/' + uid, {select: 'accountId'}).then(function (u) {
                if (!u || !u.accountId) { return; }
                return Espo.Ajax.getRequest('CTravelAgent', {maxSize: 1, select: 'portalVoucherPending', where: [{type: 'equals', attribute: 'accountId', value: u.accountId}]}).then(function (r) {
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

'''
s = s.replace(a1, method + a1)
s = s.replace(a2, "                document.body.appendChild(el);\n                var $el = $(el);\n                self.hkVp($el, id);\n                function sync() {")
open(f, 'w', encoding='utf-8').write(s); print('OK')
