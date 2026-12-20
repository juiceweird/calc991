
'use strict';

const $=s=>document.querySelector(s), el=id=>document.getElementById(id), E=el('expr'), R=el('result'), S=$('section'), main=$('main');
const esc=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
function read(k,d){try{return JSON.parse(localStorage.getItem('991.'+k))??d}catch{return d}}
function save(k,d){try{localStorage.setItem('991.'+k,JSON.stringify(d))}catch{toast('Local storage unavailable')}}
let cfg={angle:'DEG',digits:11,theme:0,font:'',format:'Fraction',model:'991 Plus',...read('cfg',{})},historyList=read('history',[]),mem=read('mem',{}),ans=read('ans',0),mode='',done=false,value=0,hIndex=-1,notice,previewTimer,worker;
function toast(t){el('toast').textContent=t;clearTimeout(notice);notice=setTimeout(()=>el('toast').textContent='',2300)}
function icons(k){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+({
menu:'M3 5h18M3 12h18M3 19h18',palette:'M12 2a10 10 0 1 0 0 20c4 0-1-6 4-6h2c6 0 5-14-6-14ZM6 12h1M8 8h1M13 6h1M17 10h1',sigma:'M19 6V4H5l8 8-8 8h14v-2',gear:'M10 2h4l.6 2.7 2 .9 2.6-1.3 2.2 3.5-2.1 2 .1 3 2.2 2-2.2 3.7-2.9-.9-1.9 1.3L14 22h-4l-.7-3.1-2.2-1.1-2.7 1-2-3.6 2-2.4v-2L2.3 8.2l2-3.5 2.9 1L9.4 4.6ZM16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0',calc:'M22 12a10 10 0 1 1-20 0 10 10 0 1 1 20 0ZM6 9h6m-3-3v6m-2 5L17 7m-5 9h6',camera:'M3 6h4l2-3h6l2 3h4v14H3ZM16.5 13a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0',history:'M3 11a9 9 0 1 1 2 7M3 5v6h6m3-4v6l4 2',close:'M5 5l14 14M19 5L5 19',back:'M15 5l-7 7 7 7',left:'M15 5l-7 7 7 7',right:'M9 5l7 7-7 7',up:'M5 15l7-7 7 7',down:'M5 9l7 7 7-7',more:'M12 4v1m0 6v1m0 6v1'})[k]+'"/></svg>'}
const themes=[
['Classic','#45454a','#d2d2d1','#19191c','#818185','#17171b','#b8c2ae','#0c100f','#ffe180','#ff9f9b','#252529','1.2cqw'],
['Graphite','#212329','#383a42','#565961','#51535b','#fff','#b9c3b1','#090c0c','#ffd565','#ff9790','#131417','1.3cqw','#ce4f38'],
['Blueprint','#184379','#17427a','#123466','#24518a','#fff','#ccdfeb','#0a2042','#ffdd74','#ffada2','#90b8de','0'],
['Ivory','#eeece5','#e1dfd8','#4d4c49','#87837a','#242321','#f6f5ee','#141312','#795316','#227245','#a19d93','1.9cqw'],
['Amethyst','#201132','#341957','#472272','#5e3192','#f5eafa','#20132e','#f8eaff','#ffdc80','#75e3da','#9067c9','2.2cqw'],
['Rose','#551535','#611c3c','#862650','#903760','#ffeef6','#381124','#ffeefa','#ffcb71','#83dfde','#d696b6','2.8cqw'],
['Midnight','#08090a','#111215','#17191e','#26282d','#fff','#08090a','#fff','#ffca51','#ff9280','#34363a','1cqw','#ab371c'],
['Emerald','#083932','#175349','#106455','#237866','#fafffc','#d1e9de','#112b21','#ffe286','#ffabab','#629889','1.7cqw']]
for(let [i,name] of ['Ocean','Cobalt','Sapphire','Plum','Grape','Orchid','Cherry','Coral','Copper','Amber','Olive','Forest','Mint','Lagoon'].entries()){
let hue=[190,213,235,267,286,310,347,8,22,40,75,124,159,177][i],c=(sat,l)=>'hsl('+hue+' '+sat+'% '+l+'%)'
themes.push([name,c(44,15),c(43,26),c(50,35),c(40,42),'#fff',c(22,88),c(38,10),'#ffe18c','#ffbdb7',c(44,9),'1.5cqw',c(54,41)])
themes.push([name+' light',c(18,34),c(44,92),c(44,16),c(38,46),c(50,13),c(40,95),c(30,10),'#ffea94','#ffc7bf',c(23,20),'2.4cqw',c(56,42)])}
function style(){let t=themes[cfg.theme]||themes[0];['case','face','digit','op','ink','paper','lcd','gold','rose','line','r','clear'].forEach((k,i)=>main.style.setProperty('--'+k,t[i+1]||t[4]));main.style.setProperty('--font',cfg.font);save('cfg',cfg)}
const funcs='sin cos tan asin acos atan sinh cosh tanh asinh acosh atanh atan2 sec csc cot sqrt cbrt nthRoot exp log log10 log2 log1p abs sign ceil round fix floor gcd lcm mod combinations permutations factorial gamma erf hypot min max sum product mean std variance median mode quantile random randomInt complex arg re im conj norm det inv transpose cross dot trace diag eigs size rank zeros ones identity multiply add subtract divide pow frac simplify numeric derivative'.split(' ').filter(k=>!['simplify','derivative','zeros','ones','identity','numeric'].includes(k))
const norm=s=>String(s).trim().replace(/(\d)\s*mod\s*(?=\d)/gi,'$1 mod ').replace(/[×·]/g,'*').replaceAll('÷','/').replaceAll('−','-').replaceAll('π','pi').replaceAll('√','sqrt').replaceAll('²','^2').replaceAll('³','^3').replace(/\b(Sin|Cos|Tan|Ln|Log|Abs|Sqrt|Exp|Ans)\b/g,x=>x.toLowerCase()).replace(/\blog\(/g,'log10(').replace(/\bln\(/g,'log(').replace(/\blogb\(/g,'log(').replace(/(\d)\s*([a-df-zA-Z])/g,'$1 $2').replace(/(\d)e(?![+\-]?\d)/g,'$1 e').replace(/\s+/g,' ')
function parse(s){if(!s||s.length>1000||/[^\w\s.,+*\/%()!^\[\]-]/.test(s))throw Error('Check the expression')
let tree=math.parse(s),n=0;tree.traverse(a=>{if(++n>400||!['ConstantNode','ParenthesisNode','OperatorNode','SymbolNode','FunctionNode','ArrayNode'].includes(a.type)||a.isFunctionNode&&!funcs.includes(a.name)&&!userFns.some(q=>q.name===a.name)||a.isOperatorNode&&!['+','-','*','/','%','^','!','mod'].includes(a.op))throw Error('Unsupported input')});return tree}
const angle=()=>({DEG:Math.PI/180,RAD:1,GRAD:Math.PI/200})[cfg.angle]
function scope(extra={}){let a=angle(),o={M:0,...mem,ans,Ans:ans,...extra};for(let f of ['sin','cos','tan','sec','cot','csc'])o[f]=x=>{if(f==='tan'&&typeof x==='number'&&Math.abs(Math.cos(x*a))<1e-14)throw Error('Tangent undefined');let v=math[f](math.multiply(x,a));return typeof v==='number'&&Math.abs(v)<1e-15&&Math.abs(x*a)>1?0:v};for(let f of ['asin','acos','atan','arg','atan2'])o[f]=(...x)=>math.divide(math[f](...x),a);for(let {name,expr} of userFns){let compiled=null;o[name]=x=>{if(!compiled)compiled=parse(norm(expr)).compile();return compiled.evaluate({...o,x})}}o.log10=(v,b)=>b===undefined?math.log10(v):math.log(v,b);return o}
function calc(s,extra){let formatted=norm(s);if(cfg.literalPct)formatted=formatted.replace(/(\d+(?:\.\d+)?)%/g,'($1/100)');if(cfg.leftImplicit)formatted=formatted.replace(/(\d)\s+(?=[a-zA-Z(])/g,'$1*');else formatted=formatted.replace(/\/\s*(\d+(?:\.\d+)?)\s+(pi|e|[a-zA-Z])\b/g,'/($1*$2)');let out=parse(formatted).evaluate(scope(extra));if(typeof out==='function'||typeof out==='object'&&!math.isComplex(out)&&!math.isMatrix(out)&&!math.isBigNumber(out)&&!math.isFraction(out)&&!Array.isArray(out))throw Error('Check variables and functions');return out}
function real(s){let x=calc(s);if(!Number.isFinite(x))throw Error('Expected a real number');return x}
function fmt(v){if(typeof v==='string')return v;if(typeof v==='number'){if(!Number.isFinite(v))throw Error('Math error');if(cfg.format==='Fix')return v.toFixed(Math.min(cfg.digits,15));if(cfg.format==='Sci')return v.toExponential(cfg.digits-1)}return math.format(v,{precision:+cfg.digits,lowerExp:-8,upperExp:13})}
function frac(x,tex=false){if(!Number.isFinite(x))return fmt(x);if(Math.abs(x)>1e12)return fmt(x);if(Math.abs(x)>1e-9){
for(let [base,name] of [[Math.PI,tex?'\\pi':'π'],[Math.E,'e'],...[2,3,5,6,7,10,11,13,15].map(n=>[Math.sqrt(n),tex?'\\sqrt{'+n+'}':'√('+n+')'])]){
let q=math.fraction(Math.abs(x)/base)
if(q.n<100&&q.d<100&&Math.abs(Number(q)*base-Math.abs(x))<Math.abs(x)*1e-14){let up=(q.n==1?'':String(q.n))+name;return (x<0?'-':'')+(q.d==1?up:tex?'\\frac{'+up+'}{'+q.d+'}':up+'/'+q.d)}
}}
let f=math.fraction(x);if(f.d==1||f.d>100000||Math.abs(Number(f)-x)>1e-13*Math.abs(x)||f.n==0&&x!==0)return fmt(x);return (x<0?'-':'')+(tex?'\\frac{'+f.n+'}{'+f.d+'}':f.n+'/'+f.d)}
function typeset(t){return katex.renderToString(t,{output:'mathml',displayMode:true,throwOnError:true,trust:false}).replace(/<annotation[^>]*>[\s\S]*?<\/annotation>/g,'')}
function pretty(){let p=el('pretty');try{p.innerHTML=typeset(parse(norm(E.value)).toTex({parenthesis:'keep'}).replaceAll('\\mathrm{log10}','\\log'));p.style.display='block';E.style.display='none'}catch{editable()}}
function editable(){E.style.display='';el('pretty').style.display='none'}
function output(v){R.textContent=fmt(v);if(cfg.format==='Fraction'&&typeof v==='number')R.innerHTML=typeset(frac(v,true));else if(math.isMatrix(v))try{R.innerHTML=typeset(math.parse(fmt(v)).toTex())}catch{}}
function edit(){done=false;editable();el('details').hidden=true;R.textContent='';clearTimeout(previewTimer);if(E.value&&!/random/.test(E.value))previewTimer=setTimeout(()=>{try{output(calc(E.value))}catch{}},135)}
function focusEnd(){editable();E.focus();E.setSelectionRange(E.value.length,E.value.length);E.scrollLeft=E.scrollWidth}
function insert(t){if(done){tape();E.value=/^[+\-−×÷*/^!%]/.test(t)?'Ans':'';focusEnd()}edit();E.focus();E.setRangeText(t,E.selectionStart,E.selectionEnd,'end');E.scrollLeft=E.scrollWidth;edit()}
function recall(t){E.value=t;edit();focusEnd()}
function tape(){el('tape').innerHTML=historyList.slice(0,25).reverse().map(([x,y],i,a)=>'<button data-i="'+(a.length-i-1)+'" data-expr="'+esc(x)+'">'+esc(x)+'<span>'+esc(y)+'</span></button>').join('');el('tape').scrollTop=1e6}
function record(x,y){historyList.unshift([x,y]);historyList.length=Math.min(historyList.length,5000);save('history',historyList);hIndex=-1}
function commit(){if(!E.value.trim())return;if(done&&!E.value.includes('random'))return;if(E.value.includes('=')){solvePage();return}clearTimeout(previewTimer)
try{let x=E.value,n=(x.match(/\(/g)||[]).length-(x.match(/\)/g)||[]).length;if(n>0)x+=')'.repeat(n);value=calc(x);let y=fmt(value);if(done&&!x.includes('random'))return;E.value=x;tape();output(value);ans=value;if(Number.isFinite(ans))save('ans',ans);record(x,y);done=true;pretty();el('details').hidden=true}
catch(e){if(/\b[xyz]\b/.test(E.value)){casPage();return}R.textContent='Math error';toast(e.message.slice(0,95))}}
function move(k){if(k==='up'||k==='down'){hIndex=Math.max(-1,Math.min(historyList.length-1,hIndex+(k==='up'?1:-1)));recall(historyList[hIndex]?.[0]||'');return}if(done){edit();focusEnd()}E.focus();let i=Math.max(0,Math.min(E.value.length,E.selectionStart+(k==='left'?-1:1)));E.setSelectionRange(i,i)}
function setMode(m){mode=mode===m?'':m;for(let k of ['shift','alpha'])$('.'+k)?.classList.toggle('on',mode===k);el('mod').textContent=mode?mode.toUpperCase():mem.M?'M':''}
function build(){main.classList.toggle('compact',cfg.model==='991');
$('nav').innerHTML=[['menu','Menu'],['palette','Themes'],['sigma','Functions'],['gear','Settings'],['calc','Calculator models'],['camera','Scan math'],['history','History'],['angle','Angle unit'],['more','More']].map(([k,n])=>'<button title="'+n+'" aria-label="'+n+'" data-command="'+k+'" class="'+(k==='angle'?'word':'')+'">'+(k==='angle'?cfg.angle:icons(k))+'</button>').join('')+'<div class="mod" id="mod"></div>'
let keypad=[
['SHIFT','@shift','','','','','shift small'],['ALPHA','@alpha','','','','','alpha small'],['MODE','@menu','SETUP','@gear','','','small'],['2nd','@sigma','HELP','@help'],
['CALC','@calcvar','SOLVE','@solve','=','=', 'small'],['∫dx','@integral','d/dx','@diff',';',','],['𝑥<sup>−1</sup>','^(-1)','𝑥!','!','≠','@solve'],['Log<sub>𝑥</sub>𝑦','@log','Σ','@sum','Π','@product','small'],
['<span class="frac">𝑥<span>𝑦</span></span>','÷','a b/c','@mixed','÷R','@remainder'],['√𝑥','√(','³√','cbrt(','mod','@mod'],['𝑥<sup>2</sup>','²','𝑥³','³','‾','@mean'],['𝑥<sup>𝑦</sup>','^','ˣ√','@root','∠','@polar'],['Log','log(','10ˣ','10^(','',''],['Ln','ln(','eˣ','e^(','t','t'],
['(−)','−','∠','@polar','a','a'],['° ′ ″','@dms','FACT','@factors','b','b'],['hyp','@hyp','|𝑥|','abs(','c','c'],['Sin','sin(','Sin⁻¹','asin(','d','d'],['Cos','cos(','Cos⁻¹','acos(','e','e'],['Tan','tan(','Tan⁻¹','atan(','f','f'],
['RECALL','@recall','STO','@store','i','i','small'],['ENG','@eng','←','@engback','j','i'],['(','(','%','%','x','x'],[')',')',',',',','y','y'],['S⇔D','@fraction','a b/c','@mixed','z','z','small'],['M+','@mplus','M−','@mminus','M','M'],
['7','7','CONST','@constants','π','π'],['8','8','CONV','@units','e','e'],['9','9','CLR','@clear','i','i'],['DEL','@del','PREV','@undo','','','ac small'],['AC','@ac','CLR','@clear','','','ac small'],
['4','4','MATRIX','@matrix','A','A'],['5','5','VECTOR','@vector','B','B'],['6','6','STAT','@stats','C','C'],['×','×','nPr','@npr','D','D','op'],['÷','÷','nCr','@ncr','E','E','op'],
['1','1','CMPLX','@complex','F','F'],['2','2','BASE','@base','G','G'],['3','3','TABLE','@table','H','H'],['+','+','Pol','@polar','I','i','op'],['−','−','Rec','@rect','J','J','op'],
['0','0','COPY','@copy','PASTE','@paste'],['.','.','Ran#','random()','RanInt','randomInt('],['Exp','×10^','π','π','e','e','small'],['Ans','Ans','DRG','@angle','%','%','op small'],['=','@equal','≈','@equal',':',',','op']]
if(cfg.model==='300 Plus'){keypad[5]=['%','%','√','√('];keypad[7]=['π','π','e','e']}
if(cfg.model==='115 Plus'){keypad[4]=['STAT','@stats','SOLVE','@solve'];keypad[7]=['MAT','@matrix','VEC','@vector']}
if(cfg.model==='84 Plus'){keypad[4]=['Y=','@graph','SOLVE','@solve'];keypad[5]=['Plot','@graph','d/dx','@diff'];keypad[7]=['Table','@table','Σ','@sum','Π','@product','small']}
el('pad').innerHTML='<div class="arrows">'+['up','left','equal','right','down'].map(k=>'<button aria-label="'+k+'" data-command="'+k+'">'+(k==='equal'?'OK':icons(k))+'</button>').join('')+'</div>'+keypad.map(([label,t,a='',s='',b='',u='',cl=''],i)=>'<div class="slot '+(i>=26?'big':'')+'"><div class="legend">'+a+'<b>'+b+'</b></div><button class="key '+cl+'" data-t="'+t+'" data-shift="'+s+'" data-alpha="'+u+'" title="'+[a&&'Shift '+a,b&&'Alpha '+b].filter(Boolean).join(' · ')+'">'+label+'</button></div>').join('');setMode('')}

let actions=[],backTo=null,screen='',cleanup=()=>{}
function bind(f){return ' data-a="'+(actions.push(f)-1)+'"'}
function btn(label,f,cl=''){return '<button class="'+cl+'"'+bind(f)+'>'+label+'</button>'}
const row=(...a)=>'<div class="row">'+a.join('')+'</div>',grid=a=>'<div class="grid">'+a.join('')+'</div>',field=(id,label,v='',area=false)=>'<label>'+esc(label)+(area?'<textarea id="'+id+'">'+esc(v)+'</textarea>':'<input id="'+id+'" spellcheck=false value="'+esc(v)+'">')+'</label>',sel=(id,label,options,v)=>'<label>'+label+'<select id="'+id+'">'+options.map(x=>'<option '+(x==v?'selected':'')+'>'+esc(x)+'</option>').join('')+'</select></label>',v=id=>el(id).value,run=(f,label='Calculate')=>row(btn(label,()=>{try{let r=f();if(r!==undefined)showOut(r)}catch(e){errorOut(e)}},'primary'))+'<div id="out" class="out"></div>'
function showOut(x){el('out').textContent=String(x);if(String(x).length<1000)el('out').insertAdjacentHTML('beforeend','<br>'+btn('Copy',()=>copy(String(x)))+' '+(!/[=∠\n]/.test(String(x))?btn('Use result',()=>{closePage();recall(String(x))}):''))}
function errorOut(e){if(el('out'))el('out').textContent=e.message||e;else toast(e.message||e)}
function stop(){cleanup();cleanup=()=>{};if(worker){worker.terminate();worker=null}}
function page(title,html,back=menu){stop();screen=title;backTo=back;el('veil').className='show';$('header').innerHTML=(back?btn(icons('back'),back):'')+'<span>'+title+'</span>'+btn(icons('close'),closePage);S.innerHTML=html;S.scrollTop=0;E.blur()}
function closePage(){screen='';stop();el('veil').className='';S.innerHTML='';if(!done)E.focus();actions=[]}
function use(x){closePage();insert(x)}
function copy(x){navigator.clipboard.writeText(x).then(()=>toast('Copied'),()=>toast('Select the text and press Ctrl+C'))}
function list(items,fn){return items.map(([name,x])=>btn('<small>'+esc(name)+'</small>'+esc(x),()=>fn(x,name),'item')).join('')}
let userFns=read('functions',[])
function customFns(){
page('User functions','<small>Define a function of x, then use its name in expressions and on graphs.</small>'+field('ufname','Name','mySquare')+field('ufexpr','f(x)','x^2')+row(btn('Save function',()=>{
let name=v('ufname'),expr=v('ufexpr')
if(!/^[a-zA-Z][a-zA-Z0-9]{0,14}$/.test(name)||name in math||name in mem||[...funcs,'ln','logb','ans','Ans','x','t'].includes(name))return toast('Choose a new function name.')
try{let node=parse(norm(expr));node.traverse(n=>{if(n.isSymbolNode&&![...funcs,'x','pi','e','i'].includes(n.name))throw Error('Use only x, built-in functions and constants.')})
userFns=userFns.filter(q=>q.name!==name);userFns.push({name,expr});save('functions',userFns);customFns()}catch(e){toast(e.message)}},'primary'))+
userFns.map(({name,expr},i)=>row(btn(esc(name)+'(x) = '+esc(expr),()=>use(name+'(')),btn('Delete',()=>{userFns.splice(i,1);save('functions',userFns);customFns()}))).join(''))
}
function notebook(){
page('Notebook','<small>Enter one expression or variable assignment per line. Values stay local to this notebook. The text is saved on this PC.</small>'+field('note','Calculations',read('note','r = 3\narea = pi*r^2\n2*pi*r'),true)+run(()=>{
let vars={},lines=[],n=0
for(let t of v('note').split('\n')){n++;if(!t.trim())continue
try{let m=t.match(/^\s*([a-zA-Z][a-zA-Z0-9]*)\s*=\s*(.+)$/),x=calc(m?m[2]:t,vars)
if(m){if(m[1] in math||m[1] in Object.prototype)throw Error('Reserved name');vars[m[1]]=x}vars.ans=x;lines.push((m?m[1]:t)+' = '+fmt(x))}catch(e){throw Error('Line '+n+' · '+e.message)}}
return lines.join('\n')},'Run')+row(btn('Export',()=>download('notebook.txt',v('note')))))
el('note').rows=7;el('note').oninput=()=>save('note',v('note'))
}

function menu(){page('Mode',grid([
['1','Calculate','close'],['𝑎 + 𝑏𝑖','Complex','complex'],['101','Base-N','base'],['𝑥 =','Equation','solve'],['[ ]','Matrix','matrix'],['𝒗','Vector','vector'],['σ','Statistics','stats'],['𝑓(𝑥)','Table','table'],['∿','Graph 84 Plus','graph'],['∫','Calculus & CAS','cas'],['⇄','Unit conversion','units'],['𝑐','Constants','constants'],['Σ','Functions','sigma'],['π','Formulas','formulas'],['ƒ','User functions','customFns'],['≡','Notebook','notebook'],['𝑀','Variables','recall'],['⚙','Setup','gear']
].map(([icon,name,k])=>btn('<em>'+icon+'</em>'+name,()=>command(k))))+row(btn('Calculator model',models),btn('Help',help)),null)}
function models(){page('Calculator model',grid(['300 Plus','115 Plus','991','991 Plus','84 Plus'].map(k=>btn(k,()=>{cfg.model=k;style();build();closePage();if(k==='84 Plus')graph()},cfg.model===k?'primary':'')))+'<small>Models share the desktop calculation engine. The 84 Plus adds graph shortcuts.</small>')}
function settings(){page('Setup',sel('ang','Angle unit',['DEG','RAD','GRAD'],cfg.angle)+sel('form','Result format',['Auto','Fraction','Fix','Sci'],cfg.format)+sel('digit','Digits',Array.from({length:15},(_,i)=>i+1),cfg.digits)+sel('ft','Key and input font',['Default','Arial','Cambria Math','Consolas','Georgia','Segoe UI','Verdana'],cfg.font||'Default')+row(btn('Themes',palette),btn('High precision',precision))+row(btn('Apply',()=>{Object.assign(cfg,{angle:v('ang'),digits:+v('digit'),format:v('form'),font:v('ft')==='Default'?'':v('ft')});style();build();closePage();if(done)output(value);else edit()},'primary')))}
function palette(){page('Themes',grid(themes.map(([n,c,f,d,o],i)=>btn('<div style="padding:12px;border-radius:5px;margin-bottom:5px;background:'+c+'">'+[f,d,o].map(x=>'<span style="background:'+x+';display:inline-block;border-radius:4px;width:28%;margin:2%;height:20px"></span>').join('')+'</div>'+n,()=>{cfg.theme=i;style();closePage()},cfg.theme===i?'primary':''))))}
function hist(){let draw=q=>{el('hist').innerHTML=list(historyList.filter(a=>a.join(' ').toLowerCase().includes(q.toLowerCase())).slice(0,200),(_,x)=>{closePage();recall(x)})||'No matches'};page('History',field('search','Search '+historyList.length+' calculations')+row(btn('Export CSV',()=>download('history.csv',historyList.map(a=>a.map(x=>'"'+(/^[=+@-]/.test(x)?"'":'')+x.replaceAll('"','""')+'"').join(',')).join('\r\n'))),btn('Clear history',()=>confirmClear('history')))+'<div id="hist"></div>');draw('');el('search').oninput=()=>draw(v('search'))}
function download(n,t){let a=document.createElement('a');a.download=n;a.href=URL.createObjectURL(new Blob([t],{type:'text/plain'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)}
function confirmClear(k){page('Clear '+k+'?',row(btn('Cancel',closePage),btn('Clear',()=>{if(k==='history'){historyList=[];save('history',[]);tape()}else{mem={};save('mem',{});setMode('')}closePage()},'primary')))}
function vars(store=false){page(store?'Store value':'Recall',field('name','Variable name','x')+field('val','Expression',done?fmt(value):E.value||'0')+row(btn('Store',()=>{try{let k=v('name');if(!/^[a-zA-Z][a-zA-Z0-9]{0,12}$/.test(k)||[...funcs,'pi','e','i','ans','Ans','constructor'].includes(k))throw Error('Choose a different variable name');mem[k]=real(v('val'));save('mem',mem);closePage();setMode('');toast(k+' = '+fmt(mem[k]))}catch(e){toast(e.message)}},'primary'),btn('Clear variables',()=>confirmClear('variables')))+list(Object.entries(mem).map(([k,x])=>[k,fmt(x)]),(_,k)=>use(k)))}
function recurring(x){
let f=math.fraction(Math.abs(x));if(f.d>500||f.d===1n||Math.abs(Number(f)-Math.abs(x))>1e-14)return null
let rem=f.n%f.d,str='',seen=new Map()
while(rem&&!seen.has(rem)&&str.length<60){seen.set(rem,str.length);rem*=10n;str+=rem/f.d;rem%=f.d}
if(!seen.has(rem))return null
return (x<0?'-':'')+String(f.n/f.d)+'.'+str.slice(0,seen.get(rem))+str.slice(seen.get(rem)).split('').map(c=>c+'\u0305').join('')}
function details(){if(!done)return;let x=value,a=[['Input expression',E.value],['Calculated result',fmt(x)]];if(Number.isFinite(x)){a.push(['Fraction or exact form',frac(x)],['Percentage',fmt(x*100)+'%'],['DMS',dms(x)],['Scientific notation',x.toExponential(9)]);if(Math.abs(x)<1e10&&recurring(x))a.push(['Repeating decimal',recurring(x)]);if(Number.isSafeInteger(x)){if(x>0&&x<1000000){let d=[];for(let i=1;i<=Math.sqrt(x);i++)if(x%i===0){d.push(i);if(i*i!==x)d.push(x/i)}a.push(['Divisors',d.sort((a,b)=>a-b).join(', ')])}a.push(['Binary',x.toString(2)],['Octal',x.toString(8)],['Hexadecimal',x.toString(16).toUpperCase()]);if(x>1&&x<1e12)a.push(['Prime factorization',factors(x)])}}else if(math.isComplex(x))a.push(['Polar',fmt(math.abs(x))+' ∠ '+fmt(math.arg(x)/angle())]);page('Result format',list(a,x=>copy(x))+row(btn('Graph',graph),btn('High precision',precision)),null)}
function factors(x){if(!Number.isInteger(x)||x<2||x>=1e12)throw Error('Use an integer from 2 to 999999999999');let a=[];for(let j=2;j*j<=x;j++){let n=0;while(x%j===0){x/=j;n++}if(n)a.push(j+(n>1?'^'+n:''))}if(x>1)a.push(x);return a.join(' × ')}
function dms(x){let s=Math.round(Math.abs(x)*3600000000)/1e6;return (x<0?'−':'')+Math.floor(s/3600)+'° '+Math.floor(s%3600/60)+'′ '+Number((s%60).toFixed(6))+'″'}
function functionsPage(group,category){let a=group||[...userFns.map(q=>q.name),...funcs];page(category||(group?'Hyperbolic':'Functions'),field('find','Search functions')+'<div id="fn"></div>');function draw(){el('fn').innerHTML=grid(a.filter(x=>x.toLowerCase().includes(v('find').toLowerCase())).map(x=>btn(esc(x==='log'?'ln':x==='log10'?'log':x)+'( )',()=>use((x==='log'?'ln':x==='log10'?'log':x)+'('))))}draw();el('find').oninput=draw}
const constants=[['π','pi'],['Euler’s number','e'],['Golden ratio','(1+√(5))/2'],['Speed of light · m/s','299792458'],['Planck constant · J s','6.62607015e-34'],['Reduced Planck constant · J s','1.054571817e-34'],['Elementary charge · C','1.602176634e-19'],['Gravitation · N m²/kg²','6.67430e-11'],['Standard gravity · m/s²','9.80665'],['Boltzmann constant · J/K','1.380649e-23'],['Avogadro constant · mol⁻¹','6.02214076e23'],['Gas constant · J/(mol K)','8.314462618'],['Electron mass · kg','9.1093837e-31'],['Proton mass · kg','1.672621926e-27'],['Standard atmosphere · Pa','101325'],['Astronomical unit · m','149597870700']]
function consts(){page('Constants',list(constants.concat(read('custom',[])),x=>use('('+x+')'))+field('cn','New constant name')+field('cx','Value')+row(btn('Save',()=>{let a=read('custom',[]);if(!v('cn'))return;try{a.push([v('cn'),String(real(v('cx')))]);save('custom',a);consts();S.scrollTop=S.scrollHeight}catch(e){toast(e.message)}})))}
function formulas(){page('Formulas',list([['Circle · area','π*r^2'],['Circle · circumference','2*π*r'],['Triangle · area','b*h/2'],['Sphere · volume','4*π*r^3/3'],['Sphere · area','4*π*r^2'],['Cylinder · volume','π*r^2*h'],['Hypotenuse','√(a^2+b^2)'],['Quadratic · positive branch','(-b+√(b^2-4*a*c))/(2*a)'],['Quadratic · negative branch','(-b-√(b^2-4*a*c))/(2*a)'],['Cosine rule','√(a^2+b^2-2*a*b*cos(x))'],['Kinetic energy','m*v^2/2'],['Momentum','m*v'],['Potential energy','m*g*h'],['Ohm’s law','I*R'],['Power','V*I'],['Mass–energy','m*299792458^2'],['Compound interest','P*(1+r/n)^(n*t)']],x=>{closePage();recall(x);calcvar()}))}
function calcvar(){let expression=E.value||'a*x+b',names;try{names=[...new Set(parse(norm(expression)).filter(n=>n.isSymbolNode&&![...funcs,'pi','e','i','ans'].includes(n.name)).map(n=>n.name))]}catch(e){toast(e.message);return}page('CALC',field('ex','Expression',expression)+names.map((n,i)=>field('v'+i,n,mem[n]??0)).join('')+run(()=>fmt(calc(v('ex'),Object.fromEntries(names.map((n,i)=>[n,real(v('v'+i))]))))))}
function units(){let groups={Length:'mm cm m km in ft yd mi nmi',Area:'mm^2 cm^2 m^2 km^2 in^2 ft^2 acre ha',Volume:'ml l m^3 gal',Mass:'mg g kg oz lb tonne',Temperature:'degC degF K',Time:'ns ms s min h day week',Speed:'m/s km/h mi/h ft/s',Pressure:'Pa kPa bar atm psi',Energy:'J kJ cal kcal Wh kWh eV',Power:'W kW hp',Angle:'deg rad grad',Data:'bit byte kB MB GB KiB MiB GiB'}
page('Unit conversion',sel('quantity','Quantity',Object.keys(groups))+field('num','Value','1')+'<div id="pairs"></div>'+run(()=>fmt(math.unit(real(v('num')),v('from')).toNumber(v('to'))),'Convert'))
function change(){let a=groups[v('quantity')].split(' ');el('pairs').innerHTML=row(sel('from','From',a),sel('to','To',a,a[1]));el('out').textContent=''}el('quantity').onchange=change;change()}
function base(){page('Base-N',sel('radix','Input',['Decimal','Binary','Octal','Hexadecimal'])+field('num','Integer','255')+run(()=>{let s=v('num').trim(),x=BigInt(['','0b','0o','0x'][el('radix').selectedIndex]+s.replace(/^-/,'').replace(/^0[xob]/i,''))*(s.startsWith('-')?-1n:1n);return ['DEC   '+x,'BIN   '+x.toString(2),'OCT   '+x.toString(8),'HEX   '+x.toString(16).toUpperCase()].join('\n')}))}
function complex(){page('Complex',field('ex','Use i for the imaginary unit',E.value||'(3+2i)*(5-3i)')+run(()=>{let z=calc(v('ex'));return 'Rectangular   '+fmt(z)+'\nPolar   '+fmt(math.abs(z))+' ∠ '+fmt(math.arg(z)/angle())+' '+cfg.angle+'\nConjugate   '+fmt(math.conj(z))}))}
function paired(k){let [title,a,b,f]={
log:['Logarithm','Value','Base',(x,y)=>math.log(x,y)],root:['Root','Value','Index',(x,y)=>math.nthRoot(x,y)],ncr:['Combinations','n','r',math.combinations],npr:['Permutations','n','r',math.permutations],mod:['Modulo','Dividend','Divisor',math.mod],remainder:['Division','Dividend','Divisor',(x,y)=>Math.trunc(x/y)+' R '+x%y],polar:['Polar','x','y',(x,y)=>fmt(Math.hypot(x,y))+' ∠ '+fmt(Math.atan2(y,x)/angle())],rect:['Rectangular','Radius','Angle',(x,y)=>[x*Math.cos(y*angle()),x*Math.sin(y*angle())]]}[k];page(title,row(field('a',a,E.value||'8'),field('b',b,k==='log'?10:2))+run(()=>{let x=f(real(v('a')),real(v('b')));return typeof x==='string'?x:fmt(x)}))}

function arr(x){let rows=x.trim().split(/[;\n]+/).map(r=>r.trim().split(/[,\s]+/).map(real));if(rows.length>50||rows.some(a=>a.length>50||a.length!==rows[0].length))throw Error('Use equal-length rows of up to 50 values');return rows}
function matrix(vector=false){page(vector?'Vector':'Matrix','<small>Separate values with spaces. Start a new row with Enter or a semicolon.</small>'+row(field('ma','A',vector?'1 2 3':'2 1\n1 3',true),field('mb','B',vector?'4 5 6':'1 0\n0 1',true))+sel('op','Operation',vector?['Dot product','Cross product','A + B','A − B','Magnitude A','Angle']:['A × B','A + B','A − B','Determinant A','Inverse A','Transpose A','Trace A','Eigenvalues A','Eigenvectors A','Solve Ax = B'])+run(()=>{let a=arr(v('ma')),b=arr(v('mb'));if(vector){a=a.flat();b=b.flat()}let r=(vector?[()=>math.dot(a,b),()=>math.cross(a,b),()=>math.add(a,b),()=>math.subtract(a,b),()=>math.norm(a),()=>Math.acos(math.dot(a,b)/math.norm(a)/math.norm(b))/angle()]:[()=>math.multiply(a,b),()=>math.add(a,b),()=>math.subtract(a,b),()=>math.det(a),()=>math.inv(a),()=>math.transpose(a),()=>math.trace(a),()=>math.eigs(a).values,()=>math.eigs(a).eigenvectors.map(x=>x.vector),()=>math.lusolve(a,b)])[el('op').selectedIndex]();return fmt(r).replaceAll('], [','],\n [')}))}
function stats(){page('Statistics',field('xs','x values','1 2 3 4 5',true)+field('ys','y values for linear regression (optional)','',true)+run(()=>{let x=arr(v('xs').replace(/[\n;]/g,' '))[0],a=['n = '+x.length,...[['Mean',math.mean(x)],['Σx',math.sum(x)],['Σx²',math.dot(x,x)],['Population σ',math.std(x,'uncorrected')],['Sample s',math.std(x)],['Median',math.median(x)],['Minimum',math.min(x)],['Maximum',math.max(x)]].map(([k,y])=>k+' = '+fmt(y))];if(v('ys').trim()){let y=arr(v('ys').replace(/[\n;]/g,' '))[0];if(y.length!==x.length)throw Error('Match the number of x and y values');let u=math.subtract(x,math.mean(x)),w=math.subtract(y,math.mean(y)),m=math.dot(u,w)/math.dot(u,u);a.push('Slope = '+fmt(m),'Intercept = '+fmt(math.mean(y)-m*math.mean(x)),'r = '+fmt(math.dot(u,w)/math.norm(u)/math.norm(w)))}return a.join('\n')}))}
function compiled(s){let f=parse(norm(s)).compile(),o=scope();return x=>{o.x=x;o.t=x;let r=f.evaluate(o);if(!Number.isFinite(r))throw Error('Undefined at '+x);return r}}
function sequence(k='table'){page(({table:'Function table',sum:'Summation Σ',product:'Product Π',integral:'Definite integral',diff:'Derivative'})[k],field('fx','f(x)',E.value.includes('x')?E.value:'x^2')+row(field('lo',k==='diff'?'At x':'Start',k==='diff'?2:0),k==='diff'?'':field('hi','End',k==='integral'?1:10),k==='table'?field('step','Step',1):'')+run(()=>{let f=compiled(v('fx')),a=real(v('lo'));if(k==='diff'){let h=1e-5*Math.max(1,Math.abs(a));return fmt((f(a-2*h)-8*f(a-h)+8*f(a+h)-f(a+2*h))/(12*h))}let b=real(v('hi'));if(k==='integral'){let n=2048,h=(b-a)/n,s=f(a)+f(b);for(let i=1;i<n;i++)s+=(i%2?4:2)*f(a+i*h);return fmt(s*h/3)}let h=k==='table'?real(v('step')):1,n=(b-a)/h;if(!Number.isFinite(n)||n<0||n>5000)throw Error('Choose a valid step and at most 5,001 rows');let a1=k==='product'?1:0,t=['x        f(x)'];for(let i=0;i<=n+1e-10;i++){let x=a+i*h,y=f(x);if(k==='table')t.push(fmt(x)+'       '+fmt(y));else if(k==='sum')a1+=y;else a1*=y}return k==='table'?t.join('\n'):fmt(a1)})+row(btn('Symbolic calculation',casPage),btn('Graph',()=>graph(v('fx')))))}
function precision(){page('High precision',field('bexpr','Expression · radians',E.value||'pi')+sel('digits','Significant digits',[20,30,50,100,250,500],100)+run(()=>compute('big',v('bexpr'),+v('digits'))))}
function casPage(){page('Calculus & algebra',sel('action','Operation',['Differentiate','Integrate','Expand','Factor','Simplify','Solve','Limit'])+field('sym','Expression · radians',E.value||'x^3+2*x')+row(field('var','Variable','x'),field('at','Limit point','0'))+run(()=>compute(v('action'),v('sym'),0,v('var'),v('at')))+grid([btn('Definite integral',()=>sequence('integral')),btn('Derivative at x',()=>sequence('diff')),btn('Summation',()=>sequence('sum')),btn('Product',()=>sequence('product'))]))}
function solvePage(){page('Equation',field('eq','Equation in x',E.value.includes('x')?E.value:'2x^3+x^2-13x+6=0')+run(()=>compute('Solve',v('eq'),0,'x'),'Solve')+row(btn('Linear system',systemPage),btn('Graph',()=>graph(v('eq').split('=')[0]))))}
function systemPage(){page('Simultaneous equations',field('sys','Coefficients and right side, one equation per row','2 1 7\n1 -1 2',true)+run(()=>{let a=arr(v('sys'));if(a[0].length!==a.length+1)throw Error('Use n rows and n + 1 columns');let b=a.map(r=>r.pop());return math.lusolve(a,b).map(([x],i)=>'x'+(i+1)+' = '+fmt(x)).join('\n')}))}
function compute(op,raw,digits=0,key='x',at=0){
let s=norm(raw);if(!/^[a-zA-Z]$/.test(key)||s.length>450||s.split('=').length>2)throw Error('Check expression and variable')
for(let p of s.split('='))parse(p)
if(op==='Limit')at=real(at)
if(worker)worker.terminate()
el('out').textContent='Calculating…'
let blob=new Blob([op==='Solve'?el('mathjs').textContent+'\n':'',el(op==='big'?'mathjs':'casjs').textContent,'\n',el('worker').textContent],{type:'text/javascript'}),url=URL.createObjectURL(blob),w=worker=new Worker(url);URL.revokeObjectURL(url)
let timer=setTimeout(()=>{if(worker===w){w.terminate();errorOut('Calculation timed out. Try a simpler expression.')}},8000)
w.onmessage=e=>{clearTimeout(timer);w.terminate();if(w!==worker)return;let {result,error}=e.data;if(error)errorOut(error);else{showOut(result);record(raw,result)}};w.onerror=e=>{clearTimeout(timer);errorOut(e.message||'Could not evaluate expression')};w.postMessage({op,s,digits,key,at})}
function graph(init){if(typeof init!=='string')init=E.value.includes('x')?E.value.split('=')[0]:'x^2-4'
page('Graph 84 Plus',sel('kind','Plot',['Cartesian','Polar','Parametric','Implicit'])+row(field('f1','y₁ =',init),field('f2','y₂ =',''))+'<canvas id="plot"></canvas><small id="trace">Drag to pan · Scroll to zoom · Point to trace</small>'+row(btn('−',()=>zoom(1.4)),btn('+',()=>zoom(1/1.4)),btn('Reset',()=>{cx=cy=0;range=12;draw()}),btn('Plot',()=>update(),'primary'))+row(btn('Roots',()=>analyse('roots')),btn('Min / Max',()=>analyse('extrema')),btn('Tangent',()=>analyse('tangent')))+'<div id="out" class="out"></div>')
let c=el('plot'),g=c.getContext('2d'),cx=0,cy=0,range=12,drag=null,F=[],type=0,tan=null,last=1
let W,H,scale,X=x=>W/2+(x-cx)*scale,Y=y=>H/2-(y-cy)*scale,inv=i=>cx+(i-W/2)/scale
function val(f,x){try{return f(x)}catch{return NaN}}
function zoom(m){range=Math.min(1e6,Math.max(1e-5,range*m));draw()}
function update(){try{type=el('kind').selectedIndex;tan=null;F=[compiled(v('f1'))];if(v('f2'))F.push(compiled(v('f2')));if(type===2&&F.length<2)throw Error('Enter x(t) and y(t)');if(type===3){let f=parse(norm(v('f1'))).compile(),o=scope();F=[(x,y)=>{o.x=x;o.y=y;return f.evaluate(o)}]}el('out').textContent='';draw()}catch(e){errorOut(e)}}
el('kind').onchange=()=>{let t=el('kind').selectedIndex;let [a,b,d,e]=[['y₁ =','y₂ =','x^2-4',''],['r(t) =','r₂(t) =','3*cos(3*t)',''],['x(t) =','y(t) =','3*cos(t)','2*sin(t)'],['f(x,y) = 0','','x^2+y^2-9','']][t];for(let [k,l,z] of [['f1',a,d],['f2',b,e]]){let p=el(k).parentNode;p.firstChild.nodeValue=l||' ';p.style.display=l?'':'none';el(k).value=z}update()}
function draw(){W=c.clientWidth;H=c.clientHeight;if(!W||!H)return;c.width=W*2;c.height=H*2;g.scale(2,2);scale=W/range;let step=10**Math.floor(Math.log10(50/scale));while(step*scale<30)step*=2
g.fillStyle='#505661';g.font='11px Segoe UI'
function line(x,y,u,w,color){g.beginPath();g.strokeStyle=color;g.moveTo(x,y);g.lineTo(u,w);g.stroke()}
for(let i=Math.floor(inv(0)/step),n=0;n<W/(step*scale)+2;i++,n++){let x=i*step;line(X(x),0,X(x),H,'#e0e2e8');g.fillText(+x.toPrecision(5),X(x)+2,Math.min(H-4,Math.max(14,Y(0)+14)))}
for(let i=Math.floor((cy-H/scale/2)/step),n=0;n<H/(step*scale)+2;i++,n++){let y=i*step;line(0,Y(y),W,Y(y),'#e0e2e8');if(i)g.fillText(+y.toPrecision(5),Math.max(2,Math.min(W-28,X(0)+4)),Y(y)-3)}
line(X(0),0,X(0),H,'#777e8a');line(0,Y(0),W,Y(0),'#777e8a')
if(type===3){let f=F[0];g.fillStyle='#1759bf';let prev=[];for(let y=0;y<H;y+=2){let last;for(let x=0;x<W;x+=2){let a;try{a=f(inv(x),cy+(H/2-y)/scale)}catch{return}if(a*last<=0||a*prev[x]<=0)g.fillRect(x-1,y-1,2.3,2.3);last=prev[x]=a}}return}
g.lineWidth=2;let lines=type===2?[F[0]]:tan?[...F,tan]:F;lines.forEach((f,i)=>{g.beginPath();g.strokeStyle=f===tan?'#178650':i?'#da3948':'#195bc2';let old;for(let j=0;j<=1200;j++){let t=j/1200*2*Math.PI,x=inv(j*W/1200),y=val(f,x);if(type===1){let r=val(f,t/angle());x=r*Math.cos(t);y=r*Math.sin(t)}if(type===2){x=val(f,t/angle());y=val(F[1],t/angle())}if(Number.isFinite(x+y)){if(Math.abs(old-Y(y))<H)g.lineTo(X(x),Y(y));else g.moveTo(X(x),Y(y))}old=Y(y)}g.stroke()})}
function analyse(k){if(type!==0)return errorOut('Choose a Cartesian graph.');let f=F[0],h=range/2000,items=[],df=x=>(val(f,x+h/100)-val(f,x-h/100))/(h/50)
if(k==='tangent'){let x=last,m=df(x),b=val(f,x)-m*x;if(!Number.isFinite(m+b))return errorOut('Choose another point');tan=t=>m*t+b;draw();return showOut('y = '+fmt(m)+'x + ('+fmt(b)+')')}
let fn=k==='roots'?x=>val(f,x):df
for(let j=0;j<2000&&items.length<20;j++){let x=cx-range/2+j*h,y=x+h;if(fn(x)*fn(y)>0)continue;for(let q=0;q<32;q++){let mid=(x+y)/2;if(fn(x)*fn(mid)<=0)y=mid;else x=mid}if(Math.abs(fn(x))<1e-5&&(!items.length||Math.abs(items.at(-1)-x)>h/2))items.push(x)}
showOut(items.map(x=>'('+Number(x.toPrecision(7))+', '+Number(val(f,x).toPrecision(7))+')').join('\n')||'No points detected in view')}
c.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.2:1/1.2)};c.onpointerdown=e=>{drag=[e.clientX,e.clientY,cx,cy];c.setPointerCapture(e.pointerId)};c.onlostpointercapture=()=>drag=null
c.onpointermove=e=>{if(drag){cx=drag[2]-(e.clientX-drag[0])/scale;cy=drag[3]+(e.clientY-drag[1])/scale;draw()}if(type===0){last=inv(e.offsetX);el('trace').textContent='x = '+last.toPrecision(6)+'   y = '+val(F[0],last).toPrecision(6)}}
let ro=new ResizeObserver(draw);ro.observe(c);cleanup=()=>ro.disconnect();update()}

function help(){page('Help','<b>Keyboard</b><p>Enter or = calculates. Escape closes a menu or clears the line. Use ↑ and ↓ for history. Click a finished expression to edit it.</p><b>Key colors</b><p>Press Shift for a gold label or Alpha for a violet label. The modifier applies to the next key. S⇔D switches fractions and decimals.</p><b>Expressions</b><p>Try sin(30), log(100), ln(e), sqrt(2), 5!, 2^8, (3+2i)*(5-3i), or x^2-4=0. Use commas between arguments. Press CALC to set variables.</p><b>Precision</b><p>Standard mode uses floating-point arithmetic. Choose High precision for more digits. Symbolic and high-precision functions use radians. Integrals, graph points and derivatives are numerical estimates.</p>'+row(btn('Functions',()=>functionsPage()),btn('Mode',modes)))}
function scan(){page('Scan math','<small>Choose a cropped image with one printed expression. Check the recognized text before calculating. Windows OCR works best on a single line.</small>'+row(btn('Choose image',()=>window.chrome?.webview?window.chrome.webview.postMessage('scan'):toast('Open Calc991.exe to use Windows OCR'),'primary'))+field('ocr','Expression','',true)+row(btn('Use expression',()=>{let x=v('ocr');closePage();recall(x)})))}
window.chrome?.webview?.addEventListener('message',e=>{if(el('ocr'))el('ocr').value=e.data.replace(/[‐‑–—]/g,'-').replace(/(\d)\s*[xX]\s*(?=\d)/g,'$1×')})
function more(){page('More',grid([['History',hist],['User functions',customFns],['Notebook',notebook],['Result format',()=>done?details():settings()],['High precision',precision],['Factorization',()=>command('factors')],['Variables',()=>vars()],['Themes',palette],['Settings',settings],['Help',help]].map(([k,f])=>btn(k,f))),null)}
function command(k){
try{
let pages={menu,customFns,notebook,gear:settings,calc:models,palette,camera:scan,history:hist,more,close:closePage,calcvar,help,sigma:()=>functionsPage(),hyp:()=>functionsPage(['sinh','cosh','tanh','asinh','acosh','atanh']),solve:solvePage,cas:casPage,graph:()=>graph(),matrix:()=>matrix(),vector:()=>matrix(true),base,complex,stats,units,constants:consts,formulas,store:()=>vars(true),recall:()=>vars(),clear:()=>confirmClear('variables')}
if(pages[k])return pages[k]()
if(['log','root','npr','ncr','remainder','mod','polar','rect'].includes(k))return paired(k)
if(['diff','integral','table','sum','product'].includes(k))return sequence(k)
if(['left','right','up','down'].includes(k))return move(k)
if(k==='alpha'||k==='shift')return setMode(k)
if(k==='equal')return commit()
if(k==='angle'){cfg.angle={DEG:'RAD',RAD:'GRAD',GRAD:'DEG'}[cfg.angle];style();build();if(E.value){focusEnd();edit()}return}
if(k==='undo'){if(historyList[0])recall(historyList[0][0]);return}
if(k==='ac'){setMode('');recall('');el('tape').innerHTML='';hIndex=-1;return}
if(k==='del'){if(done)focusEnd();let a=E.selectionStart,b=E.selectionEnd;E.setRangeText('',a===b?Math.max(0,a-1):a,b,'end');edit();E.focus();return}
if(k==='copy')return copy(done?fmt(value):E.value)
if(k==='paste')return navigator.clipboard.readText().then(insert).catch(()=>toast('Use Ctrl+V to paste'))
if(k==='mean')return insert('mean(')
if(k==='factors'&&!E.value)return page('Prime factorization',field('num','Integer','36')+run(()=>factors(real(v('num')))))
let x=done?value:real(E.value||'0')
if(k==='mplus'||k==='mminus'){if(!Number.isFinite(x))throw Error('Store a real number in M');mem.M=math.add(mem.M||0,k==='mplus'?x:math.unaryMinus(x));save('mem',mem);setMode('');toast('M = '+fmt(mem.M));return}
if(!done&&E.value)commit()
if(k==='fraction'){if(R.querySelector('math'))R.textContent=fmt(x);else if(Number.isFinite(x))R.innerHTML=typeset(frac(x,true));else details()}
if(k==='mixed'){let f=math.fraction(Math.abs(x));if(f.d>100000||Math.abs(Number(f)-Math.abs(x))>1e-13*Math.abs(x)){R.textContent=fmt(x);return}R.textContent=(x<0?'−':'')+(f.d==1?String(f.n):[f.n/f.d,f.n%f.d+'/'+f.d].join(' '))}
if(k==='dms')R.textContent=dms(x)
if(k==='factors')R.textContent=factors(x)
if(k==='eng'||k==='engback'){let n=x?Math.floor(Math.log10(Math.abs(x))/3)*3:0;if(k==='engback')n+=3;R.textContent=fmt(x/10**n)+' × 10^'+n}
}catch(e){toast(e.message)}}
main.addEventListener('mousedown',e=>{if(e.target.closest('#pad,nav'))e.preventDefault()})
main.onclick=e=>{try{
if(e.target===el('veil'))return closePage()
let b=e.target.closest('button');if(!b)return
let a=b.dataset;if(a.a!==undefined)return actions[a.a]()
if(a.i!==undefined)return recall(b.dataset.expr)
if(a.command)return command(a.command)
if(a.t){let t=a[mode]||a.t;if(mode&&t!=='@shift'&&t!=='@alpha')setMode('');if(t[0]==='@')command(t.slice(1));else insert(t)}
}catch(e){toast(e.message)}}
el('details').onclick=()=>more();el('pretty').onclick=()=>{focusEnd();edit()};R.ondblclick=()=>more()
E.oninput=edit
document.onkeydown=e=>{
if(e.key==='Escape'){e.preventDefault();screen?closePage():mode?setMode(''):command('ac');return}
if(screen){if(!e.defaultPrevented&&e.key==='Enter'&&e.target.tagName==='INPUT'&&!e.target.closest('.graph,.convert')){e.preventDefault();S.querySelector('.primary')?.click()}return}
if(e.ctrlKey||e.metaKey){if(done&&e.key==='c'&&!String(getSelection())){e.preventDefault();copy(fmt(value))}if(e.key==='v'&&done){recall('')}return}
if(e.key==='Enter'||e.key==='='&&!e.shiftKey){e.preventDefault();if(e.shiftKey||e.key==='='&&/\bx\b|\dx/.test(E.value)&&!E.value.includes('='))insert('=');else commit();return}
if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(e.key)&&(done||['ArrowUp','ArrowDown'].includes(e.key)||document.activeElement!==E)){e.preventDefault();move(e.key.slice(5).toLowerCase());return}
if(e.key==='Backspace'&&(done||document.activeElement!==E)){e.preventDefault();command('del');return}
if(e.key.length===1&&!e.altKey&&(done||document.activeElement!==E)){e.preventDefault();insert(e.key)}
}
