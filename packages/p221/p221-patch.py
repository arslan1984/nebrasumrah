import sys
which,p=sys.argv[1],sys.argv[2]; s=open(p).read()
def rep(a,b):
    global s
    if s.count(a)!=1: print('STOP anchor',which,a[:70].replace('\n',' '),s.count(a)); sys.exit(1)
    s=s.replace(a,b)
if 'HKTRACK221' in s: print(which,': already'); sys.exit(0)
if which=='php':
    blk=open(sys.argv[3]).read()
    rep("    /** HKDEP184 + HKOFFICE219: GET CPackageBooking/action/staffRights", blk+"    /** HKDEP184 + HKOFFICE219: GET CPackageBooking/action/staffRights")
if which=='route':
    rep("action === 'queue' || action === 'dept') { return true; }","action === 'queue' || action === 'dept' || action === 'track') { return true; }")
    rep("        actionRights: function () {","        /* HKTRACK221 */\n        actionTrack: function (options) {\n            this.main('custom:views/c-package-booking/track1', {id: (options || {}).id});\n        },\n\n        actionRights: function () {")
if which=='list':
    rep("                        tt.parentNode.insertBefore(td, tt.nextSibling);","""                        /* HKTRACK221: the agent can follow every booking step by step */
                        if (portal && (m.get('stage') === 'UB' || m.get('stage') === 'TV') && m.get('flowStatus') !== 'Cancelled' && m.get('flowStatus') !== 'Expired') {
                            var tk = document.createElement('a');
                            tk.className = 'hk-cf'; tk.href = '#CPackageBooking/track/id=' + id; tk.textContent = 'Track'; tk.style.marginLeft = td.firstChild ? '6px' : '0';
                            td.appendChild(tk);
                        }
                        tt.parentNode.insertBefore(td, tt.nextSibling);""")
open(p,'w').write(s); print(which,': patched')
