import sys
kind,p=sys.argv[1],sys.argv[2]; s=open(p).read()
if kind=='php':
    if 'HKONACC218' in s: print('php: already'); sys.exit(0)
    a="        if (!$e->get('paymentMethod')) {\n            $e->set('paymentMethod', 'On Account');\n        }"
    b="        /* HKONACC218: an unpaid booking confirmed for travelling is charged to the agent account, not left as Cash */\n        if (!$e->get('paymentMethod') || (float) $e->get('paidAmount') < (float) $e->get('totalAmount')) {\n            $e->set('paymentMethod', 'On Account');\n        }"
    if s.count(a)!=1: print('STOP php anchor',s.count(a)); sys.exit(1)
    s=s.replace(a,b)
else:
    if 'HKONACC218' in s: print('js: already'); sys.exit(0)
    a="var onAcc = b.paymentMethod === 'On Account';"
    b="var onAcc = b.paymentMethod === 'On Account', paidIn = Number(b.totalAmount || 0) > 0 && Number(b.paidAmount || 0) >= Number(b.totalAmount || 0); /* HKONACC218 */"
    c="'PAID' /*HKP17*/"
    d="(paidIn ? 'PAID' : 'ON ACCOUNT')"
    e1="(onAcc ? 'Charged to agent account' : 'Visa, ticket &amp; hotels confirmed')"
    f="(paidIn ? 'Visa, ticket &amp; hotels confirmed' : 'Charged to agent account')"
    for x in (a,c,e1):
        if s.count(x)!=1: print('STOP js anchor',x,s.count(x)); sys.exit(1)
    s=s.replace(a,b).replace(c,d).replace(e1,f)
open(p,'w').write(s); print(kind,': patched')
