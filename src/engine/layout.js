// Coordinates use a 400-unit wide drawing surface. WinForms scales to monitor DPI.
function col(h,s,l){
 s/=100;l/=100
 let f=n=>{let k=(n+h/30)%12;return Math.round(255*(l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)))).toString(16).padStart(2,'0')}
 return '#'+f(0)+f(8)+f(4)
}
function rgb(s){return s.startsWith('hsl')?col(...s.match(/\d+/g).map(Number)):s}
function theme(i){
 if(i===customIndex&&design)return customTheme(design)
 let t=themes[i],u=scheme(i)
 return [i,rgb(i?t[6]:'#d9e8e5'),rgb(i?t[7]:'#182526'),u?.h??0,+!!u?.pale,+!!u?.gradient,u?.L??0]
}
function mathBox(q,x,y,f,paint){
 let pos=q.dataset.pos??-1,parts=q.children.filter(k=>k.tag!=='svg'),s=q.literal||''
 let caret=q.has('mathCaret'),slot=q.has('operand'),rad=q.has('radical'),frac=q.has('quotient')||q.has('stack'),up=q.has('raised')||q.has('rootIndex')||q.has('power'),down=q.has('lowered')
 if(q.has('bracket'))s=q.has('leftBracket')?'(':')'
 if(slot)s='□'
 if(caret)s='│'
 if(up||down)f*=.79
 if(!parts.length){
  let w=caret?1:slot?f*.86:q.has('mathOp')?f*.94:Math.max(1,Array.from(s).reduce((sum,c)=>sum+(/[iIl.!,]/.test(c)?.29:/[()]/.test(c)?.39:/[\d]/.test(c)?.56:.61)*f,0))
  if(paint)emit('glyph',x,y,w,f,s,pos,caret?'caret':q.has('activeOperand')||q.has('selectedMath')?'sel':slot?'box':q.has('matched')?'match':'')
  return [w,f*1.23]
 }
 let sizes=parts.map(a=>mathBox(a,0,0,f,false))
 if(q.has('mathParen')&&parts.length===3){
  let [w,h]=sizes[1],height=Math.max(f*1.22,h+f*.13),width=Math.min(f*.74,f*.36+height*.075)
  if(paint){
   for(let j of [0,2])emit('paren',x+(j?w+width:0),y,width,height,j?')':'(',parts[j].dataset.pos??-1,parts[j].has('matched')?'match':'')
   mathBox(parts[1],x+width,y+(height-h)/2,f,true)
  }
  return [w+2*width,height]
 }
 let w=frac?Math.max(...sizes.map(a=>a[0]))+5:sizes.reduce((a,b)=>a+b[0],0)+(rad?f*.73:0)
 let h=frac?sizes.reduce((a,b)=>a+b[1],3):Math.max(...sizes.map(a=>a[1]))+(rad?3:up||down?f*.72:0)
 if(paint){
  if(rad){emit('radical',x,y,w,h,f);x+=f*.73}
  if(frac)emit('line',x,y+sizes[0][1]+1,w)
  for(let i=0;i<parts.length;i++){
   let [u,v]=sizes[i]
   mathBox(parts[i],frac?x+(w-u)/2:x,frac||up?y:y+(h-v)*(rad||down?1:.5),f,true)
   if(frac)y+=v+3;else x+=u
  }
 }
 return [w,h]
}
function panelItem(q,x,y,w){
 if(q.hidden||q.style.display==='none')return 0
 let a=q.children,tag=q.tag,cls=q.className,id=q.id,k=q.key
 let has=c=>q.has(c),text=q.textContent
 function box(type,h,t='',sub='',img='',size=14,bg=''){
  emit(type,k,x,y,w,h,t,sub,img,size,bg,cls)
  return h+5
 }
 if(q.parent?.has('gtop')&&tag==='span')return 40
 if(tag==='button'){
  nodes.set(k,q)
  for(const [parent,role] of [['tools','toolsChild'],['gbottom','bottomChild'],['skinActions','skinChoice'],['seg','segChild']]){
   if(q.parent.has(parent))cls+=' '+role
  }
  let small=q.querySelectorAll('small'),sub=small.map(plain).filter(t=>t.length>2).join('  ')
  for(let t of small)if(t.textContent.length>2)text=text.replace(t.textContent,'')
  let img=q.querySelector('img')?.a.src||''
  if(V.has('expressionMenu')&&has('item')){
   // Each compact row is also its full click target, with no dead space between rows.
   const row=31
   emit('button',k,x,y,w,row,text,'','',12.5,'',cls.split(' ').find(c=>c.startsWith('expr-')))
   return row
  }
  if(has('category')){x+=14;w-=28;y+=10;return 23+box('button',71,text,'',img,20,q.style.background)}
  if(has('matrixLine'))return box('button',65,text,sub,img)
  text=text.replace('skinNEW','skin   NEW');if(has('dot'))text=has('chosen')?'◉':'○'
  if(!text)text=q.a['aria-label']||q.querySelector('svg')?.a['aria-label']||''
  if(has('item')&&V.has('angle'))text=(has('active')?'◉   ':'○   ')+text.replace('Sin','     Sin')
  if(q.parent.has('tools')||q.parent.has('gbottom'))text=text.slice(0,1)+'   '+text.slice(1)
  let stack=q.querySelector('.stack')
  if(stack)text=stack.children.map(plain).join(' / ')
  if(q.parent.has('gtools'))return box('button',38,text,'','',20,'#22272e')
  if(q.parent.has('gtop')&&q.tag==='button')return box('button',40,text,'','',22)
  let h=has('round')?34:q.parent.has('modeRow')?57:has('item')?54:q.parent.has('group')?43:q.parent.has('seg')?32:q.parent.has('tools')?52:has('add')?32:40
  return box('button',h,text,sub,img,q.parent.has('tools')?10:has('round')?14:has('item')?15:14,has('primary')||has('active')||has('selected')||has('sel')?'#ac83ef':'')
 }
 if(tag==='select'||tag==='input'||tag==='textarea'){
  nodes.set(k,q)
  let h=tag==='textarea'?107:36,opts=tag==='select'?q.children.map(b=>[b.a.value??b.textContent,b.textContent].join('\u001e')).join('\u001f'):''
  emit(tag,k,x,y,w,h,q.value,opts,q.selectionStart,q.selectionEnd,focusId===k?1:0,q.a.placeholder||'',q.id,q.parent.className)
  return h+6
 }
 if(tag==='br')return 5
 if(tag==='hr')return 8
 if(tag==='svg'||tag==='img')return 0
 if(has('cvDisp')){
  emit('cv',k,x+5,y,w-10,98)
  panelItem(el('cv'),x+12,y+3,w-92)
  for(let [name,xx,yy,ww,fs] of [['fromLabel',w-70,4,60,15],['toLabel',w-70,38,60,15],['cvAnswer',14,38,w-90,14],['cvStatus',14,65,w-24,11]])
    emit('text',k,x+xx,y+yy,ww,31,el(name).textContent,'','',fs,'#111111')
  return 107
 }
 if(has('line')&&V.has('resultPage')){
  emit('text',k,x,y,w-100,37,plain(a[0]),'','',13,'')
  for(let j=1;j<a.length;j++){let b=a[j];nodes.set(b.key,b);emit('header',b.key,x+w-92+45*(j-1),y,41,35,j===1?'✎':'▤')}
  return 39
 }
 if(has('historyRow')){
  for(let i=0;i<2;i++){
   let b=a[i];nodes.set(b.key,b)
   emit('button',b.key,x+(i?w-64:0),y,i?64:w-69,52,i?b.textContent:b.children[0]?.textContent||'',i?'':b.querySelector('small')?.textContent||'','',14,b.has('active')?'#ac83ef':'',b.className)
  }
  return 58
 }
 if(has('constRow')){panelItem(a[0],x,y,w-50);panelItem(a[1],x+w-46,y,46);return 50}
 if(id==='live')return box('feed',190)
 if(id==='inkPad')return box('ink',155)
 if(id==='skinSample'){emit('sample',k,75,y+5,250,485,...theme(skin),...(skin===customIndex?design:[]));return 505}
 if(id==='fxResult'){
  let [amount,rate]=text.split('\n')
  emit('fxCard',k,x,y+6,w,101,amount,rate||'')
  return 117
 }
 if(id==='designButtons'){
  emit('sample',k,x,y+9,201,390,...customTheme(draft),...draft)
  a.forEach((b,i)=>{nodes.set(b.key,b);emit('button',b.key,x+211,y+9+i*56,w-211,52,b.textContent,'','',14,draft[i],'swatch')})
  return 410
 }
 if(has('cvKeys')){
  a.forEach((cell,j)=>{
   let [u,v,m,n,img]=art.convert[j];nodes.set(cell.key,cell)
   emit('tile',cell.key,u/2.7,y+(v-881)/2.7,m/2.7,n/2.7,img)
  })
  return 550
 }
 if(has('tabs')){
  let widths=a.map(b=>Math.max(65,b.textContent.length*(id==='skinList'?7.3:8.3)+25)),u=x
  let cur=a.findIndex(b=>b.has('selected'))
  emit('strip',k,x,y,w,43,widths.reduce((j,l)=>j+l,0),cur<0?0:widths.slice(0,cur).reduce((j,l)=>j+l,0)+widths[cur]/2)
  a.forEach((b,j)=>{nodes.set(b.key,b);emit('tab',b.key,u,y,widths[j],40,b.textContent,'','',id==='skinList'?13:15,b.has('selected')?'#ba93ff':'');u+=widths[j]})
  emit('endstrip');return 46
 }

 if(has('periodic')){
  emit('strip',k,x,y,w,480,864,0)
  for(let b of a){let [,u,v,bg]=b.a.style.match(/column:(\d+);grid-row:(\d+);background:(.*)/);nodes.set(b.key,b)
   emit('button',b.key,x+(u-1)*48,y+(v-1)*48,46,46,b.children.at(-1).textContent,b.firstElementChild.textContent,'',15,bg)}
  emit('endstrip');return 487
 }
 let single=['seg','row','tools','skinActions','zoomControls','cvPair','modeRow','gtop','gbottom','grow'].some(has)
 if(single||has('grid')||id==='sizes'||id==='editCells'){
  let n=single?a.length:id==='sizes'?7:id==='editCells'?+q.a.style.match(/repeat\((\d+)/)[1]:2
  let v=y,inc=0,u=x,gap=has('seg')?3:4
  a.forEach((b,i)=>{
   let length=(w-(n-1)*gap)/n
   if(has('modeRow'))length=i?34:w-(n-1)*38
   if(has('skinActions'))length=[42,152,w-248,42][i]
   if(has('gtop'))length=i===1?201:43
   if(has('grow'))length=[28,19,42,204,35,34][i]
   if(has('cvPair'))length=i===1?40:(w-48)/2
   inc=Math.max(inc,panelItem(b,u,has('modeRow')&&i?v+11:v,length));u+=length+gap
   if((i+1)%n===0){v+=inc;inc=0;u=x}
  })
  return v+inc-y+2
 }
 if(!a.length){
  if(!text)return 0
  let fs=tag==='small'?12:tag==='h4'?16:14
  let lines=text.split('\n').reduce((r,t)=>r+Math.max(1,Math.ceil(t.length*fs*.52/w)),0)
  if(q.parent?.has('setting')&&tag==='text'||tag==='h4')cls+=' sectionLabel'
  return box('text',Math.min(12000,lines*fs*1.5+6),text,'','',fs,tag==='small'?'#bfbcc4':tag==='h4'?'#b589ff':'')
 }
 let v=y,group=has('group')||has('setting')||has('out'),start=outbox.length
 if(group)v+=10
 for(let b of a)v+=panelItem(b,x+(group?12:0),v,w-(group?24:0))
 if(group){emit('group',k,x,y,w,v-y+6);outbox.splice(start,0,outbox.pop());v+=16}
 return v-y
}
function graphLayout(){
 let drawing=el('plot').g.cmd
 emit('chart',+(drawing!==lastDrawing),plotControls.tab===1?434:plotControls.tab===2?457:665)
 if(drawing!==lastDrawing){for(let c of drawing)emit(...c);lastDrawing=drawing}
 emit('chartEnd')
 panelItem($('.gtop'),5,6,390)
 emit('plotTabs',plotControls.tab)
 let v=56
 for(let b of $('.gforms').children){if(b.has('grow'))emit('graphrow',b.key,0,v-1,400,46,b.children[1].a.style.slice(11,18));v+=panelItem(b,5,v,b.has('grow')?390:135)}
 let y=v-43
 for(let b of $('.gtools').children)y+=panelItem(b,351,y,42)
 panelItem($('.gbottom'),5,725,390)
 let p=$('.gpanel')
 if(p.children.length){let start=outbox.length,h=panelItem(p,14,0,372);emit('pane',Math.max(62,705-h));outbox.splice(start,0,outbox.pop());emit('endpane')}
 if(plotControls.tab)emit('plotDock',plotControls.tab,...Object.values(plotControls.vars))
 if(el('trace').textContent)emit('text',0,10,plotControls.tab?460:689,380,26,el('trace').textContent,'','',14,'#ffe78a')
}

function syncSettings(batch=''){
 let advanced=cfg.theme||cfg.sound||cfg.literalPct||cfg.leftImplicit||['Fix','Sci'].includes(cfg.format)||userFns.length
 emit('preferences',cfg.angle,cfg.digits,cfg.font||'',cfg.size||1,+(cfg.format==='Fraction'),+!!cfg.hideDec,+!!advanced,Number.isFinite(ans)?ans:'',batch)
}
const saveOriginal=save
save=function(k,v){saveOriginal(k,v);if(['ans','cfg','functions'].includes(k))syncSettings()}
function enterTools(expression,start,end,complete,modifier,flip,historyIndex,batch,recent,answer,first,queue){
 if(!saved['991.cfg']&&first){Object.assign(cfg,first);save('cfg',cfg)}
 if(recent.length&&read('batch','')!==batch){
  historyList=recent.concat(historyList).slice(0,5000)
  save('history',historyList)
  save('batch',batch)
 }
 if(Number.isFinite(answer)){ans=answer;save('ans',ans)}
 recall(expression);E.setSelectionRange(start,end);hIndex=historyIndex
 mode=['','shift','alpha'][modifier];fmtFlip=flip
 if(complete){clearTimeout(previewTimer);done=true;value=ans;output(ans)}
 renderEdit()
 syncSettings(batch)
 for(let action of queue){
   if(action.startsWith('key:'))button(+action.slice(4))
   else if(action.startsWith('nav:'))button(46+Number(action.slice(4)))
   else if(action[0]==='@')command(action.slice(1))
 }
}

function layoutWindow(){
 nodes.clear()
 let f=14.63*(cfg.size||1)
 emit('state',+second,+pocket,mode==='shift'?1:mode==='alpha'?2:0,cfg.angle,cfg.format,cfg.digits,f,cfg.font,...theme(cfg.theme),E.value,done?1:0,...(cfg.theme===customIndex?design:[]))
 if(prettyNode.has('structured')){
  let limit=pocket?305:done?86:111
  let height=mathBox(prettyNode,0,0,f,false)[1]
  mathBox(prettyNode,0,0,Math.max(6,f*Math.min(1,limit/height)),true)
 }
 else emit('raw',E.value,done?-1:E.selectionStart,E.selectionEnd,f)
 let stack=R.querySelector('.stack'),d=R.querySelector('.decimal')
 emit('answer',stack?'':R.textContent,stack?.children[0]?.textContent,stack?.children[1]?.textContent,d?.textContent,f)
 if(done&&E.value)paper(E.value,'formula')
 if(R.textContent&&R.a['aria-label']?.startsWith('['))paper(R.a['aria-label'],'matrixResult')
 if(screen==='Definite integral')paper(expressionSource(),'integralPreview')
 if(screen){
  let draw=V.has('drawer'),full=V.has('full'),ctx=V.has('context'),expression=V.has('expressionMenu')
  let w=expression?232:draw?293:V.has('matrixSize')?296:ctx?323:full?400:380
  let x=expression?400-w-6:draw?0:ctx?400-w:(400-w)/2,gap=expression?5:draw?9:V.has('convert')||V.has('library')?0:11
  let h=draw||ctx||V.has('graph')?0:56
  let title=roots.header.querySelector('span')?.textContent||'';if(V.has('skins'))title='Calculator skin    '+el('skinNum').textContent
  let start=outbox.length
  let v=screen==='Definite integral'?70:6
  if(V.has('graph')){graphLayout();v=776}
  else for(let b of S.children)v+=panelItem(b,gap,v,w-2*gap)
  let height=expression?v+6:draw||full?776:Math.min(V.has('matrixMenu')?440:V.has('constantPanel')?650:ctx?545:710,v+h+10)
  let top=draw||full?0:ctx?V.has('zoom')?226:40:(776-height)/2
  emit('panel',reload,x,top,w,height,h,v+6,V.className)
  outbox.splice(start,0,outbox.pop())
  emit('endpanel')
  if(h){
   let back=!!backTo
   let result=V.has('resultPage'),constants=V.has('constantPanel')
   emit('heading',x,top,w,h,result?'':title.replace(/[♡♥⌕]/g,'').trim(),back||constants?1:0)
   if(result){
     let buttons=roots.header.querySelectorAll('.seg').flatMap(g=>g.children)
     buttons.forEach((b,i)=>{nodes.set(b.key,b);emit('button',b.key,52+i*58,top+11,56,33,b.textContent,'','',11,b.has('primary')?'#b58af8':'','')})
   }
   let head=roots.header
   for(let b of head.querySelectorAll('button')){
    if(b.closest('.seg'))continue
    nodes.set(b.key,b)
    if(constants){let first=b===head.children[0],last=b===head.lastElementChild;emit('button',b.key,x+(first?4:last?w-105:w-151),top+8,last?99:40,39,b.textContent,'','',14,'','');continue}
    let left=b===head.children[0]&&back,close=b===head.lastElementChild
    emit('header',b.key,x+(left?3:close?w-48:w-94),top+4,44,46,left?'‹':close?'×':b.textContent)
   }
  }
 }
 // Retire callback closures from panels and previews replaced during this action.
 if(actions.length>500){
  let callbacks=[]
  for(let b of [...roots.header.querySelectorAll('button'),...S.querySelectorAll('button')]){
   if('a' in b.dataset)b.dataset.a=String(callbacks.push(actions[b.dataset.a])-1)
  }
  actions=callbacks
 }
 if(roots.toast.textContent)emit('toast',roots.toast.textContent)
 focusId=''
}
