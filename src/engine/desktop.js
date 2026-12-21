// Desktop history keeps pins independently of the rolling history limit.
function desktopHistory(){
 let pins=read('pins',[]),only=false,limit=50
 const key=r=>JSON.stringify(r)
 function draw(reset=true){
  if(reset)limit=50
  let q=v('search').trim().toLowerCase(),book=new Set(pins.map(key))
  let rows=(only?pins:pins.concat(historyList.filter(r=>!book.has(key(r))))).filter(r=>r.join(' ').toLowerCase().includes(q))
  el('shelf').innerHTML=seg(['All','Pinned  '+pins.length],only?1:0,i=>{only=!!i;draw()})
  el('hist').innerHTML=rows.slice(0,limit).map(r=>{
    let on=book.has(key(r))
    return '<div class="historyRow">'+btn(esc(r[0])+'<small>'+esc(r[1])+'</small>',()=>{closePage();recall(r[0])},'historyEntry')+
     btn(on?'Unpin':'Pin',()=>{pins=on?pins.filter(a=>key(a)!==key(r)):[r,...pins];save('pins',pins);draw(false)},on?'pin active':'pin')+'</div>'
  }).join('')+(rows.length>limit?btn('Load more',()=>{limit+=50;draw(false)}):rows.length?'':'<p>No matching calculations</p>')
 }
 openPanel('full historyPage','Calculation history',field('search','Search expressions and results')+'<div id="shelf"></div>'+
 row(btn('Export CSV',()=>download('history.csv',historyList.map(a=>a.map(x=>'"'+(/^[=+@-]/.test(x)?"'":'')+String(x).replaceAll('"','""')+'"').join(',')).join('\r\n'))),
 btn('Clear history',()=>confirmClear('history')))+'<div id="hist"></div>',menu)
 draw();el('search').oninput=()=>draw()
}
hist=desktopHistory

function desktopAction(id){
 if(id===2)hist()
 if(id===6)graph()
 if(id===7)settings()
 if(id===8)palette()
}
function expressionSource(){
 if(screen==='Definite integral'&&el('fx'))return 'integral('+v('fx')+',x,'+v('lo')+','+v('hi')+')'
 return E.value
}
function expressionTree(source){
 let s=norm(source)
 if(!s||s.length>1200||source.includes('□'))throw Error('Complete the expression first.')
 return math.parse(s)
}
function sides(source){
 let parts=source.split('=')
 if(parts.length>2||source.length>1200)throw Error('Select one equation.')
 return parts.map(expressionTree)
}
function equationTex(){
 return sides(expressionSource()).map(equationPart).join(' = ')
}
function equationPart(t){
 return t.toTex({parenthesis:'auto',handler:function(n,opts){
  if(n.isFunctionNode&&n.name==='integral'&&n.args.length===4){
   let [f,x,a,b]=n.args.map(v=>v.toTex(opts))
   return '\\int_{'+a+'}^{'+b+'} '+f+'\\,\\mathrm{d}'+x
  }
 }})
}

