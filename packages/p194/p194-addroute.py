import json, sys, shutil
f = sys.argv[1]
s = open(f).read()
d = json.loads(s)
if any(r.get('route') == '/AgentPortal/CancelBooking' for r in d):
    print('ALREADY'); sys.exit(0)
entry = {"route": "/AgentPortal/CancelBooking", "method": "post", "params": {"controller": "AgentPortal", "action": "cancelBooking"}}
anchor = '    {\n        "route": "/AgentPortal/CancelVoucher",'
block = '    {\n        "route": "/AgentPortal/CancelBooking",\n        "method": "post",\n        "params": {\n            "controller": "AgentPortal",\n            "action": "cancelBooking"\n        }\n    },\n'
if s.count(anchor) == 1:
    out = s.replace(anchor, block + anchor)
else:
    d.append(entry)
    out = json.dumps(d, indent=4) + '\n'
json.loads(out)
open(f, 'w').write(out)
print('ADDED')
