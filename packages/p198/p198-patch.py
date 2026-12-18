import json, sys
base = sys.argv[1]
def edit(rel, fn):
    p = base + '/' + rel
    d = json.load(open(p))
    if fn(d):
        json.dump(d, open(p, 'w'), indent=4, ensure_ascii=False); open(p, 'a').write('\n')
        print('patched', rel)
    else:
        print('already', rel)
def defs_pkg(d):
    f = d['fields']
    if 'mealMode' in f: return False
    f['agentClosed'] = {"type": "bool", "default": False}
    f['agentHideSeats'] = {"type": "bool", "default": False}
    f['mealMode'] = {"type": "enum", "options": ["Automatic", "Included", "Not included"], "default": "Automatic"}
    return True
def defs_bk(d):
    if 'remindedAt' in d['fields']: return False
    d['fields']['remindedAt'] = {"type": "datetime", "readOnly": True}
    return True
def i18n(d):
    if 'mealMode' in d['fields']: return False
    d['fields'].update({'agentClosed': 'Close to new agent reservations', 'agentHideSeats': 'Hide seats left from agents', 'mealMode': 'In-flight meal'})
    d.setdefault('options', {})['mealMode'] = {"Automatic": "Automatic (by airline)", "Included": "Included", "Not included": "Not included"}
    return True
def layout(d):
    if any(p.get('customLabel') == 'Agent view' for p in d): return False
    d.insert(1, {"customLabel": "Agent view", "style": "default", "rows": [[{"name": "mealMode"}, {"name": "agentHideSeats"}, {"name": "agentClosed"}]]})
    return True
R = 'custom/Espo/Custom/Resources/'
edit(R + 'metadata/entityDefs/CPackage.json', defs_pkg)
edit(R + 'metadata/entityDefs/CPackageBooking.json', defs_bk)
edit(R + 'i18n/en_US/CPackage.json', i18n)
edit(R + 'layouts/CPackage/detail.json', layout)
edit(R + 'layouts/CPackage/edit.json', layout)
