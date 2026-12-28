import sys, re
p = sys.argv[1]; s = open(p).read()
if 'HKTBA299' in s: sys.exit("already")
pat = re.compile(r"""\(b\.tbaProofId \|\| b\.tbaPdf\) \? '<div data-viewpdf=.*?click to open</span></div>' : ''\)""", re.S)
if len(pat.findall(s)) != 1: sys.exit("anchor %d" % len(pat.findall(s)))
new = """(b.tbaProofId || b.tbaPdf) ? '<a class="bg" style="text-decoration:none;display:inline-block" href="?entryPoint=download&id=' + e(b.tbaProofId || b.tbaPdf) + '" target="_blank"><i class="fas fa-download"></i> UR-' + e(b.name) + '-PACKAGE.pdf</a>' : '')"""
s = pat.sub(lambda m: new, s) + "\n/* HKTBA299 */\n"
open(p, 'w').write(s); print("confirm: patched")
