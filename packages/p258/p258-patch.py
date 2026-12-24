import sys
p=sys.argv[1]; s=open(p).read()
a="in_array($type, ['CHotelVoucher', 'CPackageBooking'], true)) {\n                $or[] = ['agentName' => $agentNames];"
if s.count(a)!=1: sys.exit(1)
s=s.replace(a,"in_array($type, ['CHotelVoucher'], true)) { /* HKSCP258: on a package booking agentName is read from the agent link (no join here), so it is matched by agentId above */\n                $or[] = ['agentName' => $agentNames];")
open(p,'w').write(s)