// Typeset in em units. Every child has a width, an ascent and a descent
// measured from the math axis. Both the LCD and image export use these boxes.
function notation(source){
 let count=0
 function label(t,s=1){
  let w=Array.from(t).reduce((n,c)=>n+(/[.,il!]/.test(c)?.32:/[()[\]]/.test(c)?.42:/[mwMW]/.test(c)?.91:.6),0)*s
  return {w,a:s*.62,d:s*.62,ops:[['word',0,0,w,s,t]]}
 }
 const line=(x,y,r,b)=>['rule',x,y,r,b]
 function at(b,x,y){return b.ops.map(([op,a,c,d,e,t])=>[op,a+x,c+y,op==='rule'?d+x:d,op==='rule'?e+y:e,t])}
 function row(parts,gap=.09){
  let x=0,ops=[]
  for(let b of parts){ops.push(...at(b,x,0));x+=b.w+gap}
  return {w:x-gap,a:Math.max(...parts.map(p=>p.a)),d:Math.max(...parts.map(p=>p.d)),ops}
 }
 function fence(b,s){
  let a=b.a+.065*s,d=b.d+.065*s,w=Math.min(.76*s,.34*s+.078*(a+d))
  return {w:b.w+2*w,a,d,ops:[['bracket',0,-a,w,a+d,'('],...at(b,w,0),['bracket',b.w+w,-a,w,a+d,')']]}
 }
 function unwrap(n){
  while(n&&n.isParenthesisNode)n=n.content
  return n
 }
 function compose(n,s=1,depth=0){
  if(++count>220||depth>24)throw Error('Expression too large')
  let child=(x,k=1)=>compose(x,Math.max(.48,s*k),depth+1)
  if(n.isConstantNode)return label(String(n.value),s)
  if(n.isSymbolNode)return label(n.name==='pi'?'π':n.name,s)
  if(n.isParenthesisNode){
   if(n.content.op==='/'&&n.content.args.every(a=>a.isParenthesisNode))return child(n.content)
   return fence(child(n.content),s)
  }
  if(n.isArrayNode){
   let rows=n.items.every(k=>k.isArrayNode)?n.items.map(k=>k.items):[n.items]
   if(!rows.length||!rows[0].length||rows.some(r=>r.length!==rows[0].length))throw Error('Incomplete matrix')
   let cells=rows.map(r=>r.map(k=>child(k,.9)))
   let widths=cells[0].map((_,i)=>Math.max(...cells.map(r=>r[i].w)))
   let w=widths.reduce((a,b)=>a+b+.66,0)+.34,y=0,ops=[]
   for(let r of cells){
    y+=Math.max(...r.map(c=>c.a));let x=.5
    r.forEach((b,i)=>{ops.push(...at(b,x+(widths[i]-b.w)/2,y));x+=widths[i]+.66})
    y+=Math.max(...r.map(c=>c.d))+.16
   }
   for(let x of [.07,w-.07]){let end=x<w/2?.31:w-.31;ops.push(line(x,0,x,y),line(x,0,end,0),line(x,y,end,y))}
   return {w,a:y/2,d:y/2,ops:at({ops},0,-y/2)}
  }
  if(n.isOperatorNode){
   let t=n.op==='*'?'×':n.op==='-'?'−':n.op
   if(n.args.length===1)return row(n.op==='!'?[child(n.args[0]),label(t,s)]:[label(t,s),child(n.args[0])],.03)
   let l=child(t==='/'?unwrap(n.args[0]):n.args[0],t==='/'?.94:1)
   let r=child(t==='/'||t==='^'?unwrap(n.args[1]):n.args[1],t==='^'?.72:t==='/'?.94:1)
   if(t==='/'){
    let w=Math.max(l.w,r.w)+.36
    return {w,a:l.a+l.d+.12,d:r.a+r.d+.12,ops:[...at(l,(w-l.w)/2,-l.d-.12),line(0,0,w,0),...at(r,(w-r.w)/2,r.a+.12)]}
   }
   if(t==='^'){
    let shift=l.a*.77+Math.max(0,r.d-.4)
    return {w:l.w+r.w+.05,a:shift+r.a,d:l.d,ops:[...l.ops,...at(r,l.w+.05,-shift)]}
   }
   return row([l,label(t,s),r],.13)
  }
  if(n.isFunctionNode){
   if(n.name==='sqrt'||n.name==='nthRoot'){
    let body=child(n.args[0]),idx=n.args[1]?child(n.args[1],.6):null
    let x=idx?idx.w:.04,a=body.a+.13,w=x+.82+body.w
    return {w,a:idx?Math.max(a,idx.a+idx.d+.13):a,d:body.d,ops:[
      ...(idx?at(idx,0,-idx.d-.13):[]),line(x,0,x+.18,-.08),line(x+.18,-.08,x+.36,body.d-.06),
      line(x+.36,body.d-.06,x+.6,-a),line(x+.6,-a,w,-a),...at(body,x+.76,0)]}
   }
   if(n.name==='integral'&&n.args.length===4){
    let lo=child(n.args[2],.63),hi=child(n.args[3],.63),b=label('∫',1.85)
    let sign={w:b.w+Math.max(lo.w,hi.w),a:1.1+hi.a,d:1.1+lo.d,ops:[...b.ops,...at(lo,b.w*.65,1.1),...at(hi,b.w, -1.1)]}
    return row([sign,child(n.args[0]),label('d',s),child(n.args[1])])
   }
   let name=label(n.name==='log10'?'log':n.name==='log'?(n.args.length===1?'ln':'log'):n.name,s),p=[]
   n.args.forEach((x,i)=>{if(i)p.push(label(',',s));p.push(child(x))})
   return row([name,fence(p.length?row(p,.04):label(' ',s),s)],.04)
  }
  throw Error('Unsupported expression')
 }
 let parts=sides(source).map(t=>compose(t.isParenthesisNode&&t.content.op==='/'&&t.content.args.every(a=>a.isParenthesisNode)?t.content:t))
 return parts.length===1?parts[0]:row([parts[0],label('='),parts[1]],.2)
}
let paperCache
function paper(source,kind){
 try{
  if(paperCache?.source!==source)paperCache={source,box:notation(source)}
  let b=paperCache.box
  emit(kind,b.w,b.a,b.d)
  for(let op of b.ops)emit(...op)
  emit('endpaper')
 }catch{}
}
function exportPaper(){
 let start=outbox.length
 paper(expressionSource(),'formula')
 return outbox.splice(start).join('\n')
}
