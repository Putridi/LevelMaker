# Run after patch_sitepreview.py: the white and yellow boxes the 3D view stands on every spline point (and on a line being
# drawn) are editing guides. They are no longer built in game view, in the fly camera or in walk mode.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
old = "    const m=mapM(),marks=[];\n    if(FEATURE_TOOLS.includes(tool)){"
assert s.count(old) == 1, s.count(old)
s = s.replace(old, "    const m=mapM(),marks=[];\n    if(FEATURE_TOOLS.includes(tool)&&!GAMEVIEW&&!(typeof FLY!=='undefined'&&FLY.on())){")
old2 = "    markSolids(marks);sightSolids(marks);balanceSolids(marks);\n"
assert s.count(old2) == 1, s.count(old2)
s = s.replace(old2, "    window.GUIDEBOXES=marks.length;\n" + old2)   # how many guide boxes the 3D view is drawing (the tests read it)
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('gamehide: no spline boxes in game view, fly or walk')
