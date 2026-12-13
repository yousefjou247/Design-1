# Applies EBF brand gradients to shapes named GRAD_* (pptxgenjs cannot write gradient fills).
import sys, re, zipfile, shutil, os, tempfile
src, dst = sys.argv[1], sys.argv[2]
G = {  # name: (angle in degrees, stops)
  "GRAD_ROYAL_GREY": (0, [(0, "003B94"), (100000, "E1E5EA")]),          # guidelines: royal -> light grey band
  "GRAD_ROYAL_MID": (0, [(0, "003B94"), (55000, "003B94"), (100000, "2F95C9")]),
  "GRAD_ROYAL_MID_V": (90, [(0, "003B94"), (100000, "1B5FAE")]),
  "GRAD_CYAN_ROYAL": (90, [(0, "003B94"), (65000, "0F56A8"), (100000, "2F95C9")]),
  "GRAD_CYAN_ROYAL_D": (45, [(0, "5CDFE6"), (45000, "2F95C9"), (100000, "003B94")]),  # guidelines: logo-on-gradient
}
def gf(ang, stops):
    return ('<a:gradFill rotWithShape="1"><a:gsLst>' + "".join(f'<a:gs pos="{p}"><a:srgbClr val="{c}"/></a:gs>' for p, c in stops)
            + f'</a:gsLst><a:lin ang="{ang*60000}" scaled="0"/></a:gradFill>')
tmp = tempfile.mkdtemp()
with zipfile.ZipFile(src) as z: z.extractall(tmp)
n = 0
sd = os.path.join(tmp, "ppt", "slides")
for f in os.listdir(sd):
    if not f.endswith(".xml"): continue
    p = os.path.join(sd, f); x = open(p, encoding="utf-8").read()
    def fix(m):
        global n
        seg = m.group(0); nm = re.search(r'name="(GRAD_[A-Z_]+)"', seg)
        if not nm: return seg
        a, st = G[nm.group(1)]; n += 1
        return re.sub(r"<a:solidFill>.*?</a:solidFill>", gf(a, st), seg, count=1, flags=re.S)
    x2 = re.sub(r"<p:sp>.*?</p:sp>", fix, x, flags=re.S)
    if x2 != x: open(p, "w", encoding="utf-8").write(x2)
if os.path.exists(dst): os.remove(dst)
with zipfile.ZipFile(dst, "w", zipfile.ZIP_DEFLATED) as z:
    for root, _, files in os.walk(tmp):
        for fn in files:
            full = os.path.join(root, fn); arc = os.path.relpath(full, tmp)
            z.write(full, arc)
shutil.rmtree(tmp); print("gradients applied:", n)
