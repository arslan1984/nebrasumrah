import sys
f = sys.argv[1]
s = open(f).read()
if "HKTBA283" in s:
    sys.exit("already")
a = "X.modal('<div data-tq></div>', function ($o, close) {"
if s.count(a) != 1:
    sys.exit("anchor not found")
s = s.replace(a, "X.css(); /* HKTBA283: the pop-up styles are loaded here, so the pop-up shows on a fresh login too */ " + a)
s += "\n/* HKTBA283 */\n"
open(f, 'w').write(s)
