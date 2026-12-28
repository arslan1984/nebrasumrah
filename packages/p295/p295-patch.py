import sys
p = sys.argv[1]; s = open(p).read()
if 'HKTBA295' in s: sys.exit("already")
a = "var last = st.kids.pop(); if (last === 'With') { st.childWith = Math.max(0, st.childWith - 1); } else if (last === 'Without') { st.childWo = Math.max(0, st.childWo - 1); } reset();"
if s.count(a) != 1: sys.exit("anchor %d" % s.count(a))
b = """/* HKTBA295: minus removes the kind of child the agent chooses, not the last one added */
                                var rmKid = function (v) { var ix = st.kids.lastIndexOf(v); if (ix > -1) { st.kids.splice(ix, 1); } if (v === 'With') { st.childWith = Math.max(0, st.childWith - 1); } else { st.childWo = Math.max(0, st.childWo - 1); } reset(); };
                                if (st.childWith > 0 && st.childWo > 0) {
                                    X.modal('<h3>Remove which child?</h3><div class="hkp-ch" style="grid-template-columns:repeat(2,1fr)"><button data-v="With">CHILD WITH BED<small>' + st.childWith + ' now</small></button><button data-v="Without">CHILD WITHOUT BED<small>' + st.childWo + ' now</small></button></div><div class="hkp-act"><button class="hkp-g" data-c>Cancel</button></div>', function ($r, closeR) {
                                        $r.find('[data-v]').on('click', function () { rmKid(String($(this).data('v'))); closeR(); paint(); });
                                        $r.find('[data-c]').on('click', function () { closeR(); });
                                    });
                                    return;
                                }
                                rmKid(st.childWith > 0 ? 'With' : 'Without');"""
s = s.replace(a, b); open(p, 'w').write(s); print("live: patched")
