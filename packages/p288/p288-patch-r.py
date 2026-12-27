import sys
f = sys.argv[1]
s = open(f).read()
if "HKTBA288" in s:
    sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1:
        sys.exit("anchor not found: " + a[:70])
    s = s.replace(a, b)
sub("line(n + ' ' + r.toUpperCase() + (r === 'Sharing' ? ' SEAT' : ' ROOM') + (n > 1 ? 'S' : ''), (n * self.tbaSize[r]) + ' seats',",
    "line(n + ' ' + r.toUpperCase() + (r === 'Sharing' ? ' BED' : ' ROOM') + (n > 1 ? 'S' : ''), (n * self.tbaSize[r]) + ((n * self.tbaSize[r]) > 1 ? ' beds' : ' bed'),")
sub("cnt('Adult') + ' ADULTS &middot; ' + cnt('Child') + ' CHILDREN &middot; ' + cnt('Infant') + ' INFANTS'",
    "cnt('Adult') + (cnt('Adult') === 1 ? ' ADULT' : ' ADULTS') + ' &middot; ' + cnt('Child') + (cnt('Child') === 1 ? ' CHILD' : ' CHILDREN') + ' &middot; ' + cnt('Infant') + (cnt('Infant') === 1 ? ' INFANT' : ' INFANTS')")
sub('data-tl-chg="1">Change seats</button>', 'data-tl-chg="1">Change beds</button>')
s += "\n/* HKTBA288 */\n"
open(f, 'w').write(s)
