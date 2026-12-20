from pathlib import Path as P
import re
s=P('source.html').read_text(encoding='utf8')
def sub(x,y):
 global s
 assert x in s,x
 s=s.replace(x,y)
sub("digits:12,theme:0,font:'',format:'Auto'","digits:11,theme:0,font:'',format:'Fraction'")
sub("function calc(s,extra){let out=parse(norm(s))",r"""function calc(s,extra){let formatted=norm(s);if(cfg.literalPct)formatted=formatted.replace(/(\d+(?:\.\d+)?)%/g,'($1/100)');if(cfg.leftImplicit)formatted=formatted.replace(/(\d)\s+(?=[a-zA-Z(])/g,'$1*');else formatted=formatted.replace(/\/\s*(\d+(?:\.\d+)?)\s+(pi|e|[a-zA-Z])\b/g,'/($1*$2)');let out=parse(formatted)""")
sub("style();build();tape();E.focus()", "__LIVE__\nstyle();build();tape();E.focus()")
sub("if(!done&&E.value)commit()", "if(!done&&E.value)commit()")
sub("el('details').hidden=false","el('details').hidden=true")
sub("el('details').onclick=details","el('details').onclick=()=>more()")
sub('E.oninput=edit','E.oninput=edit')
sub("el('pretty').onclick=()=>{focusEnd();edit()}", "el('pretty').onclick=()=>{focusEnd();edit()}")
sub('if(e.key===\'Enter\'||e.key===\'=\'&&!e.shiftKey)',"if(e.key==='Enter'||e.key==='='&&!e.shiftKey)")
sub("R.ondblclick=()=>{if(done)details()}","R.ondblclick=()=>more()")
sub("if(e.shiftKey||e.key==='='", "if(e.shiftKey||e.key==='='")
sub('if(done)return','if(done)return') if 'if(done)return' in s else None
sub("function commit(){if(!E.value.trim())return;", "function commit(){if(!E.value.trim())return;")
sub("let y=fmt(value);", "let y=fmt(value);")
sub("function graph(init){","function graph(init){")
sub('</style>',P('live.css').read_text(encoding='utf8')+'\n'+P('slots.css').read_text(encoding='utf8')+'\n</style>')
live=P('live.js').read_text(encoding='utf8')+'\n'+P('slots.js').read_text(encoding='utf8')
live=live.replace("R.innerHTML=resultHTML(x);","R.innerHTML=resultHTML(x);if(cfg.hideDec)R.querySelector('.decimal')?.remove();")
sub('__LIVE__',live.replace('ARTWORK',P('art.json').read_text()))
P('built.html').write_text(s,encoding='utf8')
exec(P('pack.py').read_text().replace('source.html','built.html'))
