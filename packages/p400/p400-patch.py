#!/usr/bin/env python3
# p400 (HKYH400): "You hold seats" pop-up: initial capitals, "You Already Hold Seats On This Package", no narration
import sys
p = sys.argv[1]; s = open(p, encoding='utf-8').read()
if 'HKYH400' in s: print('already patched'); sys.exit(2)
def rep(a, b):
    global s
    if s.count(a) != 1: print('ANCHOR count %d: %s' % (s.count(a), a[:70])); sys.exit(1)
    s = s.replace(a, b)
rep("<h3>You hold seats on this package</h3><p style=\"margin:0 0 8px\">Book the passengers from your hold, at the rates held on the day, or make a new booking at today\\'s rates.</p>", "<h3>You Already Hold Seats On This Package</h3>")
rep("Book passengers from this hold<small", "Book Passengers From This Hold<small")
rep("' seats still held &middot; ends '", "' Seats Still Held &middot; Ends '")
rep("data-new>New booking at today\\'s rates</button>", "data-new>New Booking At Today\\'s Rates</button>")
s += "\n/* HKYH400 */\n"
open(p, 'w', encoding='utf-8').write(s); print('patched')
