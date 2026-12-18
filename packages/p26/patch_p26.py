import sys, os, json
A = os.environ.get('APP')
def P(rel): return (A + '/' + rel) if A else sys.argv[1] + '/' + rel
def rd(p): return open(p, encoding='utf-8').read()
def wr(p, s): open(p, 'w', encoding='utf-8').write(s)

# 1. hook: agents save only as Draft unless the office allows Pending; never Approved
f = P('custom/Espo/Custom/Hooks/CHotelVoucher/Portal.php'); s = rd(f)
if 'HKP26' not in s:
    a = "        if (!in_array((string) $e->get('status'), ['Draft', 'Pending', 'Approved'], true)) {\n            $e->set('status', 'Draft');\n        }"
    if s.count(a) != 1: print('ANCHOR-MISSING hook'); sys.exit(1)
    b = "        /* HKP26: an agent's voucher is a Draft; Pending only if the office switched it on for this agent; Approved never */\n        $okSt = $agent->get('portalVoucherPending') ? ['Draft', 'Pending'] : ['Draft'];\n\n        if (!in_array((string) $e->get('status'), $okSt, true)) {\n            $e->set('status', 'Draft');\n        }"
    wr(f, s.replace(a, b)); print('OK hook')
else: print('SKIP hook')

# 2. field on the agent
f = P('custom/Espo/Custom/Resources/metadata/entityDefs/CTravelAgent.json'); d = json.loads(rd(f))
if 'portalVoucherPending' not in d['fields']:
    d['fields']['portalVoucherPending'] = {'type': 'bool', 'default': False}
    wr(f, json.dumps(d, indent=1)); print('OK field')
else: print('SKIP field')

# 3. layout: put it right after portalVouchers
f = P('custom/Espo/Custom/Resources/layouts/CTravelAgent/detail.json'); s = rd(f)
if 'portalVoucherPending' not in s:
    L = json.loads(s); done = False
    for panel in L:
        rows = panel.get('rows', [])
        for i, row in enumerate(rows):
            if any(isinstance(c, dict) and c.get('name') == 'portalVouchers' for c in row):
                rows.insert(i + 1, [{'name': 'portalVoucherPending'}, False]); done = True; break
        if done: break
    if not done: print('ANCHOR-MISSING layout'); sys.exit(1)
    wr(f, json.dumps(L, indent=4)); print('OK layout')
else: print('SKIP layout')

# 4. labels
f = P('custom/Espo/Custom/Resources/i18n/en_US/CTravelAgent.json'); d = json.loads(rd(f))
if 'portalVoucherPending' not in d.get('fields', {}):
    d.setdefault('fields', {})['portalVoucherPending'] = 'Vouchers can be sent as Pending'
    d.setdefault('tooltips', {})['portalVoucherPending'] = 'Off: the agent can only save vouchers as Draft. On: the agent may also set Pending. Approving is always done by the office.'
    wr(f, json.dumps(d, indent=4)); print('OK labels')
else: print('SKIP labels')

# 5. portal screen: only the allowed statuses are offered
f = P('client/custom/src/hk-agentfix.js'); s = rd(f)
if 'HKAF6' not in s:
    s += r'''

/* HKAF6 - agent voucher form: only Draft (and Pending when the office allowed it) is offered, never Approved */
(function () {
    if (!/\/portal\//.test(location.pathname)) { return; }
    var allowed = null, loading = false;
    function load() {
        if (loading || allowed) { return; }
        loading = true;
        Espo.Ajax.getRequest('CTravelAgent', {maxSize: 1, select: 'portalVoucherPending'}).then(function (r) {
            allowed = (r.list && r.list[0] && r.list[0].portalVoucherPending) ? ['Draft', 'Pending'] : ['Draft'];
        }).catch(function () { allowed = ['Draft']; });
    }
    setInterval(function () {
        if (!/CHotelVoucher/.test(location.hash)) { return; }
        load();
        if (!allowed) { return; }
        document.querySelectorAll('[data-name="status"] select, select[data-name="status"]').forEach(function (sel) {
            [].slice.call(sel.options).forEach(function (o) { if (allowed.indexOf(o.value) < 0) { o.remove(); } });
        });
    }, 400);
}());
'''
    wr(f, s); print('OK js')
else: print('SKIP js')
