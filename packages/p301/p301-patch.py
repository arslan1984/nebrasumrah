import sys
kind, p = sys.argv[1], sys.argv[2]; s = open(p).read()
if 'HKTBA301' in s: sys.exit("already")
def sub(a, b):
    global s
    if s.count(a) != 1: sys.exit("anchor %d: %s" % (s.count(a), a[:80]))
    s = s.replace(a, b)
if kind == 'live':
    sub("var pdf = new window.jspdf.jsPDF({orientation: 'l', unit: 'mm', format: 'a4'}), W = 297, H = 210, ih = cv.height * W / cv.width, img = cv.toDataURL('image/jpeg', 0.85), y = 0;\n                pdf.addImage(img, 'JPEG', 0, 0, W, ih);\n                while (ih - y > H + 1) { y += H; pdf.addPage(); pdf.addImage(img, 'JPEG', 0, -y, W, ih); }",
        "var W = 297, ih = cv.height * W / cv.width, img = cv.toDataURL('image/jpeg', 0.88); /* HKTBA301: one page as big as the picture, so the package is read at full width */\n                var pdf = new window.jspdf.jsPDF({orientation: ih > W ? 'p' : 'l', unit: 'mm', format: [Math.min(W, ih), Math.max(W, ih)]});\n                pdf.addImage(img, 'JPEG', 0, 0, W, ih);")
else:
    sub(".attr('src', blobUrl)", ".attr('src', blobUrl + '#view=FitH')")
s += "\n/* HKTBA301 */\n"
open(p, 'w').write(s); print(kind + ": patched")
