const art=null /* KEYPAD_ART */;
let second=false,pocket=false,prev=0,angleMode='DEG',pendingPoint='',fmtFlip=false;
const navs=[['Menu','menu'],['PRO · Desktop features','features'],['Calculator skin','palette'],['Formula library','sigma'],['Settings','gear'],['Display font size','zoom'],['Scan math','camera'],null,['More','more'],['Angle unit','angle']]
const primary=[
['SHIFT','@shift'],['ALPHA','@alpha'],['MODE','@modes'],['2nd','@second'],
['CALC','@calcvar','@solve','='],['∫dx','@integral','@diff',','],['Reciprocal','^(-1)','!','@inequality'],['Log base','@log','@sum','@product'],
['Fraction','@fracKey','@mixedInput','@remainder'],['Square root','√(','cbrt(','@mod'],['Square','²','³','@repeat'],['Power','^','@root'],['Log','log(','10^('],['Ln','ln(','e^(','t'],
['Negative','−','@polar','a'],['Degrees minutes seconds','@dms','@factors','b'],['Hyperbolic','@hyp','abs(','c'],['Sin','sin(','asin(','d'],['Cos','cos(','acos(','e'],['Tan','tan(','atan(','f'],
['RCL','@recall','@store','@clear'],['ENG','@eng','i','cot('],['(','(','%','acot('],[')',')',',','x'],['S⇔D','@fraction','@mixed','y'],['M+','@mplus','@mminus','M'],
['7','7','@constants'],['8','8','@units','@si'],['9','9','@limit','Infinity'],['Delete','@del'],['AC','@ac','@clearall'],
['4','4','@matrix','@matrix'],['5','5','@vector'],['6','6','@sigmafn','@help'],['Multiply','×','@npr','gcd('],['Divide','÷','@ncr','lcm('],
['1','1','@stats'],['2','2','@complex'],['3','3','@dist'],['Add','+','@polar','ceil('],['Subtract','−','@rect','floor('],
['0','0','@copy','@paste'],['.','.','random()','randomInt('],['Exp','×10^','π','e'],['Ans','Ans','','@previous'],['Equals','@equal','@history']]
const secondary=[
['SHIFT','@shift'],['ALPHA','@alpha'],['Left','@left'],['Right','@right'],['1st','@second'],
['FACTOR','@Factor'],['EXPAND','@Expand'],['SIMPLY','@Simplify'],['GRAPH','@graph'],['Integral','@Integrate'],['Derivative','@Differentiate'],
['t','t','s','r'],['x','x','v','w'],['y','y','u','z'],['{','[','('],['}',']',')'],[',',','],
['=','=','!=',' and '],['<','<','<=',' or '],['>','>','>=',' xor '],['True','true','false','not '],['→','@store','@logical','@logical'],[':=','@customFns','@notebook'],
['Matrix','@matrix','@vector','@vector'],['Dot','dot(','cross('],['Determinant','det(','transpose('],['Rank','rank(','trace('],['Inverse','inv(','rref('],['Eigenvalues','eigval(','eigvec('],
['Search functions','@sigmafn'],['Delete','@del'],['CLR','@ac'],
['arith','@arithmetic','@constants'],['algebra','@algebra','@logical'],['solver','@solve'],['calculus','@cas'],
['list','@lists'],['linear algebra','@linear','@stats'],['combinatorics','@combos'],['stat dist','@dist','random('],
['number','@numbers'],['boolean','@logical','@logical'],['special','@special'],['others','@sigmafn']]
const V=el('veil'),bar=$('nav'),pad=el('pad'),display=el('display'),prettyNode=el('pretty')
const deck=document.createElement('div')
deck.id='deck';main.insertBefore(deck,V);deck.append(bar,pad)
main.style.setProperty('--pattern','url('+art.texture+')')
main.insertAdjacentHTML('afterbegin','<div id="signals"></div><span id="mod" hidden></span>')
display.insertAdjacentHTML('beforeend','<button class="dots" aria-label="Expression options" data-command="dots"></button>')
el('answer').insertAdjacentHTML('afterbegin','<button class="dots" id="resultDots" hidden aria-label="Result options" data-command="more"></button>')
const region=([x,y,w,h])=>'left:'+x/10.8+'%;top:'+(y-270)/20.94+'%;width:'+w/10.8+'%;height:'+h/20.94+'%;'
function face(rect,desc,toolbar=false){
 if(!desc)return '<span class="face" style="pointer-events:none;'+region(rect)+'background-image:url('+rect[4]+')"></span>'
 let [txt,t,s='',a='']=desc
 let attrs=toolbar?'data-command="'+t+'"':'data-t="'+esc(t)+'" data-shift="'+esc(s)+'" data-alpha="'+esc(a)+'"'
 return '<button class="face '+(txt==='SHIFT'?'shift':txt==='ALPHA'?'alpha':'')+'" '+attrs+' aria-label="'+esc(txt)+'" title="'+esc(txt)+'" style="'+region(rect)+'background-image:url('+rect[4]+')"></button>'
}
function signal(){
 let status=el('signals'),m=mode==='shift'?1:mode==='alpha'?2:0
 status.style.backgroundImage=cfg.theme===0&&+cfg.digits===11&&cfg.format==='Fraction'?'url('+art.status[m]+')':'none'
 status.textContent=cfg.theme===0&&+cfg.digits===11&&cfg.format==='Fraction'?'':(m===1?'S':m===2?'A':' ')+'   '+(mem.M?'M':' ')+'   STO   RCL   '+({Fix:'FIX',Sci:'SCI'}[cfg.format]||'NORM')+'-'+cfg.digits+'   MATH   '+(cfg.format==='Fraction'?'FRAC':'DEC')
}
const oldStyle=style,oldSetMode=setMode,originalCommand=command,oldPage=page,oldClose=closePage,oldRecord=record
let alternate=false
style=function(){
 oldStyle()
 main.style.setProperty('--screen',cfg.theme===0?'#d4e4e3':themes[cfg.theme][6])
 display.style.color=cfg.theme===0?'#000':themes[cfg.theme][7]
 main.style.setProperty('--font',cfg.font||'Cambria Math')
 main.style.setProperty('--math',((cfg.size||1)*3.03)+'cqw')
 let filter=cfg.theme?'hue-rotate('+(cfg.theme*47%360)+'deg) saturate(1.28) brightness('+(cfg.theme%2?1.22:.92)+')':''
 for(let x of [pad,bar])x.style.setProperty('--tone',filter||'none')
 signal()
}
setMode=function(m){oldSetMode(m);signal()}
function directionPad(){
 const button=key=>'<button data-command="'+key+'" aria-label="'+key+'"></button>'
 return '<div id="joy" style="'+region([360,894,360,278])+'background-image:url('+art.dpad+')">'+
  '<div class="directions">'+['up','down','left','right'].map(button).join('')+'</div>'+
  button('equal')+'</div>'
}
build=function(){
 navs[9][0]=cfg.angle+' · Angle unit'
 bar.innerHTML=art.bar.map((r,i)=>face(r,navs[i],true)).join('')
 let last=bar.lastElementChild
 if(cfg.angle!=='DEG'){last.style.backgroundImage='none';last.innerHTML='<span style="display:grid;place-items:center;width:87%;height:80%;background:#282a2c;border-radius:4cqw;border:1px solid #535658;font-size:3.2cqw">'+cfg.angle.slice(0,3)+'</span>'}
 let layout=second?secondary:primary
 pad.innerHTML=(second?art.second:art.keys).map((r,i)=>face(r,layout[i])).join('')+(second?face(art.space,null):directionPad())
 setMode('');style()
}
function openPanel(cls,title,html,back=null){oldPage(title,html,back);screen=title||cls;V.className='show '+cls
 const ctl=$('header button:last-child')
 if(ctl&&ctl.querySelector('svg'))ctl.setAttribute('aria-label','Close')
 const backBtn=$('header button:first-child')
 if(backBtn&&backBtn!==ctl&&backBtn.querySelector('svg'))backBtn.setAttribute('aria-label','Back')
}
page=function(title,html,back=menu){openPanel('',title,html,back)}
closePage=function(){oldClose();signal();if(E.value&&!done)renderEdit()}
record=function(x,y){prev=historyList[0]?.[1]||'0';oldRecord(x,y)}
function mathHTML(s){
 if(!s)return ''
 let n=norm(s)
 if(n.split('(').length>n.split(')').length&&/^[a-zA-Z0-9π√.!^×÷*\/+−() -]+$/.test(s)){
  let opens=n.split('(').length-n.split(')').length
  if(opens<=6){let incomplete=s.endsWith('(');try{let t=parse(norm(s+(incomplete?'0':'')+')'.repeat(opens))).toTex({parenthesis:'keep'});if(incomplete)t=t.replace(/0(?=[^0-9]*$)/,String.fromCharCode(92)+'square');return typeset(t)}catch{}}
 }
 let parts=n.match(/^(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)(.*)$/)
 if(parts&&(!parts[3]||/^(\s*[-+*].*)$/.test(parts[3])))return stacked(parts[1],parts[2])+mathHTML(parts[3].trim().replace(/^\*/,'×'))
 if(/^[0-9.π×÷+−*/^()\s\-]+$/.test(s))return esc(s).replaceAll('*','×').replaceAll('-','−').replace(/\^\(?([−\d.]+)\)?/g,'<span class="power">$1</span>')
 try{return typeset(parse(n).toTex({parenthesis:'keep'}).replaceAll('\\mathrm{log10}','\\log'))}catch{return esc(s).replaceAll('*','×').replaceAll('□','▯')}
}
function stacked(a,b){return '<span class="stack"><span>'+esc(a)+'</span><span>'+esc(b)+'</span></span>'}
function rational(expr,n){
 if(!Number.isFinite(n)||!expr||expr.length>220||!/^[\d.()²³÷+×^*/−\s-]+$/.test(expr))return null
 function walk(node){
  if(node.isConstantNode)return math.fraction(String(node.value))
  if(node.isParenthesisNode)return walk(node.content)
  if(!node.isOperatorNode)throw Error()
  let [a,b]=node.args.map(walk),q
  if(!b)q=node.op==='-'?a.neg():a
  else if(node.op==='^'){if(b.d!=1||b.n>50)throw Error();q=a.pow(Number(b))}
  else q=a[({'+':'add','-':'sub','*':'mul','/':'div'})[node.op]](b)
  if(!q||q.n.toString().length+q.d.toString().length>48)throw Error()
  return q
 }
 try{let f=walk(parse(norm(expr)));if(f.d>1&&f.d<100000000&&Math.abs(Number(f)-n)<Math.abs(n)*1e-13)return f.toFraction()}catch{}
 return null
}
function resultHTML(x){
 if(math.isMatrix(x)||Array.isArray(x)){try{return typeset(math.parse(fmt(x)).toTex())}catch{}}if(typeof x!=='number')return esc(fmt(x))
 let decimal=fmt(x),f=rational(E.value,x)||frac(x)
 if(cfg.format!=='Fraction'&&!fmtFlip||cfg.format==='Fraction'&&fmtFlip)return esc(decimal)
 let m=f.match(/^(-?\d+)\/(\d+)$/)
 if(m)return stacked(m[1],m[2])+'<span class="decimal">≈ '+esc(decimal)+'</span>'
 if(f!==decimal&&!Number.isInteger(x))try{return typeset(frac(x,true))+'<span class="decimal">≈ '+esc(decimal)+'</span>'}catch{}
 return esc(decimal)
}
function renderEdit(){
 if(fields.render())return
 let overlay=!!E.value&&(done||E.selectionStart===E.value.length&&E.selectionEnd===E.value.length&&!alternate)
 E.classList.toggle('overlay',overlay);E.style.display=''
 prettyNode.style.display=overlay?'block':'none'
 if(overlay){prettyNode.innerHTML=mathHTML(E.value)+(!done?'<span class="caret"></span>':'');prettyNode.scrollLeft=prettyNode.scrollWidth}
}
pretty=renderEdit
editable=function(){E.style.display='';E.classList.remove('overlay');prettyNode.style.display='none'}
output=function(x){R.innerHTML=resultHTML(x);if(cfg.hideDec)R.querySelector('.decimal')?.remove();R.setAttribute('aria-label',fmt(x));el('resultDots').hidden=false}
edit=function(){done=false;fmtFlip=false;alternate=false;el('details').hidden=true;el('resultDots').hidden=true;R.removeAttribute('aria-label');R.textContent='';clearTimeout(previewTimer);renderEdit();if(E.value&&!/random|□/.test(E.value))previewTimer=setTimeout(()=>{try{let input=E.value,n=input.split('(').length-input.split(')').length;output(calc(input+')'.repeat(Math.max(0,n))))}catch{}},85)}
focusEnd=function(){E.focus();E.setSelectionRange(E.value.length,E.value.length);E.scrollLeft=E.scrollWidth;alternate=false;renderEdit()}
E.oninput=edit;E.onclick=()=>{if(E.value){done=false;alternate=true;editable()}}
E.addEventListener('keydown',e=>{if(e.key.startsWith('Arrow')||e.key==='Home'||e.key==='End'){alternate=true;editable()}})
E.addEventListener('keyup',e=>{if(e.key==='End'){alternate=false;renderEdit()}})
R.onclick=()=>{if(R.textContent)more()}
const oldInsert=insert
insert=function(t){
 if(fields.insert(t))return
 if(!done&&E.value&&E.selectionStart===E.value.length&&/[\d²³)π]$/.test(E.value)&&/^(?:√|π|sin\(|cos\(|tan\(|log\(|ln\(|asin\(|acos\(|atan\(|Ans|\()/.test(t))t='×'+t
 oldInsert(t);renderEdit()
}
const oldMove=move
move=function(k){if(fields.go(k))return;oldMove(k);if(k==='left'||k==='right'){alternate=false;done=false;renderEdit()}}
function seg(a,chosen,f){return '<div class="seg">'+a.map((name,i)=>btn(name,()=>f(i),i===chosen?'primary':'')).join('')+'</div>'}
function chooseAngle(){angleMode=cfg.angle
 function draw(){
 openPanel('angle','Angle unit',['RAD','DEG','GRAD'].map((x,i)=>btn('<i></i><b>'+['RADIAN','DEGREE','GRADIAN'][i]+'</b><span>'+['Sin(π/2)=1','Sin(90)=1','Sin(100)=1'][i]+'<small>'+['Sin(90)=0.893 996 663','Sin(π)=0.054 803 665 1','Sin(π)=0.049 327 995 5'][i]+'</small></span>',()=>{angleMode=x;draw()},'item '+(x===angleMode?'active':''))).join('')+btn('OK',()=>{cfg.angle=angleMode;applyCfg();closePage()},'textbtn'))
 }draw()
}
function applyCfg(){style();build();if(E.value){edit();renderEdit()}}
function menuItem(icon,name,f,badge=''){return btn('<img alt="" src="'+art.drawer[icon]+'">'+name+(badge?'<i>'+badge+'</i>':''),f)}
function group(...entries){return '<div class="group">'+entries.map(x=>menuItem(...x)).join('')+'</div>'}
function sound(){cfg.sound=!cfg.sound;style();toast(cfg.sound?'Sound on':'Sound off')}
function shareResult(){copy(E.value+(R.textContent?' = '+R.textContent:''))}
menu=function(){
 openPanel('drawer','Menu','<div class="tools">'+[['calc','Features',features],['gear','Sound',sound],['history','History',hist],['right','Share',shareResult],['sigma','Help',help]].map(([ic,t,f])=>btn(icons(ic)+t,f)).join('')+'</div>'+
 group([0,'Calculation history',hist],[1,'Variable value',()=>vars()],[2,'Calculator skin',palette,'NEW'],[3,'Settings',settings],[4,'Application manual',help]).slice(0,-6)+seg(['Full keyboard','Pocket keyboard'],pocket?1:0,i=>{pocket=!!i;main.classList.toggle('pocket',pocket);if(pocket)second=false;build();closePage()})+'</div>'+
 group([5,'Graph',()=>graph()],[6,'Notebook &amp; Programming',notebook],[7,'Unit Converter',units],[8,'Currency converter',currency])+
 group([9,'Math Formulas',formulas],[10,'Physics Formulas',physics],[11,'Chemical equations',chem],[12,'Chemical substance data',substance],[13,'Periodic table',periodic]))
}
function features(){page('Desktop features',grid([['Calculator skins',palette],['Printed image input',scan],['User functions',customFns],['High precision',precision],['Calculation history',hist],['Notebook',notebook]].map(([t,f])=>btn(t,f)))+'<small>Independent offline desktop edition. Image input uses Windows OCR.</small>')}
function zoomMenu(){let size=n=>{cfg.size=n?Math.max(.7,Math.min(2.2,(cfg.size||1)+n)):1;style();closePage()}
 openPanel('context zoom','Display',(globalThis.nativeWindowSize?'<h4>Window size</h4><div class="zoomControls">'+[['−','smaller'],['Reset','reset'],['+','larger'],['Fit','fit']].map(([label,cmd])=>btn(label,()=>globalThis.nativeWindowSize(cmd))).join('')+'</div>':'')+'<h4>Display font size</h4>'+[['⊖　Decrease',()=>size(-.15)],['⊕　Increase',()=>size(.15)],['↶　Reset',()=>size(0)]].map(a=>btn(...a,'item')).join('')+'<small>Want more customization?</small>'+btn('Ｔ　Font',()=>settings(2),'item')+btn('◉　Calculator skin',palette,'item')+btn('♫　Key sound',sound,'item'))
}
function dots(){
 const actions=[
  ['details','sigma','Calculate expression details',more],
  ['paste','calc','Paste',()=>{closePage();command('paste')}],
  ['image','camera','Paste image',scan],
  ['copy','history','Copy',()=>copy(E.value)],
  ['latex','calc','Copy LaTeX',()=>copy(parse(norm(E.value)).toTex())],
  ['share','right','Share calculation',shareResult],
  ['function','sigma','Create your math function',customFns],
  ['currency','history','Open in Currency Converter',currency],
  ['units','right','Open in Unit Converter',units]
 ]
 openPanel('context expressionMenu','Expression',actions.map(([action,icon,label,f])=>
  btn((globalThis.nativeWindowSize?'':icons(icon))+label,f,'item expr-'+action)).join(''))
}

const miniSup=['⁰','¹','²','³','⁴','⁵','⁶','⁷','⁸','⁹']
function modes(){
 let data=[['MATH','General calculations',closePage],['CMPLX','Complex number calculations',complex],['STAT/DISTR','Statistical and distribution calculations',()=>page('STAT/DISTR',row(btn('Statistics',stats),btn('Distribution',dist)),modes)],['BASE-N','Calculations involving specific number systems (binary, octal, decimal, hexadecimal)',base],['TABLE','Generates a value table based on an expression',()=>sequence('table')],['MATRIX','Matrix calculations',()=>matrix()],['VECTOR','Vector calculations',()=>matrix(true)]]
 for(let i=2;i<=5;i++)data.push(['ax'+miniSup[i]+'+bx'+(i===2?'+c':(i>3?miniSup[i-1]:'²')+'+ …')+' = 0','Solve polynomial equation of degree '+i,()=>polynomial(i)])
 for(let i=2;i<=4;i++)data.push(['aₙx + bₙy '+(i>2?'+ cₙz ':'')+(i>3?'+ dₙt ':'')+'= '+['','','cₙ','dₙ','eₙ'][i],'Solve system of equations with '+i+' unknowns',()=>linearSystem(i)])
 for(let i=2;i<=4;i++)for(let op of ['>','<','≥','≤'])data.push(['ax'+miniSup[i]+'+bx'+(i===2?'+c':miniSup[i-1]+'+ …')+' '+op+' 0','Solve inequality of degree '+i,()=>polynomial(i,op),op+miniSup[i]])
 data.push(['Unit Converter','Unit Converter',units,'⇄'])
 openPanel('modes','Calculation mode',data.map(([t,desc,f,mark],i)=>'<div class="modeRow">'+btn((mark?'<span class="sign">'+esc(mark)+'</span>':'<img alt="" src="'+art.modeIcons[Math.min(11,i)]+'">')+'<div><strong>'+esc(t)+'</strong><small>'+desc+'</small></div>',f)+([1,2,3,5,6,7,8,11,14].includes(i)?btn(icons('sigma'),()=>functionsPage(),'round sumShortcut'):'')+btn('?',()=>page(esc(t),'<p>'+desc+'</p>'+row(btn('Open',f,'primary')),modes),'round')+'</div>').join(''))
}
function polynomial(n=2,op='='){
 let letter='abcdef',terms=Array.from({length:n+1},(_,i)=>letter[i]+(i===n?'':i===n-1?'x':'x'+miniSup[n-i]))
 page('Polynomial · degree '+n,'<div class="out">'+terms.join(' + ')+' '+esc(op)+' 0</div>'+sel('rel','Relation',['=','>','<','≥','≤'],op)+'<div class="grid">'+terms.map((_,i)=>field('c'+i,letter[i],i===0?1:i===n?-1:0)).join('')+'</div>'+run(()=>{
 let coeff=terms.map((_,i)=>real(v('c'+i)))
 if(!coeff[0])throw Error('Leading coefficient must be nonzero')
 let s=coeff.map((a,i)=>'('+a+')*x^'+(n-i)).join('+')
 if(v('rel')==='=')return compute('Solve',s+'=0',0,'x')
 return inequalities(coeff,v('rel'))
 },'Solve')+row(btn('Enter expression',solvePage),btn('Graph',()=>graph(terms.map((_,i)=>'('+v('c'+i)+')*x^'+(n-i)).join('+')))),modes)
}
function inequalities(a,op){
 let fn=(c,x)=>c.reduce((s,t)=>s*x+t,0)
 function zeros(c){if(c.length===2)return [-c[1]/c[0]]
 let r=1+Math.max(...c.slice(1).map(x=>Math.abs(x/c[0]))),z=[-r,...zeros(c.slice(0,-1).map((x,i)=>x*(c.length-i-1))).filter(x=>x>-r&&x<r),r],out=[]
 for(let j=1;j<z.length;j++){let lo=z[j-1],hi=z[j],p=fn(c,lo),q=fn(c,hi)
 if(Math.abs(p)<1e-10)out.push(lo)
 if(p*q<0){for(let b=0;b<80;b++){let m=(lo+hi)/2;if(fn(c,m)*p<=0)hi=m;else lo=m}out.push((lo+hi)/2)}}
 return out.filter((x,i)=>!i||Math.abs(x-out[i-1])>1e-7)}
 let roots=zeros(a),z=[-Infinity,...roots,Infinity],t=op==='≥'||op==='≤',ans=[]
 let num=x=>Math.abs(x)<1e-10?'0':fmt(x)
 for(let i=1;i<z.length;i++){let lo=z[i-1],hi=z[i],x=!Number.isFinite(lo)?Number.isFinite(hi)?hi-1:0:!Number.isFinite(hi)?lo+1:(lo+hi)/2
 if((op==='>'||op==='≥'?1:-1)*fn(a,x)>0)ans.push((!Number.isFinite(lo)?'(−∞':(t?'[':'(')+num(lo))+', '+(!Number.isFinite(hi)?'∞)':num(hi)+(t?']':')')))
 else if(t&&Number.isFinite(hi)&&!(i+1<z.length&&fn(a,Number.isFinite(z[i+1])?(hi+z[i+1])/2:hi+1)*(op==='≥'?1:-1)>0))ans.push('{'+num(hi)+'}')}
 return ans.join(' ∪ ')||'∅'
}
function linearSystem(n){page('Simultaneous equations',Array.from({length:n},(_,i)=>row(...Array.from({length:n+1},(_,j)=>field('coef'+i+j,j===n?'=':'xyzt'[j],j===n?i+1:i===j?1:0)))).join('')+run(()=>{let a=Array.from({length:n},(_,i)=>Array.from({length:n+1},(_,j)=>real(v('coef'+i+j)))),b=a.map(r=>r.pop());return math.lusolve(a,b).map(([x],i)=>'xyzt'[i]+' = '+fmt(x)).join('\n')},'Solve'),modes)}
function dist(){page('Distribution',sel('dis','Distribution',['Normal density','Normal cumulative','Binomial probability','Binomial cumulative','Poisson probability','Poisson cumulative'])+field('dx','x',1)+row(field('da','Mean / trials / λ',0),field('db','Std. deviation / p',1))+run(()=>{
 let x=real(v('dx')),a=real(v('da')),b=real(v('db')),d=el('dis').selectedIndex
 if(d<2){if(b<=0)throw Error('Standard deviation must be positive');return fmt(d?(1+math.erf((x-a)/b/Math.SQRT2))/2:Math.exp(-.5*((x-a)/b)**2)/(b*Math.sqrt(2*Math.PI)))}
 if(x<0||!Number.isInteger(x)||x>10000||a<0||d<4&&(b<0||b>1||!Number.isInteger(a)||a>10000))throw Error('Check distribution parameters')
 function prob(k){if(d<4&&k>a)return 0;if(d<4&&b===1)return k===a?1:0;if((d<4?b:a)===0)return k===0?1:0;let y=d<4?(a-k)*Math.log1p(-b)+k*Math.log(b):k*Math.log(a)-a;for(let j=1;j<=k;j++)y+=d<4?Math.log((a-j+1)/j):-Math.log(j);return Math.exp(y)}
 return fmt(d%2?Array.from({length:x+1},(_,i)=>prob(i)).reduce((a,b)=>a+b,0):prob(x))
}),modes)}
function lineIcon(which){
 let path=which==='edit'?'M13 4H5a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-8M9 12l9-9 3 3-9 9-4 1 1-4Zm7-7 3 3':'M8 7h12v15H8zM5 17H3V2h12v2'
 return '<svg aria-label="'+(which==='edit'?'Edit':'Copy')+'" viewBox="0 0 24 24"><path d="'+path+'"/></svg>'
}
function moreResult(){
 if(!E.value)return hist()
 let x;try{x=done?value:calc(E.value)}catch{return toast('Complete the expression first.')}
 let rows=[['Input expression',E.value,mathHTML(E.value)],['Calculated result',rational(E.value,x)||frac(x),resultHTML(x).split('<span class="decimal">')[0]]]
 if(Number.isFinite(x)){
 rows.push(['Decimal',fmt(x)])
 let rec=recurring(x);if(rec)rows.push(['Repeating decimal',rec])
 if(!Number.isInteger(x)&&Math.abs(x)<1e10){let f=math.fraction(Math.abs(x));if(f.d<100000&&f.d>1&&Math.abs(x)>=1)rows.push(['Mixed fraction',(x<0?'-':'')+(f.n/f.d)+' '+f.n%f.d+'/'+f.d])}
 rows.push(['DMS',dms(x)],['Scientific notation',x.toExponential(Math.min(14,cfg.digits-1))])
 let n=x?Math.floor(Math.log10(Math.abs(x))/3)*3:0
 rows.push(['Engineering notation',fmt(x/10**n)+'×10^'+n],['Percentage',fmt(x*100)+'%'])
 if(Number.isSafeInteger(x)){if(x>1&&x<1e12)rows.push(['Prime factorization',factors(x)])
 if(x>0&&x<1e7){let a=[];for(let i=1;i<=Math.sqrt(x);i++)if(x%i===0){a.push(i);if(i*i!==x)a.push(x/i)}rows.push(['Divisors',a.sort((a,b)=>a-b).join(', ')])}
 rows.push(['Binary',x.toString(2)],['Octal',x.toString(8)],['Hexadecimal',x.toString(16).toUpperCase()])}}
 else if(math.isComplex(x))rows.push(['Polar',fmt(math.abs(x))+' ∠ '+fmt(math.arg(x)/angle())])
 openPanel('full resultPage','Result',rows.map(([k,t,h])=>{let f=()=>{closePage();recall(t)};return '<div class="line">'+k+btn(lineIcon('edit'),f)+btn(lineIcon('copy'),()=>copy(t))+'</div><div class="box">'+btn(h||esc(t),f)+'</div>'}).join('')+row(btn('High precision',precision),btn('Graph',()=>graph())),closePage)
 $('header span').innerHTML='<div class="unitHead">'+seg(['DEG','RAD','GRA'],['DEG','RAD','GRAD'].indexOf(cfg.angle),i=>{cfg.angle=['DEG','RAD','GRAD'][i];applyCfg();moreResult()})+seg(['DEC|0.5','FRAC|½'],cfg.format==='Fraction'?1:0,i=>{cfg.format=i?'Fraction':'Auto';applyCfg();moreResult()})+'</div>'
}
more=moreResult
const generalSettings=settings
settings=function(tab=0){
 let tabs=['Common','App','Display','Keyboard','Format','Other']
 function set(k,x){cfg[k]=x;applyCfg();settings(tab)}
 function opt(t,d,html){return '<div class="setting">'+t+(d?'<small>'+d+'</small>':'')+html+'</div>'}
 function toggle(t,k,d=''){return opt(t,d,seg(['Off','On'],+!!cfg[k],i=>set(k,!!i)))}
 let content=[
 ()=>opt('Angle unit','',seg(['DEGREE','RADIAN','GRADIAN'],['DEG','RAD','GRAD'].indexOf(cfg.angle),i=>set('angle',['DEG','RAD','GRAD'][i])))+opt('Default output','',seg(['Fraction','Decimal'],cfg.format==='Fraction'?0:1,i=>set('format',i?'Auto':'Fraction')))+opt('Implied multiplication','Determines the priority of implied multiplication in calculations and whether it has higher precedence than explicit multiplication and division.',seg(['1/2π = 1/2*π','1/2π = 1/(2*π)'],cfg.leftImplicit?0:1,i=>set('leftImplicit',!i)))+opt('','',btn('<b>›</b>Decimal number format<small>Fixed, ENG, and SCI modes. Decimal precision</small>',generalSettings,'item'))+opt('Percentage calculation type','Choose how percentages are calculated with addition and subtraction operators.',seg(['100 + 20% = 100.2','100 + 20% = 120'],cfg.literalPct?0:1,i=>set('literalPct',!i))),
 ()=>toggle('Key sound','sound')+opt('','',btn('Calculator skin',palette,'item')+btn('Calculation history',hist,'item')+btn('Application manual',help,'item')),
 ()=>opt('Display font size','',seg(['Small','Medium','Large','Extra large'],[.85,1,1.25,1.5].indexOf(cfg.size||1),i=>set('size',[.85,1,1.25,1.5][i])))+opt('Font','',grid(['Default','Arial','Segoe UI','Consolas','Georgia','Cambria Math'].map(n=>btn(n,()=>set('font',n==='Default'?'':n),n===(cfg.font||'Default')?'primary':''))))+toggle('Hide decimal preview','hideDec'),
 ()=>toggle('Key sound','sound')+opt('Keyboard','',seg(['Full keyboard','Pocket keyboard'],+pocket,i=>{pocket=!!i;main.classList.toggle('pocket',pocket);settings(3)}))+opt('','',btn('User functions',customFns,'item')),
 ()=>opt('Decimal number format','',seg(['Norm','Fix','Sci'],['Auto','Fix','Sci'].indexOf(cfg.format),i=>set('format',['Auto','Fix','Sci'][i])))+opt('Digits','',grid([4,6,8,10,11,12,14,15].map(n=>btn(n,()=>set('digits',n),+cfg.digits===n?'primary':''))))+opt('','',btn('High precision',precision,'item')),
 ()=>opt('Desktop edition','',btn('App features',features,'item')+btn('Application manual',help,'item')+btn('Precision and digits',generalSettings,'item'))]
 openPanel('full settings','Settings','<div class="tabs">'+tabs.map((n,i)=>btn(n,()=>settings(i),i===tab?'selected':'')).join('')+'</div>'+content[tab](),closePage)
 $('.selected')?.scrollIntoView({block:'nearest',inline:'nearest'})
}

function library(){let labels=['Math Formulas','Physics Formulas','Periodic table','Chemical substance data','Chemical equations']
 openPanel('full library','',labels.map((l,i)=>btn('<img alt="" src="'+art.cats[i]+'">'+l,[formulas,physics,periodic,substance,chem][i],'category')).join(''),closePage)
 document.querySelectorAll('.category').forEach((b,i)=>{b.style.background=['#2cc798','#102b47','#407ce1','#ffb229','#7a4fc7'][i];b.style.color=i===0||i===3?'black':'white'})
}
function physics(){page('Physics Formulas',list([['Speed','d/t'],['Acceleration','(v-u)/t'],['Force','m*a'],['Momentum','m*v'],['Kinetic energy','m*v^2/2'],['Potential energy','m*g*h'],['Work','F*d*cos(x)'],['Power','W/t'],['Pressure','F/A'],['Density','m/V'],['Gravitation','6.67430e-11*M*m/r^2'],['Wave speed','f*l'],['Voltage','I*R'],['Power dissipation','I^2*R'],['Charge','I*t'],['Photon energy','6.62607015e-34*f'],['Mass–energy','m*299792458^2'],['Ideal gas pressure','n*8.314462618*T/V']],f=>{closePage();recall(f);calcvar()}),library)}
function currency(){page('Currency converter',row(field('amt','Amount',1),field('rate','Exchange rate',1))+'<small>Enter the current exchange rate for one unit of the source currency. This converter works offline.</small>'+run(()=>fmt(real(v('amt'))*real(v('rate'))),'Convert'))}
const elements='H He Li Be B C N O F Ne Na Mg Al Si P S Cl Ar K Ca Sc Ti V Cr Mn Fe Co Ni Cu Zn Ga Ge As Se Br Kr Rb Sr Y Zr Nb Mo Tc Ru Rh Pd Ag Cd In Sn Sb Te I Xe Cs Ba La Ce Pr Nd Pm Sm Eu Gd Tb Dy Ho Er Tm Yb Lu Hf Ta W Re Os Ir Pt Au Hg Tl Pb Bi Po At Rn Fr Ra Ac Th Pa U Np Pu Am Cm Bk Cf Es Fm Md No Lr Rf Db Sg Bh Hs Mt Ds Rg Cn Nh Fl Mc Lv Ts Og'.split(' ')
const masses=[1.008,4.0026,6.94,9.0122,10.81,12.011,14.007,15.999,18.9984,20.18,22.9898,24.305,26.9815,28.085,30.974,32.06,35.45,39.948,39.0983,40.078,44.956,47.867,50.942,51.996,54.938,55.845,58.933,58.693,63.546,65.38,69.723,72.63,74.922,78.971,79.904,83.798,85.468,87.62,88.906,91.224,92.906,95.95,98,101.07,102.91,106.42,107.868,112.414,114.818,118.71,121.76,127.6,126.904,131.293,132.905,137.327,138.905,140.116,140.908,144.242,145,150.36,151.964,157.25,158.925,162.5,164.93,167.259,168.934,173.045,174.967,178.49,180.948,183.84,186.207,190.23,192.217,195.084,196.967,200.592,204.38,207.2,208.98,209,210,222,223,226,227,232.038,231.036,238.029,237,244,243,247,247,251,252,257,258,259,266,267,268,269,270,277,278,281,282,285,286,289,290,293,294,294]
function periodic(){let a=elements.map((name,i)=>{
 let n=i+1,x=1,y=1
 if(n===2)x=18
 else if(n>2&&n<=18){y=n<=10?2:3;x=(n-3)%8+1;if(x>2)x+=10}
 else if(n>=19&&n<=54){x=(n-19)%18+1;y=n<=36?4:5}
 else if(n>=55){let j=(n-55)%32;y=n<=86?6:7;if(j>=2&&j<=16){x=j+1;y+=3}else x=j<2?j+1:j-13}
 return '<button style="grid-column:'+x+';grid-row:'+y+';background:'+['#5c3371','#24646e','#33568c','#76473e','#586035','#50537f'][y>8?0:x<3?1:x>17?5:x>12?2:x===17?4:3]+'"'+bind(()=>{el('element').textContent=n+'  '+name+'     '+masses[i]+' u'})+'><small>'+n+'</small>'+name+'</button>'
 })
 openPanel('full','Periodic table','<div class="out" id="element">1  H     1.008 u</div><div class="periodic">'+a.join('')+'</div><small>Scroll horizontally to see all groups. Masses are approximate. Unstable elements may show a representative isotope.</small>'+row(btn('Molar mass',substance),btn('Chemical equations',chem)),library)}
function composition(t){
 let parts=t.match(/[A-Z][a-z]?|\d+|[()]/g)||[]
 if(!parts.length||parts.join('')!==t)throw Error('Check the formula and capitalization.')
 let stack=[{}]
 for(let i=0;i<parts.length;i++){let p=parts[i],a={};if(p==='('){stack.push({});continue}
 if(p===')'){if(stack.length<2)throw Error('Unmatched parenthesis');a=stack.pop()}
 else {if(!elements.includes(p))throw Error('Unknown element '+p);a[p]=1}
 let count=/^\d+$/.test(parts[i+1])?+parts[++i]:1;if(count<=0||count>10000)throw Error('Invalid subscript')
 for(let k of Object.keys(a))stack.at(-1)[k]=(stack.at(-1)[k]||0)+a[k]*count}
 if(stack.length!==1||!Object.keys(stack[0]).length)throw Error('Check parentheses')
 return stack[0]
}
function substance(){page('Chemical substance data',field('mf','Formula','H2O')+run(()=>{let a=composition(v('mf').trim()),m=Object.keys(a).reduce((s,k)=>s+a[k]*masses[elements.indexOf(k)],0);return 'Molar mass = '+fmt(m)+' g/mol\n'+Object.keys(a).map(k=>k+'   '+a[k]+'    '+(100*a[k]*masses[elements.indexOf(k)]/m).toFixed(3)+'%').join('\n')})+row(btn('Periodic table',periodic)),library)}
function reduceRows(matrix){
 let a=matrix.map(r=>[...r]),cols=a[0].length,piv=[],r=0
 for(let j=0;j<cols&&r<a.length;j++){
 let b=r;for(let t=r+1;t<a.length;t++)if(Math.abs(a[t][j])>Math.abs(a[b][j]))b=t
 if(Math.abs(a[b][j])<1e-11)continue
 ;[a[b],a[r]]=[a[r],a[b]]
 let q=a[r][j];a[r]=a[r].map(v=>v/q)
 for(let i=0;i<a.length;i++)if(i!==r){let f=a[i][j];a[i]=a[i].map((v,h)=>v-f*a[r][h])}
 piv.push(j);r++}
 return [a,piv]
}
function balance(e){
 let sides=e.replace(/\s/g,'').split(/->|=|→/);if(sides.length!==2)throw Error('Use one arrow or equals sign.')
 let a=sides[0].split('+'),b=sides[1].split('+'),names=[...a,...b].map(f=>f.replace(/^\d+/,'')),comps=names.map(composition)
 if(names.length>20)throw Error('Use fewer compounds')
 let rows=[...new Set(comps.flatMap(c=>Object.keys(c)))].map(k=>comps.map((c,i)=>(c[k]||0)*(i<a.length?1:-1))),[m,p]=reduceRows(rows)
 if(names.length-p.length!==1)throw Error('No unique balance. Check the equation.')
 let j=names.findIndex((_,i)=>!p.includes(i)),z=names.map((_,i)=>i===j?1:-m[p.indexOf(i)][j])
 if(z.some(n=>n<=0))throw Error('Check the reactants and products.')
 let d=z.reduce((t,v)=>math.lcm(t,Number(math.fraction(v).d)),1),coeff=z.map(v=>Math.round(d*v))
 if(rows.some(r=>math.dot(r,coeff)!==0))throw Error('Could not verify balance.')
 let txt=names.map((n,i)=>(coeff[i]===1?'':coeff[i])+n);return txt.slice(0,a.length).join(' + ')+' → '+txt.slice(a.length).join(' + ')
}
function chem(){page('Chemical equations',field('chemInput','Reactants → products','Fe + O2 = Fe2O3')+'<small>Use uncharged formulas. Parentheses and subscripts written as digits are supported.</small>'+run(()=>balance(v('chemInput')),'Balance'),library)}
function logical(){page('Boolean',field('bool','Comparison or logical expression','2 < 3 and 4 > 1')+run(()=>{let s=v('bool');if(!/^[\d(). <>!=+\-*/]+$/.test(s.replace(/\b(true|false|and|or|xor|not)\b/g,' '))||s.length>250)throw Error('Use numeric comparisons and logical operators.');let n=math.parse(s);n.traverse(a=>{if(a.isAssignmentNode||a.isFunctionNode)throw Error('Check operators')});return String(n.evaluate())}))}
function fnList(k){let options={arithmetic:'abs gcd lcm mod round floor ceil sign',lists:'sum mean max min std median variance product',linear:'det inv rank transpose trace dot cross rref eigval eigvec',numbers:'gcd lcm mod abs ceil floor round',combos:'combinations permutations factorial',special:'gamma erf hypot exp log2',algebra:'sqrt cbrt nthRoot pow abs'}
 functionsPage(options[k]?.split(' '),k[0].toUpperCase()+k.slice(1))}
function casOp(k){casPage();el('action').value=k;el('sym').focus()}
function mixedInput(){page('Mixed fraction',row(field('whole','Whole',1),field('num','Numerator',1),field('den','Denominator',2))+run(()=>{let n=real(v('whole'));return fmt(n+Math.sign(n||1)*real(v('num'))/real(v('den')))})+row(btn('Insert',()=>use('('+v('whole')+'+'+v('num')+'/'+v('den')+')'))))}
function clearAll(){page('Clear',row(btn('Variables',()=>confirmClear('variables')),btn('Calculation history',()=>confirmClear('history')))+row(btn('Current expression',()=>{closePage();command('ac')})))}
function keySound(){if(!cfg.sound)return;try{let c=keySound.c??=new AudioContext(),o=c.createOscillator(),g=c.createGain();o.frequency.value=930;g.gain.setValueAtTime(.04,c.currentTime);g.gain.exponentialRampToValueAtTime(.0001,c.currentTime+.04);o.connect(g).connect(c.destination);o.start();o.stop(c.currentTime+.05)}catch{}}
const extras={modes,features,dist,dots,zoom:zoomMenu,angle:chooseAngle,second:()=>{second=!second;build()},sigma:library,sigmafn:()=>functionsPage(),fraction:()=>{if(!E.value)return;clearTimeout(previewTimer);fmtFlip=!fmtFlip;output(done?value:calc(E.value))},mixedInput,repeat:()=>page('Repeating decimal',field('digitsR','Repeating block','3')+run(()=>{if(!/^\d{1,12}$/.test(v('digitsR')))throw Error('Enter 1–12 digits');return frac(+v('digitsR')/(10**v('digitsR').length-1))})),si:()=>page('SI prefixes',list([['Tera','10^12'],['Giga','10^9'],['Mega','10^6'],['Kilo','10^3'],['Centi','10^(-2)'],['Milli','10^(-3)'],['Micro','10^(-6)'],['Nano','10^(-9)'],['Pico','10^(-12)']],x=>use('×'+x))),limit:()=>casOp('Limit'),inequality:()=>polynomial(2,'>'),previous:()=>insert('('+prev+')'),logical,clearall:clearAll}
command=function(k){
 try{
 if(k==='del'&&fields.remove())return
 if(Object.hasOwn(extras,k))return extras[k]()
 if(['Differentiate','Integrate','Expand','Simplify','Factor'].includes(k))return casOp(k)
 if(['lists','arithmetic','algebra','linear','numbers','combos','special'].includes(k))return fnList(k)
 let out=originalCommand(k);if(['equal','ac','del','left','right','up','down'].includes(k))renderEdit();return out
 }catch(e){toast(e.message)}
}
funcs.push('rref','eigval','eigvec','acot')
const oldScope=scope
scope=function(extra={}){
 let o=oldScope(extra),a=x=>math.isMatrix(x)?x.toArray():x
 o.acot=x=>Math.atan2(1,x)/angle()
 o.rank=x=>reduceRows(a(x))[1].length
 o.rref=x=>reduceRows(a(x))[0]
 o.eigval=x=>math.eigs(a(x)).values
 o.eigvec=x=>math.eigs(a(x)).eigenvectors.map(t=>t.vector)
 return o
}
main.addEventListener('click',e=>{if(e.target.closest('.face,#joy'))keySound()},true)
document.addEventListener('keydown',e=>{
 if(screen)return
 let key=e.key==='Enter'?'@equal':e.key==='Backspace'?'@del':e.key==='*'?'×':e.key==='/'?'÷':e.key==='-'?'−':e.key
 const arrow=key.startsWith('Arrow')?key.slice(5).toLowerCase():''
 const target=arrow?document.querySelector('#joy [data-command="'+arrow+'"]'):
  [...document.querySelectorAll('[data-t]')].find(b=>b.dataset.t===key)
 if(target){target.classList.add('hit');setTimeout(()=>target.classList.remove('hit'),110)}
},true)

graph=function(init){
 let stored=read('graphs',null),fromInput=typeof init==='string'?init:(E.value.includes('x')?E.value.split('=')[0]:'')
 let eq=fromInput?[{s:fromInput,hide:false}]:stored?.eq||[{s:'x^2-4',hide:false}]
 let kind=fromInput?0:stored?.kind||0,expanded=true,idx=0,axes=true,gridOn=true,showTrace=false,tangent=null,markers=[],last=1,pending,drag,zoomTimer
 let range=10,cx=0,cy=0,W,H,scale,curves=[],colors=['#3082ff','#f14a54','#31c087','#ffce42','#cf81ee','#fd903f']
 let X=x=>W/2+(x-cx)*scale,Y=y=>H/2-(y-cy)*scale,ix=x=>cx+(x-W/2)/scale,iy=y=>cy-(y-H/2)/scale
 let safe=(fn,x)=>{try{return fn(x)}catch{return NaN}}
 openPanel('full graph','Graph','<div class="gtop">'+btn(icons('back'),closePage)+'<span>Graph1</span>'+btn('︽',()=>{expanded=!expanded;rows()})+btn(icons('gear'),settingsPanel)+btn('⋮',options)+'</div><div class="gviewport"><canvas id="plot"></canvas><div class="gforms"></div><div class="gtools">'+btn('+',()=>zoom(.8))+btn('−',()=>zoom(1.25))+btn('⌂',reset)+btn('⊕',()=>{showTrace=!showTrace;draw()})+'</div><small id="trace"></small><div class="gpanel"></div></div><div class="gbottom">'+[['sigma','Zoom',zoomPanel],['calc','Tools',toolsPanel],['history','Calc',calcPanel],['menu','Table',tablePanel]].map(([ico,name,f])=>btn(icons(ico)+name,f)).join('')+'</div>')
 let c=el('plot'),g=c.getContext('2d'),forms=$('.gforms'),pan=$('.gpanel')
 const desktop=typeof buildPlotControls==='function'
 let control=desktop?buildPlotControls(stored?.parameters,final=>refresh(final),editFunction,draw):null
 if(desktop)plotControls=control
 function editFunction(key,start,end){
  if(!expanded){expanded=true;rows()}
  let input=forms.querySelectorAll('input')[idx]
  if(!input)return
  let s=input.value,i=start<0?input.selectionStart:start,j=end<0?input.selectionEnd:end
  i=Math.min(i,s.length);j=Math.min(j,s.length)
  let after=i
  if(key==='←'||key==='→')after=Math.max(0,Math.min(s.length,key==='←'?i-1:j+1))
  else{
   if(key==='⌫'){if(i===j)i=Math.max(0,i-1);key=''}
   if(key==='Clear'){i=0;j=s.length;key=''}
   let t=key.replace('×','*').replace('÷','/').replace('−','-').replace('π','pi').replace('√','sqrt()').replace('x²','^2').replace('xʸ','^()')
   if(['sin','cos','tan','abs','ln','log'].includes(key))t=key+'()'
   if(i>0&&/[0-9a-z)]$/i.test(s.slice(0,i))&&/^[A-Za-z(]/.test(t))t='*'+t
   if(i>0&&/[a-z)]$/i.test(s.slice(0,i))&&/^[0-9]/.test(t))t='*'+t
   let cursor=t.endsWith('()')
   if(cursor)t=t.slice(0,-1)+s.slice(i,j)+')'
   if(s.length+t.length-(j-i)>1000)return toast('Function too long')
   input.value=s.slice(0,i)+t+s.slice(j)
   after=i+t.length-(cursor?1:0)
   eq[idx].s=input.value;clearTimeout(pending);pending=setTimeout(refresh,95)
  }
  input.setSelectionRange(after,after);input.focus()
 }
 function panel(html){if(control?.tab){control.tab=0;draw()}pan.innerHTML=html?btn('×',()=>panel(''),'gexit')+html:''}
 function info(s){panel('<div class="out">'+esc(s)+'</div>')}
 function saveGraph(){save('graphs',{kind,eq,parameters:control?.vars})}
 function rows(){
  $('.gtop button:nth-of-type(2)').textContent=expanded?'︽':eq.length+' ︾'
  forms.innerHTML=expanded?eq.map(({s,hide},i)=>'<div class="grow">'+btn('',()=>{idx=i;rows();draw()},'dot '+(i===idx?'chosen':''))+'<b style="background:'+colors[i%colors.length]+';opacity:'+(hide?.4:1)+'"></b><span>'+(['y(x)=','r(t)=',i?'y(t)=':'x(t)=','0='][kind])+'</span><input aria-label="Function '+(i+1)+'" data-eq="'+i+'" spellcheck=false value="'+esc(s)+'">'+btn(hide?'⊘':'◉',()=>{eq[i].hide=!hide;rows();refresh()})+btn('⌫',()=>{if(kind===2||eq.length===1)eq[i].s='';else eq.splice(i,1);idx=Math.min(idx,eq.length-1);rows();refresh()})+'</div>').join('')+(eq.length<6&&kind!==2?btn('＋　Add function',()=>{eq.push({s:'',hide:false});idx=eq.length-1;rows();forms.querySelectorAll('input')[idx].focus()},'add'):''):''
  $('.gtools').style.top=(expanded?eq.length*10.6+1.5:1)+'cqw'
  for(let f of forms.querySelectorAll('input')){
   f.onfocus=()=>{idx=+f.dataset.eq;forms.querySelectorAll('.dot').forEach((d,i)=>d.classList.toggle('chosen',i===idx))}
   f.oninput=()=>{eq[+f.dataset.eq].s=f.value;clearTimeout(pending);pending=setTimeout(refresh,180)}
   f.onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();refresh();f.blur()}}
  }
 }
 function refresh(persist=true){
  curves=[];markers=[];tangent=null;let bad=false
  eq.forEach(({s,hide},i)=>{
   if(!s.trim()||hide)return
   try{
    if(kind===3){let part=s.split('='),node=parse(norm(part.length===2?'('+part[0]+')-('+part[1]+')':s)).compile(),scope1=scope(control?.vars||{});curves[i]=(x,y)=>{scope1.x=x;scope1.y=y;return node.evaluate(scope1)}}
    else curves[i]=control?plotFunction(s,control.vars):compiled(s)
   }catch{bad=true}
  })
  el('trace').textContent=bad?'Check the function expression.':''
  if(!bad&&persist)saveGraph();draw()
 }
 function draw(){
  W=c.clientWidth;H=c.clientHeight-(control?.tab===1?231:control?.tab===2?208:0);if(!W||!H)return
  c.width=2*W;c.height=2*H;g.scale(2,2);scale=W/range
  let factor=10**Math.floor(Math.log10(range/5)),step=[1,2,5,10].find(n=>n*factor>=range/5)*factor
  let font=Math.max(11,W*.033)
  g.font=font+'px Segoe UI';g.fillStyle='#e4e8f0'
  function line(x1,y1,x2,y2,color,w=1){g.strokeStyle=color;g.lineWidth=w;g.beginPath();g.moveTo(x1,y1);g.lineTo(x2,y2);g.stroke()}
  let div=step/4
  for(let i=Math.floor(ix(0)/div),j=0;j<W/(div*scale)+2&&j<500;j++,i++){
   let x=X(i*div)
   if(gridOn)line(x,0,x,H,i%4?'#222d40':'#323d50')
   if(axes&&i%4===0)g.fillText(+((i*div).toPrecision(5)),x+3,Math.min(H-4,Math.max(15,Y(0)+font*1.15)))
  }
  for(let i=Math.floor(iy(H)/div),j=0;j<H/(div*scale)+2&&j<700;i++,j++){
   let y=Y(i*div)
   if(gridOn)line(0,y,W,y,i%4?'#222d40':'#323d50')
   if(axes&&i&&i%4===0)g.fillText(+((i*div).toPrecision(5)),Math.max(2,Math.min(W-32,X(0)+4)),y+4)
  }
  if(axes){
   line(X(0),0,X(0),H,'#8793a6',1.45);line(0,Y(0),W,Y(0),'#8793a6',1.45)
   g.fillStyle='#8793a6'
   for(let pts of [[[X(0),0],[X(0)-5,12],[X(0)+5,12]],[[W,Y(0)],[W-12,Y(0)-5],[W-12,Y(0)+5]]]){g.beginPath();pts.forEach(([a,b])=>g.lineTo(a,b));g.fill()}
  }
  let n=desktop&&kind===0?Math.ceil(W*(drag?1:1.6)):Math.max(750,Math.round(W*2))
  ;[...curves,tangent].forEach((f,i)=>{
   if(!f||kind===2&&i!==0)return
   let color=f===tangent?'#fff':colors[i%colors.length]
   if(kind===3){
    g.fillStyle=color;let prev=[],inc=Math.max(2,Math.floor(W/170))
    for(let y=0;y<H;y+=inc){let last;for(let x=0;x<W;x+=inc){let a;try{a=f(ix(x),iy(y))}catch{return}if(a*last<=0||a*prev[x]<=0)g.fillRect(x-inc/2,y-inc/2,inc+.4,inc+.4);last=prev[x]=a}}return
   }
   g.beginPath();g.strokeStyle=color;g.lineWidth=2.2
   let old
   for(let j=0;j<=n;j++){
    let t=j/n*2*Math.PI,x=ix(j*W/n),y
    if(kind===1){let r=safe(f,t/angle());x=r*Math.cos(t);y=r*Math.sin(t)}
    else if(kind===2){x=safe(f,t/angle());y=safe(curves[1],t/angle())}
    else y=safe(f,x)
    if(Number.isFinite(x+y)){if(Math.abs(old-Y(y))<H)g.lineTo(X(x),Y(y));else g.moveTo(X(x),Y(y))}
    old=Y(y)
   }
   g.stroke()
  })
  if(showTrace&&kind===0){let y=safe(curves[idx],last)
   if(Number.isFinite(y)){line(X(last),0,X(last),H,'#ffe78a88');line(0,Y(y),W,Y(y),'#ffe78a88');el('trace').textContent='x = '+fmt(last)+'    y = '+fmt(y)}}
  for(let [a,b] of markers){g.beginPath();g.arc(X(a),Y(b),4,0,Math.PI*2);g.fillStyle='#ffde87';g.fill()}
 }
 function reset(){range=10;cx=cy=0;draw()}
 function zoom(m){range=Math.max(1e-6,Math.min(1e6,range*m));draw()}
 function settingsPanel(){panel(sel('graphKind','Plot type',['Cartesian','Polar','Parametric','Implicit'],['Cartesian','Polar','Parametric','Implicit'][kind])+row(btn('Grid',()=>{gridOn=!gridOn;draw()}),btn('Axes',()=>{axes=!axes;draw()})))
 el('graphKind').onchange=()=>{kind=el('graphKind').selectedIndex;idx=0;eq=[['x^2-4'],['3*cos(3*t)'],['3*cos(t)','2*sin(t)'],['x^2+y^2=9']][kind].map(s=>({s,hide:false}));expanded=true;panel('');rows();refresh()}}
 function options(){panel(row(btn('Save PNG',()=>{let output=document.createElement('canvas');output.width=c.width;output.height=c.height;let ctx=output.getContext('2d');ctx.fillStyle='#0f182a';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(c,0,0);let a=document.createElement('a');a.download='Graph1.png';a.href=output.toDataURL();a.click()}),btn('Plot type',settingsPanel),btn('Center',reset)))}
 function zoomPanel(){panel(row(btn('Zoom in',()=>zoom(.67)),btn('Zoom out',()=>zoom(1.5)),btn('Reset',reset))+row(field('minX','x min',+ix(0).toPrecision(6)),field('maxX','x max',+ix(W).toPrecision(6)))+row(btn('Apply',()=>{let l=real(v('minX')),r=real(v('maxX'));if(r-l<1e-6||r-l>1e6)return toast('Choose a valid x range');cx=(r+l)/2;range=r-l;draw();panel('')})))}
 function toolsPanel(){panel(grid([['Trace',()=>{showTrace=!showTrace;panel('');draw()}],['Roots',()=>analyse('roots')],['Min / Max',()=>analyse('extrema')],['Intersection',()=>analyse('cross')],['Tangent',()=>analyse('tangent')],['Clear tools',()=>{showTrace=false;markers=[];tangent=null;el('trace').textContent='';panel('');draw()}]].map(([s,f])=>btn(s,f))))}
 function analyse(k){
  if(kind!==0||!curves[idx])return info('Select a visible Cartesian function.')
  let f=curves[idx],other=curves.find((x,i)=>i!==idx&&x)
  if(k==='cross'&&!other)return info('Add another function first.')
  let df=x=>{let h=1e-5*Math.max(1,Math.abs(x));return (safe(f,x+h)-safe(f,x-h))/(2*h)}
  if(k==='tangent'){let m=df(last),b=safe(f,last)-m*last;if(!Number.isFinite(m+b))return info('Choose a point in the domain.');tangent=x=>m*x+b;draw();return info('y = '+fmt(m)+'x + ('+fmt(b)+')')}
  let fn=k==='roots'?x=>safe(f,x):k==='cross'?x=>safe(f,x)-safe(other,x):df
  markers=[]
  for(let j=0;j<1000&&markers.length<25;j++){
   let a=ix(j/1000*W),b=a+range/1000,u=fn(a),v=fn(b)
   if(!Number.isFinite(u*v)||u*v>0||u===v)continue
   for(let i=0;i<48;i++){let mid=(a+b)/2;if(u*fn(mid)<=0)b=mid;else a=mid}
   let x=Math.abs(a)<1e-10?0:a,y=safe(f,x)
   if(Number.isFinite(y)&&Math.abs(fn(x))<1e-6&&(!markers.length||Math.abs(x-markers.at(-1)[0])>1e-6))markers.push([x,Math.abs(y)<1e-9?0:y])
  }
  draw();info(markers.map(([x,y])=>'('+fmt(x)+', '+fmt(y)+')').join('\n')||'No points detected in this view.')
 }
 function calcPanel(){if(kind!==0)return settingsPanel()
  panel(field('traceX','Evaluate at x',+last.toPrecision(6))+row(btn('Calculate',()=>{last=real(v('traceX'));showTrace=true;draw();info(curves.map((f,i)=>f?'y'+(i+1)+' = '+fmt(f(last)):'').join('\n'))}),btn('Derivative',()=>{last=real(v('traceX'));analyse('tangent')})))}
 function tablePanel(){if(kind===3)return info('Tables require a function of one variable.')
  let entries=[];for(let j=-5;j<=5;j++){let x=cx+j*range/10;entries.push([+x.toPrecision(6),...curves.map(f=>+safe(f,x).toPrecision(6))].join('    '))}
  info(['x    '+eq.map(o=>o.s).join('   '),...entries].join('\n'))}
 c.onwheel=e=>{e.preventDefault();zoom(e.deltaY>0?1.17:1/1.17)}
 c.onpointerdown=e=>{drag=[e.clientX,e.clientY,cx,cy];c.setPointerCapture(e.pointerId);last=ix(e.offsetX)}
 c.onlostpointercapture=()=>{drag=null;if(desktop)draw()}
 c.onpointermove=e=>{if(drag){cx=drag[2]-(e.clientX-drag[0])/scale;cy=drag[3]+(e.clientY-drag[1])/scale;draw()}else if(kind===0){last=ix(e.offsetX);if(showTrace)draw()}}
 let ro=new ResizeObserver(draw);ro.observe(c);cleanup=()=>{ro.disconnect();clearTimeout(pending);if(desktop){plotControls=null;lastDrawing=null}};rows();refresh()
}

themes[0][0]='Carbon'
for(let [name,hue] of [['Blue Realistic',208],['Green Realistic',145],['Blue',195],['Green',158],['Red',358],['Gold',42],['Violet',277]]){
 themes.push(['Gradient '+name,'hsl('+hue+' 72% 13%)','#bdddff','#20577c','#307ca3','#fff','hsl('+hue+' 67% 13%)','hsl('+hue+' 85% 93%)','#ffd371','#e3b2ff','#87ab94','1.5cqw'])
}
function scheme(i){
 if(!i)return null
 const h=[0,224,213,40,264,331,202,155,190,190,213,213,235,235,267,267,286,286,310,310,347,347,8,8,22,22,40,40,75,75,124,124,159,159,177,177,208,145,195,158,358,42,277][i]
 const pale=i===3||i>=9&&i<36&&i%2===1,gradient=i>=36,L=pale?92:gradient?18:i===6?7:16
 return {h,pale,L,gradient,bg:'hsl('+h+' '+(pale?22:gradient?70:40)+'% '+L+'%)',end:'hsl('+h+' 50% '+(pale?82:6)+'%)'}
}
let skinCache=new Map(),renderVersion=0
const allRects=[...art.keys,...art.second,art.space,[360,894,360,278,art.dpad]]
async function paintSkin(i){
 let sc=scheme(i),out=new Map()
 if(!sc)return out
 const cv=document.createElement('canvas'),g=cv.getContext('2d',{willReadFrequently:true})
 function color(s,l){g.fillStyle='hsl('+sc.h+' '+s+'% '+l+'%)';let hex=g.fillStyle;return [1,3,5].map(z=>parseInt(hex.slice(z,z+2),16))}
 const white=sc.pale?[25,27,33]:color(69,94),fn=sc.pale?color(22,96):color(56,sc.gradient?17:28),number=sc.pale?color(37,83):color(51,sc.gradient?10:20),border=color(50,sc.pale?39:64)
 for(let r of allRects){
  let [x,y,w,h,src]=r,img=new Image();img.src=src;await img.decode()
  cv.width=w;cv.height=h;g.drawImage(img,0,0)
  let d=g.getImageData(0,0,w,h),px=d.data,special=(x<360&&y===894)||(y===1652&&x>=640)
  for(let j=0;j<h;j++){
   let bg=color(sc.pale?22:sc.gradient?70:40,sc.L+(sc.gradient?(6-sc.L)*(j+y-270)/2094:0))
   for(let pos=j*w*4;pos<(j+1)*w*4;pos+=4){
    let r=px[pos],b=px[pos+2],green=px[pos+1],ma=Math.max(r,b,green),mi=Math.min(r,b,green),v
    let xIn=pos/4%w,hot=special&&(y===894?j>12&&j<107:j>52&&j<h-12)&&xIn>19&&xIn<w-19
    if(hot&&ma<12){v=[7,6,10]}
    else if(ma-mi>32){
      if(sc.pale&&!hot&&r>160&&green>110&&b<90)v=[134,82,14]
      else if(sc.pale&&!hot&&b>r)v=[89,49,126]
      else continue
    }else if(ma<13)v=ma<3?bg:border
    else if(ma<34)v=bg
    else if(ma>155)v=hot?[249,249,250]:white
    else if(ma>99)v=border
    else v=y>=1652&&y<2364&&w>=200&&i<36?number:fn
    for(let k=0;k<3;k++)px[pos+k]=v[k]
   }
  }
  g.putImageData(d,0,0);out.set(src,cv.toDataURL())
 }
 return out
}
function artwork(i){if(!skinCache.has(i)){if(skinCache.size>3)skinCache.delete(skinCache.keys().next().value);skinCache.set(i,paintSkin(i))}return skinCache.get(i)}
async function applyPaint(){
 let gen=++renderVersion,i=cfg.theme,sc=scheme(i)
 main.style.background=sc?'linear-gradient('+sc.bg+','+(sc.gradient?sc.end:sc.bg)+')':''
 pad.style.setProperty('--tone','none')
 if(!sc)return
 main.style.setProperty('--ind',sc.pale?'#252126':'#dedee2')
 let imgs=await artwork(i)
 if(gen!==renderVersion)return
 let nodes=pad.querySelectorAll('.face'),arr=second?[...art.second,art.space]:art.keys
 nodes.forEach((b,n)=>{let url=imgs.get(arr[n][4]);if(url)b.style.backgroundImage='url('+url+')'})
 if(el('joy'))el('joy').style.backgroundImage='url('+imgs.get(art.dpad)+')'
}
const updateStyle=style
style=function(){updateStyle();if(cfg.theme)applyPaint();else{renderVersion++;main.style.background='';main.style.removeProperty('--ind')}}
palette=function(){
 let idx=cfg.theme,rev=0,x0=null
 function go(i){idx=(i+themes.length)%themes.length;preview()}
 function preview(){
  let ver=++rev,t=themes[idx],sc=scheme(idx),bg=sc?'linear-gradient('+sc.bg+','+(sc.gradient?sc.end:sc.bg)+')':'#16191c'
  el('skinNum').textContent=(idx+1)+' / '+themes.length
  el('skinList').innerHTML=themes.map(([n],i)=>btn(n,()=>go(i),i===idx?'selected':'')).join('')
  el('skinList').querySelector('.selected').scrollIntoView({inline:'center',block:'nearest'})
  let target=el('skinSample')
  target.style.background=bg
  target.innerHTML='<div class="demoIndicator">S　 A　 RCL　 NORM　 MATH　 FRAC</div><div class="demoDisp" style="color:'+(idx?t[7]:'#000')+';background:'+(idx?t[6]:'#d4e4e3')+'">'+mathHTML('sqrt(2)/2+sqrt(2+sqrt(2+sqrt(2)))')+'<div>2.697476235</div></div>'+[...art.keys,[360,894,360,278,art.dpad]].map(r=>'<i style="'+region(r)+'background-image:url('+r[4]+')"></i>').join('')
  if(sc)artwork(idx).then(m=>{if(ver!==rev)return;target.querySelectorAll('i').forEach((b,j)=>{let url=m.get(j===art.keys.length?art.dpad:art.keys[j][4]);if(url)b.style.backgroundImage='url('+url+')'})})
 }
 function apply(){cfg.theme=idx;build();closePage()}
 openPanel('full skins','Calculator skin<small id="skinNum"></small>','<div class="tabs" id="skinList"></div><div class="demoWrap"><div id="skinSample"></div></div><div class="skinActions">'+btn('◀',()=>go(idx-1))+btn('✓　　 Select',apply,'primary')+btn('⚄ Random',()=>go(Math.floor(Math.random()*themes.length)))+btn('▶',()=>go(idx+1))+'</div>',closePage)
 let key=e=>{if(e.key==='ArrowRight')go(idx+1);if(e.key==='ArrowLeft')go(idx-1);if(e.key==='Enter')apply()};window.addEventListener('keydown',key);cleanup=()=>{rev++;window.removeEventListener('keydown',key)}
 let w=$('.demoWrap');w.onpointerdown=e=>{x0=e.clientX;w.setPointerCapture(e.pointerId)};w.onpointerup=e=>{if(Math.abs(e.clientX-x0)>35)go(idx+(e.clientX<x0?1:-1))}
 let distance=0,lastWheel=0
 w.addEventListener('wheel',e=>{
  if(e.ctrlKey||e.metaKey)return
  e.preventDefault()
  let delta=wheelPixels(e,w)
  if(e.timeStamp-lastWheel>200||distance*delta<0)distance=0
  lastWheel=e.timeStamp
  distance+=delta
  if(Math.abs(distance)>=45){go(idx+Math.sign(distance));distance=0}
 },{passive:false})
 preview()
}

const conversions=[
['Dimension','Length','Mile, Meter, Foot','Kilometer:km:1000|Centimeter:cm:0.01|Meter:m:1|Millimeter:mm:0.001|Micrometer:μm:1e-6|Nanometer:nm:1e-9|Inch:in:0.0254|Foot:ft:0.3048|Yard:yd:0.9144|Mile:mi:1609.344|Nautical mile:nmi:1852'],
['','Area','Hectare, square Meter, square Foot','Square meter:m²:1|Square foot:ft²:0.09290304|Hectare:ha:10000|Square kilometer:km²:1e6|Square centimeter:cm²:1e-4|Square inch:in²:0.00064516|Acre:ac:4046.8564224|Square mile:mi²:2589988.110336'],
['','Volume','Barrel, Liter, Fluid Ounce','Liter:L:1|US gallon:gal:3.785411784|Milliliter:mL:0.001|Cubic meter:m³:1000|Cubic foot:ft³:28.316846592|US fluid ounce:fl oz:0.0295735295625|US cup:cup:0.2365882365|Oil barrel:bbl:158.987294928|Imperial gallon:imp gal:4.54609'],
['Useful','Currency','US Dollar, Euro, British Pound, Swiss Franc',''],
['','Fuel consumption','Liters per 100 Kilometers, Liters per 100 Miles','Liter per 100 km:L/100km:1|Liter per 100 mi:L/100mi:0.621371192237|US MPG:mpg:-235.214583333|UK MPG:mpg UK:-282.4809363|Kilometer per liter:km/L:-100'],
['','Time','Day, Hour, Minute, Second','Hour:h:3600|Minute:min:60|Second:s:1|Day:d:86400|Week:wk:604800|Millisecond:ms:0.001|Microsecond:μs:1e-6|Nanosecond:ns:1e-9'],
['','Time zone','Convert dates and times between time zones',''],
['Mechanics','Pressure','Atmosphere, Bar, Pascal','Atmosphere:atm:101325|Bar:bar:100000|Pascal:Pa:1|Kilopascal:kPa:1000|Torr:Torr:133.322368421|PSI:psi:6894.757293'],
['','Weight','Gram, Kilogram, Pound, Ounce','Kilogram:kg:1|Pound:lb:0.45359237|Gram:g:0.001|Milligram:mg:1e-6|Tonne:t:1000|Ounce:oz:0.028349523125|Stone:st:6.35029318|Carat:ct:0.0002'],
['','Torque','Newton Meter, Meter-Kilogram Force','Newton meter:N m:1|Kilogram-force meter:kgf m:9.80665|Pound-force foot:lb ft:1.35581794833'],
['Motion','Speed','Miles per Hour, Kilometers per Hour','Kilometer per hour:km/h:0.2777777777777778|Mile per hour:mi/h:0.44704|Meter per second:m/s:1|Foot per second:ft/s:0.3048|Knot:kn:0.5144444444444445'],
['','Acceleration','Meters per second squared, Standard Gravity','Meter per second²:m/s²:1|Standard gravity:g:9.80665|Foot per second²:ft/s²:0.3048|Gal:Gal:0.01'],
['','Angular speed','Revolution per Hour, Degree per Hour','Revolution per hour:rev/h:360|Degree per hour:°/h:1|RPM:rpm:21600|Radian per second:rad/s:206264.806247'],
['','Flow rate','Liters per Minute, Gallons per Minute','Liter per minute:L/min:1|US gallon per minute:gal/min:3.785411784|Liter per second:L/s:60|Cubic meter per hour:m³/h:16.66666666666667'],
['','Frequency','Hertz, MegaHertz, GigaHertz','Hertz:Hz:1|Kilohertz:kHz:1000|Megahertz:MHz:1e6|Gigahertz:GHz:1e9|Terahertz:THz:1e12'],
['Chemistry','Density','Kilogram per Liter, Ounce per Gallon','Kilogram per liter:kg/L:1|Kilogram per m³:kg/m³:0.001|Gram per cm³:g/cm³:1|Ounce per US gallon:oz/gal:0.007489151707'],
['','Dynamic viscosity','Pascal Second, Poise','Pascal second:Pa s:1|Poise:P:0.1|Centipoise:cP:0.001'],
['','Kinematic viscosity','Square Meter per Second','Square meter per second:m²/s:1|Stokes:St:0.0001|Centistokes:cSt:1e-6'],
['','Mineralization','Parts per million, Parts per thousand','Parts per million:ppm:1e-6|Parts per thousand:‰:0.001|Percent:%:0.01|Parts per billion:ppb:1e-9'],
['Computing','Data storage (1KB=1000B)','Bit, Byte, Kilobyte, Kibibyte','Byte:B:1|Bit:bit:0.125|Kilobyte:kB:1000|Megabyte:MB:1e6|Gigabyte:GB:1e9|Terabyte:TB:1e12|Kibibyte:KiB:1024|Mebibyte:MiB:1048576|Gibibyte:GiB:1073741824|Tebibyte:TiB:1099511627776'],
['Energy','Energy','Joule, Calorie, BTU, Kilogram of TNT','Joule:J:1|Calorie:cal:4.184|Kilojoule:kJ:1000|Kilocalorie:kcal:4184|Watt hour:Wh:3600|Kilowatt hour:kWh:3600000|BTU:BTU:1055.05585262|Kilogram TNT:kg TNT:4184000|Electronvolt:eV:1.602176634e-19'],
['','Power','Kilowatt, Horsepower, Calories per Second','Watt:W:1|Kilowatt:kW:1000|Horsepower:hp:745.69987158|Megawatt:MW:1e6|Calorie per second:cal/s:4.184'],
['','Temperature','Celsius, Fahrenheit, Kelvin','Celsius:°C:1|Fahrenheit:°F:1|Kelvin:K:1'],
['Electricity','Electric charge','Coulomb, Ampere-hour, Faraday','Coulomb:C:1|Ampere-hour:Ah:3600|Milliampere-hour:mAh:3.6|Faraday:F:96485.33212'],
['','Electric current','Ampere, Milliampere, Microampere','Ampere:A:1|Milliampere:mA:0.001|Microampere:μA:1e-6|Kiloampere:kA:1000'],
['','Electrical resistance','Ohm, Volt per ampere','Ohm:Ω:1|Kiloohm:kΩ:1000|Megaohm:MΩ:1e6|Volt per ampere:V/A:1'],
['','Electric potential','Volt, Kilovolt, Watt per ampere','Volt:V:1|Kilovolt:kV:1000|Millivolt:mV:0.001|Watt per ampere:W/A:1'],
['','Electric capacitance','Farad, Millifarad','Farad:F:1|Millifarad:mF:0.001|Microfarad:μF:1e-6|Nanofarad:nF:1e-9|Picofarad:pF:1e-12'],
['','Gain','Decibel, Neper, Power Ratio','Decibel:dB:1|Neper:Np:8.685889638065|Power ratio:ratio:1'],
['Photometry','Luminance','Candela per Square Meter, Lambert','Candela per m²:cd/m²:1|Lambert:L:3183.09886184|Nit:nt:1|Stilb:sb:10000'],
['','Illuminance','Lumen per Square Meter, Lux, Phot','Lux:lx:1|Phot:ph:10000|Lumen per m²:lm/m²:1|Foot-candle:fc:10.7639104167'],
['Radioactivity','Radiation','Gray, Rad','Gray:Gy:1|Rad:rad:0.01|Milligray:mGy:0.001'],
['','Radioactivity','Becquerel, Curie, Rutherford','Becquerel:Bq:1|Curie:Ci:37000000000|Rutherford:Rd:1000000'],
['Magnetism','Magnetic flux density','Tesla, Gamma, Gauss','Tesla:T:1|Gauss:G:0.0001|Gamma:γ:1e-9|Millitesla:mT:0.001'],
['Mathematics','Angle','Degree, Minute of Arc, Second of Arc','Degree:°:1|Radian:rad:57.29577951308232|Gradian:grad:0.9|Minute of arc:′:0.016666666666666666|Second of arc:″:0.0002777777777777778|Turn:rev:360'],
['','Units and fractions','Unit, Pair, Dozen, Half','Unit:unit:1|Pair:pair:2|Dozen:doz:12|Half:½:0.5|Quarter:¼:0.25|Gross:gross:144'],
['','SI prefixes','Giga, Mega, Kilo, Milli, Micro','Giga:G:1e9|Mega:M:1e6|Kilo:k:1000|Base:1:1|Milli:m:0.001|Micro:μ:1e-6|Nano:n:1e-9|Pico:p:1e-12|Tera:T:1e12'],
['','Astronomical distance','Astronomical Unit, Light Year','Astronomical unit:au:149597870700|Light year:ly:9460730472580800|Parsec:pc:3.085677581491367e16|Kilometer:km:1000|Meter:m:1'],
['Other','Typography','Point, Pica','Point:pt:1|Pica:pc:12|Inch:in:72|CSS pixel:px:0.75|Millimeter:mm:2.83464566929134']]

function measures(i){return conversions[i][3].split('|').map(t=>{let [name,symbol,f]=t.split(':');return {name,symbol,m:+f}})}
function convertValue(i,x,a,b){
 let u=measures(i),k=u[a].m,l=u[b].m
 if(i===22){let c=a===1?(x-32)/1.8:a===2?x-273.15:x;return b===1?c*1.8+32:b===2?c+273.15:c}
 if(i===28){let d=a===2?10*Math.log10(x):x*k;return b===2?10**(d/10):d/l}
 let v=k<0?-k/x:k*x
 return l<0?-l/v:v/l
}
function convertHistory(favorite){
 let key=favorite?'favConv':'recentConv',data=read(key,[])
 let items=data.map(([i,a,b,s])=>{let u=measures(i)
 return btn('<small>'+esc(conversions[i][1])+'</small>'+esc((s?s+'  ':'')+u[a].symbol+' → '+u[b].symbol),()=>unitCalc(i,a,b,s||E.value),'item')})
 page(favorite?'Favorite conversions':'History',items.join('')||'<p>'+ (favorite?'Use the heart in a converter to save a pair.':'Finish a conversion with = to see it here.')+'</p>',unitList)
}
function timeZone(){
 let zones=['UTC',...Intl.supportedValuesOf('timeZone')],now=new Date()
 let iso=new Date(now.getTime()-now.getTimezoneOffset()*60000).toISOString().slice(0,16)
 page('Time zone','<label>Local time on this PC<input type="datetime-local" id="tztime" value="'+iso+'"></label>'+sel('destzone','Convert to',zones,'UTC')+run(()=>new Intl.DateTimeFormat(undefined,{dateStyle:'full',timeStyle:'long',timeZone:v('destzone')}).format(new Date(v('tztime'))),'Convert'),unitList)
}
function unitList(){
 function item(id,title,desc,fn){return btn('<img src="'+art.units[id]+'" alt=""><span><b>'+esc(title)+'</b>'+(desc?'<small>'+esc(desc)+'</small>':'')+'</span>',fn,'unitItem')}
 openPanel('full unitList','Unit Converter','<input id="searchUnits" hidden placeholder="Search units" aria-label="Search units">'+item(0,'Favorite conversions','',()=>convertHistory(true))+item(1,'History','',()=>convertHistory(false))+'<div id="catalog"></div>',closePage)
 $('header span').insertAdjacentHTML('beforeend',btn('⌕',()=>{let s=el('searchUnits');s.hidden=!s.hidden;if(!s.hidden)s.focus();else{s.value='';draw('')}},'searchicon'))
 function draw(q){el('catalog').innerHTML=conversions.map(([cat,t,d,data],i)=>[t,d,data].join(' ').toLowerCase().includes(q.toLowerCase())?((cat&&!q?'<h4>'+cat+'</h4>':'')+item(i+2,t,d,i===3?currency:i===6?timeZone:()=>unitCalc(i))):'').join('')}
 draw('');el('searchUnits').oninput=e=>draw(e.target.value)
}
function unitCalc(i=0,from=0,to=1,start=E.value){
 let u=measures(i),name=conversions[i][1]
 function selUnit(id,x){return '<select id="'+id+'" aria-label="'+id+' unit">'+u.map(({name},j)=>'<option value="'+j+'" '+(x===j?'selected':'')+'>'+esc(name)+'</option>').join('')+'</select>'}
 let keys=['^(-1)','left','right','del','ac','÷','^','√(','²','abs(','(',')','nthRoot(','!','logb(','7','8','9','÷','4','5','6','×','1','2','3','−','%','0','.','+','ALL','×10^','Ans','=']
 openPanel('full convert',name,'<div class="converter"><div class="cvDisp"><div><input id="cv" autocomplete="off" aria-label="Conversion input" value="'+esc(start)+'"><b id="fromLabel"></b></div><div><output id="cvAnswer"></output><b id="toLabel"></b></div><small id="cvStatus"></small></div><div class="cvPair">'+selUnit('from',from)+btn('⇄',()=>{let a=v('from');el('from').value=v('to');el('to').value=a;update()})+selUnit('to',to)+'</div><div class="cvKeys">'+art.convert.map(([x,y,w,h,img],j)=>'<button aria-label="'+esc(keys[j])+'" style="left:'+x/10.8+'%;top:'+(y-881)/14.84+'%;width:'+w/10.8+'%;height:'+h/14.84+'%;background-image:url('+img+')"'+bind(()=>push(keys[j]))+'></button>').join('')+'</div></div>',unitList)
 $('header span').insertAdjacentHTML('beforeend',btn('♡',favorite,'searchicon'))
 let input=el('cv'),status=el('cvStatus'),answer=el('cvAnswer')
 function favIndex(a){return a.findIndex(([j,f,t])=>j===i&&from===f&&to===t)}
 function favorite(){let list=read('favConv',[]),index=favIndex(list);if(index>=0)list.splice(index,1);else list.push([i,from,to,'']);save('favConv',list);update()}
 function update(){
  from=+v('from');to=+v('to');el('fromLabel').textContent=u[from].symbol;el('toLabel').textContent=u[to].symbol;status.textContent='';$('header .searchicon').textContent=favIndex(read('favConv',[]))<0?'♡':'♥'
  try{answer.textContent=fmt(convertValue(i,real(input.value),from,to))}catch{answer.textContent=''}
 }
 function push(k){
 let a=input.selectionStart,b=input.selectionEnd
 if(k==='ALL'){try{let x=real(input.value);page(name,list(u.map(({name,symbol},j)=>[name,fmt(convertValue(i,x,from,j))+' '+symbol]),(_,t)=>unitCalc(i,from,u.findIndex(o=>o.name===t),input.value)),()=>unitCalc(i,from,to,input.value))}catch(e){toast('Enter a number first.')}return}
 input.focus()
 if(k==='ac')input.value=''
 else if(k==='='){update();if(answer.textContent){save('recentConv',[[i,from,to,input.value],...read('recentConv',[])].slice(0,100));status.textContent='Saved to history'}else status.textContent='Check the expression.';return}
 else if(k==='left'||k==='right'){let p=Math.max(0,Math.min(input.value.length,a+(k==='left'?-1:1)));input.setSelectionRange(p,p)}
 else if(k==='del')input.setRangeText('',a===b?Math.max(0,a-1):a,b,'end')
 else input.setRangeText(k,a,b,'end')
 update()
 }
 input.oninput=update;input.onkeydown=e=>{if(e.key==='Enter'||e.key==='='){e.preventDefault();push('=')}};el('from').onchange=el('to').onchange=update
 input.focus();input.select();update()
}
units=unitList

function inkGuess(paths){
 let all=paths.flat(),xs=all.map(p=>p[0]),ys=all.map(p=>p[1]),w=Math.max(...xs)-Math.min(...xs),h=Math.max(...ys)-Math.min(...ys)
 if(w<9&&h<9)return ['.']
 if(w<h*.13)return ['1','/']
 if(h<w*.15)return ['−','=']
 function dir(p){let dx=p.at(-1)[0]-p[0][0],dy=p.at(-1)[1]-p[0][1];return Math.abs(dx)>2.5*Math.abs(dy)?0:Math.abs(dy)>2.5*Math.abs(dx)?1:dx*dy<0?2:3}
 if(paths.length===2){let d=paths.map(dir).sort().join('');if(d==='01')return ['+','4'];if(d==='23')return ['×','+'];if(d==='00')return ['=','−']}
 let samples={
 '0':'51 91 99 19 11 51','1':'25 61 69','2':'13 31 71 93 95 19 99','3':'11 91 55 85 98 79 29 18','4':'61 15 96 75 71 79','5':'91 21 15 65 96 88 59 19','6':'81 41 14 18 59 98 96 65 35 16','7':'11 91 39','8':'55 22 41 81 93 55 17 29 79 97 55','9':'94 64 24 12 41 91 98 69 29','/':'91 19','(':'81 35 89',')':'21 75 29','√':'14 26 49 81 91','π':'12 92 32 29 72 79','+':'15 95 55 51 59','×':'11 99 55 91 19'}
 function sample(p){
 let lengths=[0];for(let i=1;i<p.length;i++)lengths.push(lengths[i-1]+Math.hypot(p[i][0]-p[i-1][0],p[i][1]-p[i-1][1]))
 return Array.from({length:32},(_,i)=>{let q=i*lengths.at(-1)/31,j=Math.max(1,lengths.findIndex(x=>x>=q)),a=p[j-1],b=p[j],f=(q-lengths[j-1])/(lengths[j]-lengths[j-1]||1);return [a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]})
 }
 let drawn=sample(all.map(([a,b])=>[1+(a-Math.min(...xs))*8/w,1+(b-Math.min(...ys))*8/h]))
 let cost=p=>drawn.reduce((s,q,i)=>s+Math.hypot(q[0]-p[i][0],q[1]-p[i][1]),0)
 return Object.entries(samples).map(([label,s])=>{let pts=sample(s.split(' ').map(x=>[+x[0],+x[1]]));return [label,Math.min(cost(pts),cost(pts.reverse()))]}).sort((a,b)=>a[1]-b[1]).slice(0,5).map(v=>v[0])
}
scan=function(){
 let native=null,paths=[],drawing=false,stream,stale=false
 function shut(){if(stream)stream.getTracks().forEach(t=>t.stop());stream=null;if(el('cameraFeed'))el('cameraFeed').hidden=true}
 function ask(msg){if(!native)return toast('Image recognition requires Calc991.exe');native.postMessage(msg)}
 async function camera(){
  try{if(stream){shut();return}
  let active=await navigator.mediaDevices.getUserMedia({audio:false,video:{width:{ideal:1280},height:{ideal:720}}})
  if(stale){active.getTracks().forEach(t=>t.stop());return}
  stream=active;let video=el('liveFeed');video.srcObject=stream;el('cameraFeed').hidden=false;await video.play()
  }catch{shut();toast('Camera unavailable. Choose a saved image instead.')}
 }
 function frame(im,w,h){
  let canvas=document.createElement('canvas'),scale=Math.min(1,1920/Math.max(w,h));canvas.width=w*scale;canvas.height=h*scale
  let c=canvas.getContext('2d');c.fillStyle='#fff';c.fillRect(0,0,canvas.width,canvas.height);c.drawImage(im,0,0,canvas.width,canvas.height);ask('frame:'+canvas.toDataURL('image/jpeg',.96).split(',')[1])
 }
 function capture(){let v=el('liveFeed');if(!v.videoWidth)return;frame(v,v.videoWidth,v.videoHeight);shut()}
 async function paste(){
  try{for(let item of await navigator.clipboard.read())for(let type of item.types)if(type.startsWith('image/')){let im=await createImageBitmap(await item.getType(type));frame(im,im.width,im.height);im.close();return}
  toast('Copy an image first.')}catch{toast('Choose an image file or paste with Ctrl+V.')}
 }
 function pasteEvent(e){for(let f of e.clipboardData.files)if(f.type.startsWith('image/')){e.preventDefault();createImageBitmap(f).then(im=>{if(!stale)frame(im,im.width,im.height);im.close()})}}
 function response(e){if(typeof e.data!=='string'||!el('ocr'))return
  if(/^[lI|]$/.test(e.data.trim())){el('guesses').innerHTML=btn('1',()=>el('ocr').value='1')+btn('l',()=>el('ocr').value='l');el('inkMsg').textContent='Did you mean 1 or l? Choose the intended symbol.';return}
  if(!e.data||e.data.startsWith('ERROR ')){el('ocr').value='';el('inkMsg').textContent=e.data.slice(6)||'No text detected. Try a tighter crop.';return}
  el('inkMsg').textContent='Check the recognized text before calculating.'
 }
 let nativeOptions=native?row(btn('Choose image',()=>ask('scan')),btn('Camera',camera),btn('Paste image',paste)):'<small>Open Calc991.exe for Windows image and handwriting recognition.</small>'
 openPanel('full inkPage','Math input',nativeOptions+'<div id="cameraFeed" hidden><video id="liveFeed" muted playsinline></video>'+row(btn('Capture',capture,'primary'),btn('Stop',shut))+'</div><small>Draw one symbol and select a suggestion, or use Windows Ink for a whole line.</small><canvas id="inkPad" width="1000" height="440"></canvas><div id="guesses" class="row"></div>'+row(btn('Undo',()=>{paths.pop();paint()}),btn('Clear',()=>{paths=[];paint()}),native?btn('Read line',()=>{if(paths.length)ask('ink:'+paths.map(p=>p.map(x=>x.join(',')).join(';')).join('|'))}):'')+'<small id="inkMsg">Use a single line of printed math for image recognition.</small>'+field('ocr','Expression',E.value,true)+row(btn('⌫',()=>{el('ocr').value=v('ocr').slice(0,-1)}),btn('Use expression',()=>{let text=v('ocr');closePage();recall(text)},'primary')),closePage)
 let canvas=el('inkPad'),ctx=canvas.getContext('2d')
 function point(e){let box=canvas.getBoundingClientRect();return [Math.round((e.clientX-box.left)*canvas.width/box.width),Math.round((e.clientY-box.top)*canvas.height/box.height)]}
 function paint(guess=true){ctx.clearRect(0,0,canvas.width,canvas.height);ctx.lineCap='round';ctx.lineJoin='round';ctx.lineWidth=6;ctx.strokeStyle='#e7dbff';for(let seq of paths){ctx.beginPath();ctx.moveTo(...seq[0]);seq.forEach(q=>ctx.lineTo(...q));ctx.stroke()}
 if(guess)el('guesses').innerHTML=paths.length?inkGuess(paths).map(l=>btn(l,()=>{el('ocr').value+=l==='√'?'√(':l;paths=[];paint()})).join(''):''}
 canvas.onpointerdown=e=>{drawing=true;canvas.setPointerCapture(e.pointerId);paths.push([point(e)])}
 canvas.onpointermove=e=>{if(drawing&&paths.at(-1).length<1600){paths.at(-1).push(point(e));paint(false)}}
 canvas.onlostpointercapture=()=>{drawing=false;paint()}
 document.addEventListener('paste',pasteEvent)
 native?.addEventListener('message',response)
 cleanup=()=>{stale=true;shut();document.removeEventListener('paste',pasteEvent);native?.removeEventListener('message',response)}
}

primary[31][2]='@matrixMenu';primary[31][3]='@matrixSize'
secondary[23][1]='@matrixSize'
let constantRecords=[
 ['Universal','h','Planck constant','6.62607015e-34','J s'],
 ['','ℏ','Planck constant, rationalized','1.0545718176461565e-34','J s'],
 ['','c₀','Speed of light in vacuum','299792458','m s⁻¹'],
 ['','ε₀','Electric constant','8.8541878128e-12','F m⁻¹'],
 ['','μ₀','Magnetic constant','1.25663706212e-6','N A⁻²'],
 ['','Z₀','Characteristic impedance of vacuum','376.730313668','Ω'],
 ['','G','Newtonian constant of gravitation','6.67430e-11','m³ kg⁻¹ s⁻²'],
 ['','lₚ','Planck length','1.616255e-35','m'],
 ['','tₚ','Planck time','5.391247e-44','s'],
 ['Electromagnetic','μₙ','Nuclear magneton','5.0507837461e-27','J T⁻¹'],
 ['','μᵦ','Bohr magneton','9.2740100783e-24','J T⁻¹'],
 ['','e','Elementary charge','1.602176634e-19','C'],
 ['','Φ₀','Magnetic flux quantum','2.067833848e-15','Wb'],
 ['Atomic','mₑ','Electron mass','9.1093837e-31','kg'],
 ['','mₚ','Proton mass','1.672621926e-27','kg'],
 ['','mₙ','Neutron mass','1.674927498e-27','kg'],
 ['','u','Atomic mass constant','1.6605390666e-27','kg'],
 ['','a₀','Bohr radius','5.291772109e-11','m'],
 ['Physical chemistry','k','Boltzmann constant','1.380649e-23','J K⁻¹'],
 ['','Nₐ','Avogadro constant','6.02214076e23','mol⁻¹'],
 ['','R','Molar gas constant','8.314462618','J mol⁻¹ K⁻¹'],
 ['','F','Faraday constant','96485.33212','C mol⁻¹'],
 ['','σ','Stefan–Boltzmann constant','5.670374419e-8','W m⁻² K⁻⁴'],
 ['Other','g₀','Standard gravity','9.80665','m s⁻²'],
 ['','atm','Standard atmosphere','101325','Pa'],
 ['','au','Astronomical unit','149597870700','m'],
 ['','π','Pi','π',''],['','e','Euler’s number','e',''],['','φ','Golden ratio','(1+√(5))/2','']]
function chooseConstants(){
 let fav=read('favs',[]),custom=read('custom',[]).map(([name,num],i)=>[i===0?'My constants':'','★',name,num,''])
 function item([cat,sym,label,x,unit]){
 let val=esc(x).replace(/e(-?\d+)$/,' × 10<sup>$1</sup>')
 return '<div class="constRow">'+btn('<em>'+esc(sym)+'</em><div>'+esc(label)+'<small>'+val+' '+esc(unit)+'</small></div>',()=>use('('+x+')'))+btn(fav.includes(label)?'★':'☆',()=>{fav=fav.includes(label)?fav.filter(l=>l!==label):[...fav,label];save('favs',fav);let y=S.scrollTop;chooseConstants();S.scrollTop=y})+'</div>'
 }
 let records=custom.concat(constantRecords)
 openPanel('constantPanel','Constants',(fav.length?'<h4>Favorites</h4>'+records.filter(a=>fav.includes(a[2])).map(item).join(''):'')+records.map(a=>(a[0]?'<h4>'+a[0]+'</h4>':'')+item(a)).join(''))
 $('header').innerHTML=btn(icons('close'),closePage)+'<span>Constants</span>'+btn('?',()=>page('Constants','<p>Choose a constant to insert it. Use ☆ to keep frequent choices at the top. Values are approximate where applicable.</p>',chooseConstants))+btn('＋ Create',()=>page('Create constant',field('newName','Name')+field('newVal','Value')+row(btn('Save',()=>{try{
 let n=v('newName').trim();if(!n)throw Error('Enter a name');let a=read('custom',[]).filter(([k])=>k!==n);a.push([n,String(real(v('newVal')))]);save('custom',a);chooseConstants()
 }catch(e){toast(e.message)}},'primary')),chooseConstants),'create')
}
function matrixChoices(){
 const a=[['Insert matrix','Maximum dimensions are 7×7',()=>matrixSize()],['Det(matrix)','Calculates the determinant.',()=>matrixSize('det')],['Inverse(matrix)','Returns the inverse of the matrix.',()=>matrixSize('inv')],['MatrixRank(matrix)','Returns the rank of the matrix.',()=>matrixSize('rank')],['Transpose(matrix)','Transposes the matrix.',()=>matrixSize('transpose')],['IdentityMatrix(dimension)','Returns the identity matrix.',()=>page('Identity matrix',sel('dim','Dimension',[1,2,3,4,5,6,7],3)+row(btn('Insert',()=>use(fmt(math.identity(+v('dim')))),'primary')),matrixChoices)],['RowReduce(matrix)','Returns the reduced row-echelon form.',()=>matrixSize('rref')],['Eigenvalues(matrix)','Calculate the eigenvalues.',()=>matrixSize('eigval')],['Diagonal(list)','Returns the diagonal of a matrix.',()=>matrixSize('diag')],['Matrix operations','Multiply matrices, solve Ax = B and more.',()=>matrix()]]
 openPanel('matrixMenu','Matrix',a.map(([t,d,f],i)=>btn('<small>'+(i+1)+'</small><span>'+t+'<small>'+d+'</small></span><strong>'+(i===0?'✎':'ⓘ')+'</strong>',f,'matrixLine')).join(''))
}
function matrixSize(fn=''){
 let r=3,c=3
 openPanel('matrixSize','Matrix','Tap a cell to select matrix size<div id="sizes"></div><div id="sizeText"></div>'+btn('SELECT',()=>matrixCells(r,c,fn),'primary'))
 function select(y,x){r=y;c=x;el('sizes').style.gridTemplateColumns=Array.from({length:7},(_,i)=>i<x?'1.3fr':'1fr').join(' ');el('sizes').style.gridTemplateRows=Array.from({length:7},(_,i)=>i<y?'1.3fr':'1fr').join(' ')
 let nodes=el('sizes').children;for(let i=0;i<49;i++)nodes[i].classList.toggle('sel',i%7<x&&Math.floor(i/7)<y);el('sizeText').textContent=y+' × '+x}
 el('sizes').innerHTML=Array.from({length:49},(_,i)=>{let y=1+Math.floor(i/7),x=i%7+1;return btn(y===1?x:x===1?y:'',()=>select(y,x))}).join('');select(3,3)
}
function matrixCells(r,c,fn){
 function insertGrid(){
 try{let x=Array.from({length:r},(_,i)=>Array.from({length:c},(_,j)=>real(v('cell'+(i*c+j))||'0')))
 let s=JSON.stringify(x)
 if(fn)s=fn+'('+s+')'
 use(s)
 }catch(e){toast(e.message)}}
 page('Matrix  '+r+' × '+c,'<div id="editCells" style="grid-template-columns:repeat('+c+',minmax(0,1fr))">'+Array.from({length:r*c},(_,i)=>'<input id="cell'+i+'" aria-label="Row '+(1+Math.floor(i/c))+' column '+(i%c+1)+'" placeholder="0">').join('')+'</div>'+row(btn('Insert',insertGrid,'primary')),()=>matrixSize(fn))
 el('cell0').focus()
}
Object.assign(extras,{matrixMenu:matrixChoices,matrixSize:()=>matrixSize(),constants:chooseConstants})

function wheelPixels(e,list){
 const delta=Math.abs(e.deltaX)>Math.abs(e.deltaY)?e.deltaX:e.deltaY
 return delta*(e.deltaMode===1?16:e.deltaMode===2?list.clientWidth:1)
}

// Use delegation because opening a panel or choosing a skin rebuilds the buttons.
function enableListScrolling(container){
 const selector='.tabs,.periodic,.seg,.row,.tools,.skinActions,.gbottom'
 function listAt(target){
  if(target.closest('input,select,textarea,[contenteditable="true"]'))return null
  const list=target.closest(selector)
  return list&&list.scrollWidth>list.clientWidth+1?list:null
 }
 container.addEventListener('wheel',e=>{
  if(e.defaultPrevented||e.ctrlKey||e.metaKey)return
  const list=listAt(e.target)
  if(!list)return
  const delta=wheelPixels(e,list)
  if(!delta)return
  const max=list.scrollWidth-list.clientWidth
  if(delta<0?list.scrollLeft<=0:list.scrollLeft>=max-0.5)return
  e.preventDefault()
  list.scrollLeft+=delta
 },{passive:false})

 let drag=null,blockClick=null
 function finish(e){
  if(!drag||e&&e.pointerId!==drag.id)return
  const {list,active,id}=drag
  drag=null
  if(active){
   list.classList.remove('dragScrolling')
   if(e?.type==='pointerup')blockClick=list
   if(list.hasPointerCapture(id))list.releasePointerCapture(id)
  }
 }
 container.addEventListener('pointerdown',e=>{
  blockClick=null
  if(e.button!==0||!e.isPrimary||e.pointerType==='touch')return
  const list=listAt(e.target)
  if(!list||e.clientY>=list.getBoundingClientRect().top+list.clientHeight)return
  drag={list,id:e.pointerId,x:e.clientX,y:e.clientY,left:list.scrollLeft,active:false}
 },true)
 window.addEventListener('pointermove',e=>{
  if(!drag||drag.id!==e.pointerId)return
  if(!(e.buttons&1)||!drag.list.isConnected){finish(e);return}
  const dx=e.clientX-drag.x,dy=e.clientY-drag.y
  if(!drag.active){
   if(Math.max(Math.abs(dx),Math.abs(dy))<5)return
   if(Math.abs(dy)>Math.abs(dx)){finish(e);return}
   drag.active=true
   drag.list.setPointerCapture(e.pointerId)
   drag.list.classList.add('dragScrolling')
  }
  e.preventDefault()
  drag.list.scrollLeft=drag.left-dx
 },true)
 for(const event of ['pointerup','pointercancel','lostpointercapture'])window.addEventListener(event,finish,true)
 window.addEventListener('blur',()=>finish())
 container.addEventListener('click',e=>{
  if(blockClick&&e.detail&&blockClick.contains(e.target)){
   e.preventDefault()
   e.stopImmediatePropagation()
  }
  blockClick=null
 },true)
}
enableListScrolling(V)
