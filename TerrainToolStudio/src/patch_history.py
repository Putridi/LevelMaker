# Run after patch_select.py: every undo step keeps the name of what was done and when (src/history.js), for
# the Studio's History list (shell.js openHistory), which can go back to any step or forward again.
path = 'er2-terrain-tool.html'
s = open(path, encoding='utf-8', newline='').read()
crlf = '\r\n' in s
s = s.replace('\r\n', '\n')
assert 'const HIST=(' not in s, 'already applied: run patch_city.py first'


def rep(old, new, count=1):
    global s
    n = s.count(old)
    assert n == count, (n, old[:100])
    s = s.replace(old, new)


rep('let undoStack=[],redoStack=[];\n', open('src/history.js', encoding='utf-8').read().replace('\r\n', '\n') +
    "HIST.setTool(()=>{const b=document.querySelector(`[data-t=\"${tool}\"]`);return b?(b.title&&b.title.length<40?b.title:b.textContent):tool});\n"
    'let undoStack=[],redoStack=[];\n')
rep('function pushUndo(){undoStack.push(snapshot());', 'function pushUndo(){const L=HIST.label(),top=undoStack[undoStack.length-1],now=Date.now(),g=L.slide?L.slide+"|"+(sel&&sel.block||"")+"|"+(sel&&sel.o&&sel.o.id||""):"";\n'
    '  // the same slider on the same thing, moved again within a few seconds, stays one undo step (back to before the first move)\n'
    '  if(g&&top&&top.grp===g&&now-top.at<10000&&!redoStack.length){top.at=now;return}\n'
    '  undoStack.push(Object.assign(snapshot(),L,{grp:g,at:now}));')
rep('function pushPlants(){strokeSeed++;undoStack.push({plants:foliage.plants.slice()});', 'function pushPlants(){strokeSeed++;undoStack.push({plants:foliage.plants.slice(),...HIST.label()});')
rep('  if(s.plants){to.push({plants:foliage.plants.slice()});', '  if(s.plants){to.push({plants:foliage.plants.slice(),label:s.label,time:s.time});')
rep('to.push(back);', 'back.label=s.label;back.time=s.time;to.push(back);')
# Ctrl+H opens the Studio's History list (shell.js), which shows these names
rep("else if(k==='y'){e.preventDefault();redo()}}", "else if(k==='y'){e.preventDefault();redo()}else if(k==='h'&&window.openHistory){e.preventDefault();window.openHistory()}}")
open(path, 'w', encoding='utf-8', newline='').write(s.replace('\n', '\r\n') if crlf else s)
print('history list added')
