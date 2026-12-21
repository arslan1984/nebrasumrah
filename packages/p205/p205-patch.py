import sys
p = sys.argv[1]
s = open(p).read()
if '<h5>Notes</h5>' in s:
    print('already patched'); sys.exit(0)
a = '                \'<div class="tc"><h5>Terms &amp; Conditions</h5>\' +\n                \'<p>1- PASSENGER SHOULD REPORT AT CHECK-IN COUNTER AT LEAST 04:00 HOURS PRIOR TO FLIGHT.</p>\' +\n                \'<p>2- TICKETS ARE NON-REFUNDABLE AND NON-CHANGEABLE ANY TIME.</p>\' +\n                \'<p>3- IN CASE YOU REQUEST A REFUND DUE TO A FLIGHT DELAY OR EARLY DEPARTURE, PLEASE NOTE THAT ANY PSF (PASSENGER SERVICE FEE) WILL BE NON-REFUNDABLE.</p></div>\' +'
b = '                (isUR ? \'<div class="tc"><h5>Notes</h5><p>Packages &amp; Invoices</p><p>&bull; AirTickets</p><p>&bull; Umrah Visa</p><p>&bull; Round Trip Bus Transport</p><p>&bull; Ziayarat</p><p>&bull; Accommodation</p></div>\' : \'<div class="tc"><h5>Terms &amp; Conditions</h5>\' +\n                \'<p>1- PASSENGER SHOULD REPORT AT CHECK-IN COUNTER AT LEAST 04:00 HOURS PRIOR TO FLIGHT.</p>\' +\n                \'<p>2- TICKETS ARE NON-REFUNDABLE AND NON-CHANGEABLE ANY TIME.</p>\' +\n                \'<p>3- IN CASE YOU REQUEST A REFUND DUE TO A FLIGHT DELAY OR EARLY DEPARTURE, PLEASE NOTE THAT ANY PSF (PASSENGER SERVICE FEE) WILL BE NON-REFUNDABLE.</p></div>\') +'
if s.count(a) != 1:
    print('STOP: receipt6.js is not as expected'); sys.exit(1)
open(p, 'w').write(s.replace(a, b))
print('patched')
