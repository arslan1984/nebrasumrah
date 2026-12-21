import sys
p = sys.argv[1]
s = open(p).read()
reps = [('<td class="am">\' + pk(b.totalAmount) + \'</td></tr><tr class="tw"><td colspan="\' + (showStatus ? 6 : 5) + \'">RUPEES \' + words(b.totalAmount) + \' ONLY</td></tr>\' : \'\';', '<td class="am">\' + pk(b.totalAmount) + \'<span class="aw">RUPEES \' + words(b.totalAmount) + \' ONLY</span></td></tr>\' : \'\';'), ("                '.hk-rc .tw td{border:0;text-align:right;font-size:11.5px;font-weight:700;color:#0b2a5b;padding-top:0}' +\n", "                '.hk-rc .tt td{vertical-align:middle}.hk-rc .tt .aw{display:block;margin-top:4px;font-size:11px;font-weight:700;max-width:190px;line-height:1.35}' +\n")]
if 'class="aw"' in s:
    print('already patched'); sys.exit(0)
for a, b in reps:
    if s.count(a) != 1:
        print('STOP: receipt6.js is not as expected (p208 must be on the server first)'); sys.exit(1)
    s = s.replace(a, b)
open(p, 'w').write(s)
print('patched')
