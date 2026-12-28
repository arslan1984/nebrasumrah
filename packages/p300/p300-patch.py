import sys
p = sys.argv[1]; s = open(p).read()
if 'HKTBA300' in s: sys.exit("already")
a = """'<a class="bg" style="text-decoration:none;display:inline-block" href="?entryPoint=download&id=' + e(b.tbaProofId || b.tbaPdf) + '" target="_blank"><i class="fas fa-download"></i> UR-' + e(b.name) + '-PACKAGE.pdf</a>'"""
if s.count(a) != 1: sys.exit("anchor %d" % s.count(a))
b = """'<button type="button" class="bg" data-viewpdf="' + e(b.tbaProofId || b.tbaPdf) + '" data-title="Package held &middot; UR# ' + e(b.name) + '" style="display:inline-block;cursor:pointer"><i class="fas fa-eye"></i> View package &middot; UR-' + e(b.name) + '</button>'"""
s = s.replace(a, b) + "\n/* HKTBA300 */\n"
open(p, 'w').write(s); print("confirm: patched")
