import sys
p = sys.argv[1]
s = open(p).read()
if 'HKWORDS208' in s:
    print('already patched'); sys.exit(0)
reps = [("            var pk = function (n) { return 'PKR. ' + Number(n || 0).toLocaleString('en-US'); };\n", "            var pk = function (n) { return 'PKR. ' + Number(n || 0).toLocaleString('en-US'); };\n            /* HKWORDS208: the total in words (Pakistani style: thousand, lakh, crore) */\n            var words = function (n) {\n                n = Math.round(Number(n) || 0); if (n <= 0) { return 'ZERO'; }\n                var o = ['', 'ONE', 'TWO', 'THREE', 'FOUR', 'FIVE', 'SIX', 'SEVEN', 'EIGHT', 'NINE', 'TEN', 'ELEVEN', 'TWELVE', 'THIRTEEN', 'FOURTEEN', 'FIFTEEN', 'SIXTEEN', 'SEVENTEEN', 'EIGHTEEN', 'NINETEEN'], t = ['', '', 'TWENTY', 'THIRTY', 'FORTY', 'FIFTY', 'SIXTY', 'SEVENTY', 'EIGHTY', 'NINETY'];\n                var two = function (x) { return x < 20 ? o[x] : t[Math.floor(x / 10)] + (x % 10 ? '-' + o[x % 10] : ''); };\n                var three = function (x) { return (x >= 100 ? o[Math.floor(x / 100)] + ' HUNDRED' + (x % 100 ? ' ' : '') : '') + (x % 100 ? two(x % 100) : ''); };\n                var out = [], cr = Math.floor(n / 10000000), lk = Math.floor(n / 100000) % 100, th = Math.floor(n / 1000) % 100, rest = n % 1000;\n                if (cr) { out.push(words(cr) + ' CRORE'); } if (lk) { out.push(two(lk) + ' LAKH'); } if (th) { out.push(two(th) + ' THOUSAND'); } if (rest) { out.push(three(rest)); }\n                return out.join(' ');\n            };\n"), ('<td class="am">\' + pk(b.totalAmount) + \'</td></tr>\' : \'\';', '<td class="am">\' + pk(b.totalAmount) + \'</td></tr><tr class="tw"><td colspan="\' + (showStatus ? 6 : 5) + \'">RUPEES \' + words(b.totalAmount) + \' ONLY</td></tr>\' : \'\';'), ("                '.hk-rc .tt .am{background:#fbf3dc;border-radius:6px}' +\n", "                '.hk-rc .tt .am{background:#fbf3dc;border-radius:6px}' +\n                '.hk-rc .tw td{border:0;text-align:right;font-size:11.5px;font-weight:700;color:#0b2a5b;padding-top:0}' +\n")]
for a, b in reps:
    if s.count(a) != 1:
        print('STOP: receipt6.js is not as expected'); sys.exit(1)
    s = s.replace(a, b)
open(p, 'w').write(s)
print('patched')
