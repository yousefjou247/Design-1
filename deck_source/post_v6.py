import re, sys, os, glob, zipfile, shutil, html
src, out = sys.argv[1], sys.argv[2]
work = src + ".dir"
shutil.rmtree(work, ignore_errors=True)
zipfile.ZipFile(src).extractall(work)

# ---- 1. notes: real paragraphs, bold headings, 14 pt ----
HEAD = re.compile(r"^\d\. [A-Z ]+$")
for f in glob.glob(f"{work}/ppt/notesSlides/notesSlide*.xml"):
    x = open(f, encoding="utf-8").read()
    m = re.search(r'(<p:ph type="body" idx="1"/>.*?<p:txBody>)(.*?)(</p:txBody>)', x, re.S)
    assert m, f
    body = m.group(2)
    txt = "".join(html.unescape(t) for t in re.findall(r"<a:t>(.*?)</a:t>", body, re.S))
    paras = []
    for ln in txt.split("\n"):
        if not ln.strip():
            paras.append('<a:p><a:endParaRPr lang="en-US" sz="1400" dirty="0"/></a:p>')
            continue
        b = ' b="1"' if HEAD.match(ln.strip()) else ""
        paras.append(f'<a:p><a:r><a:rPr lang="en-US" sz="1400"{b} dirty="0"/><a:t>{html.escape(ln, quote=False)}</a:t></a:r></a:p>')
    new = '<a:bodyPr/><a:lstStyle/>' + "".join(paras)
    x = x[:m.start(2)] + new + x[m.end(2):]
    open(f, "w", encoding="utf-8").write(x)

# ---- 2. brand gradients (EBF guidelines) ----
def gradfill(stops):
    return ('<a:gradFill rotWithShape="1"><a:gsLst>' + "".join(f'<a:gs pos="{p}"><a:srgbClr val="{c}"/></a:gs>' for p,c in stops) +
            '</a:gsLst><a:lin ang="0" scaled="1"/></a:gradFill>')
for slide,name,stops in [(14,"GRADBAR",[(0,"003B94"),(50000,"2F95C9"),(100000,"5CDFE6")]),(1,"GRADBAR_COVER",[(0,"003B94"),(100000,"E1E5EA")])]:
    f = f"{work}/ppt/slides/slide{slide}.xml"
    x = open(f, encoding="utf-8").read()
    i = x.index(f'name="{name}"'); j = x.index("</p:sp>", i)
    seg = x[i:j]
    seg2 = re.sub(r"<a:solidFill>.*?</a:solidFill>", gradfill(stops), seg, count=1, flags=re.S)
    assert seg2 != seg
    x = x[:i] + seg2 + x[j:]
    open(f, "w", encoding="utf-8").write(x)

# ---- 3. click-to-reveal answers on slide 19 ----
f = f"{work}/ppt/slides/slide23.xml"
x = open(f, encoding="utf-8").read()
ids = [re.search(rf'<p:cNvPr id="(\d+)" name="ANSWER_{k}"', x).group(1) for k in "ABCD"]
ctn = 3; pars = []
for sid in ids:
    a, b, c, d = ctn, ctn + 1, ctn + 2, ctn + 3; ctn += 4
    pars.append(
        f'<p:par><p:cTn id="{a}" fill="hold"><p:stCondLst><p:cond delay="indefinite"/></p:stCondLst><p:childTnLst>'
        f'<p:par><p:cTn id="{b}" fill="hold"><p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst>'
        f'<p:par><p:cTn id="{c}" presetID="1" presetClass="entr" presetSubtype="0" fill="hold" grpId="0" nodeType="clickEffect">'
        f'<p:stCondLst><p:cond delay="0"/></p:stCondLst><p:childTnLst><p:set><p:cBhvr><p:cTn id="{d}" dur="1" fill="hold">'
        f'<p:stCondLst><p:cond delay="0"/></p:stCondLst></p:cTn><p:tgtEl><p:spTgt spid="{sid}"/></p:tgtEl>'
        f'<p:attrNameLst><p:attrName>style.visibility</p:attrName></p:attrNameLst></p:cBhvr><p:to><p:strVal val="visible"/></p:to></p:set>'
        f'</p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par></p:childTnLst></p:cTn></p:par>')
timing = ('<p:timing><p:tnLst><p:par><p:cTn id="1" dur="indefinite" restart="never" nodeType="tmRoot"><p:childTnLst>'
          '<p:seq concurrent="1" nextAc="seek"><p:cTn id="2" dur="indefinite" nodeType="mainSeq"><p:childTnLst>' + "".join(pars) +
          '</p:childTnLst></p:cTn><p:prevCondLst><p:cond evt="onPrev" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:prevCondLst>'
          '<p:nextCondLst><p:cond evt="onNext" delay="0"><p:tgtEl><p:sldTgt/></p:tgtEl></p:cond></p:nextCondLst></p:seq>'
          '</p:childTnLst></p:cTn></p:par></p:tnLst><p:bldLst>' + "".join(f'<p:bldP spid="{sid}" grpId="0" animBg="1"/>' for sid in ids) +
          '</p:bldLst></p:timing>')
assert "<p:timing>" not in x
if "</p:clrMapOvr>" in x: x = x.replace("</p:clrMapOvr>", "</p:clrMapOvr>" + timing, 1)
else: x = x.replace("</p:cSld>", "</p:cSld>" + timing, 1)
open(f, "w", encoding="utf-8").write(x)

if os.path.exists(out): os.remove(out)
with zipfile.ZipFile(out, "w", zipfile.ZIP_DEFLATED) as z:
    # [Content_Types].xml first
    z.write(f"{work}/[Content_Types].xml", "[Content_Types].xml")
    for root, _, files in os.walk(work):
        for fn in files:
            p = os.path.join(root, fn); arc = os.path.relpath(p, work)
            if arc == "[Content_Types].xml": continue
            z.write(p, arc)
shutil.rmtree(work)
print("ok", out)
