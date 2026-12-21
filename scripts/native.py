"""Compile the shared calculation and panel functions for the Windows renderer."""
import json,struct
from pathlib import Path
root=Path(__file__).resolve().parents[1]
dist=root/'dist'
dist.mkdir(exist_ok=True)
a=json.loads((root/'assets/art.json').read_text(encoding='utf8'))
art={}
tiles=[*a['keys'],*a['bar'],[360,894,360,278,a['dpad']],[540,270,100,40,a['texture']]]
tiles.extend([0,270,520,41,src] for src in a['status'])
tiles.extend(a['second'])
tiles.append(a['space'])
for key in ('modeIcons','drawer','cats','units','convert'):
    art[key]=[]
    for tile in a[key]:
        idx=len(tiles)
        if isinstance(tile,list):
            art[key].append([*tile[:4],str(idx)])
            tiles.append(tile)
        else:
            art[key].append(str(idx))
            tiles.append([0,270,0,0,tile])
with (dist/'keypad.bin').open('wb') as out:
    out.write(struct.pack('<i',len(tiles)))
    # Windows renders all artwork from paths. Keep only the hit rectangles.
    for x,y,w,h,_ in tiles:
        out.write(struct.pack('<4h',x,y-270,w,h))
def read(name):
    return (root/'src'/name).read_text(encoding='utf8')
def part(s,start,end=None):
    i=s.index(start)
    return s[i:s.index(end,i) if end else None]
core=read('web/core.js')
calc=read('web/calculator.js')
code=[
 read('engine/model.js'),
 'Object.assign(art,'+json.dumps(art)+')',
 part(core,'const $=','function icons'),
 part(core,'const themes=','function typeset'),
 part(core,'function edit()','function tape()'),
 'function tape(){}',
 part(core,'function record(','function build()'),
 part(core,'let actions=','function download('),
 part(core,'function confirmClear(','let blob=new Blob'),
 "nativeCompute({op,s,digits,key,at,raw})}",
 'function graph(){}',
 part(core,'function help()','function scan()'),
 'function scan(){}',
 part(core,'function more()',"main.addEventListener('mousedown'"),
 part(calc,'let second=','const V='),
 "const V=roots.veil,bar=roots.nav,pad=roots.pad,display=roots.display,prettyNode=roots.pretty",
 part(calc,'const oldStyle','style=function()'),
 "function build(){setMode('');style()} function signal(){}",
 part(calc,'function openPanel','function mathHTML'),
 part(calc,'function stacked','function renderEdit'),
 part(calc,'output=function(x)','main.addEventListener('),
 part(calc,'graph=function(init)','let skinCache='),
 part(calc,'const conversions=', 'function timeZone()'),
 part(calc,'function unitList()', 'scan=function()'),
 part(calc,'primary[31][2]', 'function wheelPixels'),
 read('web/fields.js'),
 read('engine/windows.js'),
 read('engine/layout.js'),
 read('engine/desktop.js'),
 read('engine/tools.js'),
 'renderEdit(); true'
]
s='\n'.join(code)
s=s.replace("document.querySelector('header span')","roots.header.querySelector('span')").replace("$('header span')","roots.header.querySelector('span')")
s=s.replace("function page(title,html,back=menu){stop();","function page(title,html,back=menu){reload++;stop();")
s=s.replace("historyList=[];save('history',[])","historyList=[];save('history',[]);save('pins',[])")
(dist/'program.js').write_text(s,encoding='utf8')
