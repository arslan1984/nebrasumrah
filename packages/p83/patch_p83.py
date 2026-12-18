import json, os, sys
p = os.path.join(os.environ.get('APP', '.'), 'custom/Espo/Custom/Resources/routes.json') if len(sys.argv) < 2 else sys.argv[1]
r = json.load(open(p))
if not any(x.get('route') == '/AgentApply/Owners' for x in r):
    r.append({"route": "/AgentApply/Owners", "method": "get", "params": {"controller": "AgentApply", "action": "owners"}})
    json.dump(r, open(p, 'w'), indent=4)
    print('route added')
else:
    print('route already there')
