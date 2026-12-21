import sys
p = sys.argv[1]
s = open(p).read()
if 'NOT CONFIRMED AND NOT VALID FOR TRAVELLING' in s and 'PACKAGES &amp; INVOICES' in s and "nts + ' NIGHTS</div>'" not in s:
    print('already patched'); sys.exit(0)
TC = """                '<div class="tc"><h5>Terms &amp; Conditions</h5>' +
                '<p>1- PASSENGER SHOULD REPORT AT CHECK-IN COUNTER AT LEAST 04:00 HOURS PRIOR TO FLIGHT.</p>' +
                '<p>2- TICKETS ARE NON-REFUNDABLE AND NON-CHANGEABLE ANY TIME.</p>' +
                '<p>3- IN CASE YOU REQUEST A REFUND DUE TO A FLIGHT DELAY OR EARLY DEPARTURE, PLEASE NOTE THAT ANY PSF (PASSENGER SERVICE FEE) WILL BE NON-REFUNDABLE.</p></div>' +"""
NOTES_NEW = """                (isUR ? '<div class="tc"><h5>Notes</h5><p>PACKAGES &amp; INVOICES</p><p>&bull; AIRTICKETS</p><p>&bull; UMRAH VISA</p><p>&bull; ROUND TRIP BUS TRANSPORT</p><p>&bull; ZIAYARAT</p><p>&bull; ACCOMMODATION</p></div>' : '<div class="tc"><h5>Terms &amp; Conditions</h5>' +
                '<p>1- PASSENGER SHOULD REPORT AT CHECK-IN COUNTER AT LEAST 04:00 HOURS PRIOR TO FLIGHT.</p>' +
                '<p>2- TICKETS ARE NON-REFUNDABLE AND NON-CHANGEABLE ANY TIME.</p>' +
                '<p>3- IN CASE YOU REQUEST A REFUND DUE TO A FLIGHT DELAY OR EARLY DEPARTURE, PLEASE NOTE THAT ANY PSF (PASSENGER SERVICE FEE) WILL BE NON-REFUNDABLE.</p></div>') +"""
NOTES_OLD = "<h5>Notes</h5><p>Packages &amp; Invoices</p><p>&bull; AirTickets</p><p>&bull; Umrah Visa</p><p>&bull; Round Trip Bus Transport</p><p>&bull; Ziayarat</p><p>&bull; Accommodation</p>"
NOTES_UP = "<h5>Notes</h5><p>PACKAGES &amp; INVOICES</p><p>&bull; AIRTICKETS</p><p>&bull; UMRAH VISA</p><p>&bull; ROUND TRIP BUS TRANSPORT</p><p>&bull; ZIAYARAT</p><p>&bull; ACCOMMODATION</p>"
if '<h5>Notes</h5>' in s:
    if NOTES_OLD in s:
        s = s.replace(NOTES_OLD, NOTES_UP)
elif s.count(TC) == 1:
    s = s.replace(TC, NOTES_NEW)
else:
    print('STOP: receipt6.js is not as expected (notes)'); sys.exit(1)
for a, b in [("'<div><span>Package</span>' + nts + ' NIGHTS</div>'", "'<div><span>Nights</span>' + nts + ' NIGHTS</div>'"),
             ("(isUR ? 'THIS IS A RESERVATION ONLY. IT IS NOT A TICKET.' :", "(isUR ? 'THIS IS A RESERVATION ONLY. IT IS NOT CONFIRMED AND NOT VALID FOR TRAVELLING.' :")]:
    if b in s:
        continue
    if s.count(a) != 1:
        print('STOP: receipt6.js is not as expected'); sys.exit(1)
    s = s.replace(a, b)
s = s.replace("'<div><span>Nights</span>' + nts + ' NIGHTS</div>'", "'<div><span>Nights</span>' + nts + '</div>'")
open(p, 'w').write(s)
print('patched')
