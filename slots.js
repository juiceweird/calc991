// Map visual math fields to ranges of the ordinary expression used by the evaluator.
// A hollow square is an unfilled operand. It is never evaluated as a number.
const fields=(()=>{
 const blank='□'
 const enabled=()=>/□|\)÷\(|\^\(|√\(|cbrt\(|logb\(|nthRoot\(/.test(E.value)
 function layout(s){
  const pairs=[],commas=[],stack=[],groups=[],stops=[],slots=[]
  for(let j=0;j<s.length;j++){
   if(s[j]==='(')stack.push(j)
   if(s[j]===','&&stack.length)commas[stack.at(-1)]=j
   if(s[j]===')'&&stack.length){let a=stack.pop();pairs[a]=j;pairs[j]=a}
  }
  const pos=E.selectionStart,end=E.selectionEnd
  function mark(i){
   if(stops.at(-1)!==i)stops.push(i)
   return !done&&i===pos&&pos===end?'<span class="mathCaret"></span>':''
  }
  function span(cls,html){return '<span class="'+cls+'">'+html+'</span>'}
  function row(lo,hi,depth=0){
   if(depth>48)throw Error('Expression too deeply nested')
   let out=''
   for(let i=lo;i<hi;){
    let c=s[i],kind='',to,args
    if(s.startsWith('((',i)&&pairs[i]<hi){
     const sep=pairs[i+1]
     if(sep!==undefined&&s.startsWith(')÷(',sep)&&pairs[sep+2]===pairs[i]-1){
      kind='frac';to=pairs[i]+1;args=[[i+2,sep],[sep+3,to-2]]
     }
    }
    if(!kind){
     let op=['^(','√(','cbrt(','nthRoot(','logb('].find(t=>s.startsWith(t,i))
     if(op){
      let open=i+op.length-1,close=pairs[open],comma=commas[open]
      if(close<hi){
       if(op==='logb('||op==='nthRoot('){
        if(comma){kind=op==='logb('?'log':'nth';args=[[comma+1,close],[open+1,comma]]}
       }else{
        kind=op==='^('?'power':op==='√('?'sqrt':'cube';args=[[open+1,close]]
       }
       to=close+1
      }
     }
    }
    out+=mark(i)
    if(kind){
     let group={kind,start:i,end:to,args}
     groups.push(group)
     let parts=args.map(([a,b])=>span('mathRow',row(a,b,depth+1)))
     if(kind==='frac')out+=span('quotient',parts.join(''))
     else if(kind==='power')out+=span('raised',parts[0])
     else if(kind==='log')out+=span('mathLog','log'+span('lowered',parts[0]))+span('mathParen','('+parts[1]+')')
     else out+=(kind==='nth'?span('rootIndex',parts[0]):kind==='cube'?span('rootIndex','3'):'')+span('radical','<svg viewBox="0 0 20 32" preserveAspectRatio="none" aria-hidden="true"><path d="M0 18 L5 16 L11 30 L19 1 H20" stroke="currentColor" stroke-width="1.9" fill="none"/></svg>'+parts.at(-1))
     i=to;continue
    }
    if(c==='('&&pairs[i]<hi){
     let j=pairs[i],highlight=!done&&(pos===i||pos===j+1||pos===j)
     let br=(k,side)=>'<span data-pos="'+k+'" class="bracket '+side+(highlight?' matched':'')+'"></span>'
     out+=span('mathParen',br(i,'leftBracket')+span('mathRow',row(i+1,j,depth+1))+br(j,'rightBracket'))
     i=j+1;continue
    }
    let selected=!done&&i>=pos&&i<end
    if(c===blank){
     slots.push(i)
     out+='<span data-pos="'+i+'" class="operand'+(selected?' activeOperand':'')+'" aria-label="Empty number"></span>'
    }else{
     let glyph=c==='*'?'×':c==='-'?'−':c
     out+='<span data-pos="'+i+'" class="'+(selected?'selectedMath ':'')+(/[+−×÷=]/.test(glyph)?'mathOp':'')+'">'+esc(glyph)+'</span>'
    }
    i++
   }
   return out+mark(hi)
  }
  let html=span('mathRow',row(0,s.length))
  function inside(i){
   for(let g of groups.slice().reverse()){
    let index=g.args.findIndex(([a,b])=>i>=a&&i<=b)
    if(index>=0)return {g,index,range:g.args[index]}
   }
  }
  return {html,groups,slots,stops,pairs,inside}
 }
 function render(){
  if(!enabled()||alternate||E.value.length>1200){prettyNode.classList.remove('structured');return false}
  let model
  try{model=layout(E.value)}catch{prettyNode.classList.remove('structured');return false}
  E.classList.add('overlay');E.style.display=''
  prettyNode.style.display='block';prettyNode.classList.add('structured')
  prettyNode.innerHTML=model.html
  const target=prettyNode.querySelector('.mathCaret,.activeOperand')
  if(target){
   const a=target.getBoundingClientRect(),p=prettyNode.getBoundingClientRect()
   if(a.right>p.right-3)prettyNode.scrollLeft+=a.right-p.right+5
   if(a.left<p.left)prettyNode.scrollLeft+=a.left-p.left-3
   if(a.bottom>p.bottom)prettyNode.scrollTop+=a.bottom-p.bottom+2
   if(a.top<p.top)prettyNode.scrollTop+=a.top-p.top-2
  }
  return true
 }
 function focus(i,b=i+(E.value[i]===blank?1:0)){
  done=false;alternate=false;E.focus({preventScroll:true});E.setSelectionRange(i,b);renderEdit()
 }
 function replace(a,b,t,offset=t.length){
  E.setRangeText(t,a,b,'end')
  let i=a+offset
  E.focus({preventScroll:true});E.setSelectionRange(i,i+(E.value[i]===blank?1:0));edit()
 }
 function selectRange([a,b],atEnd=true){
  let i=E.value.indexOf(blank,a)
  focus(i>=0&&i<b?i:atEnd?b:a)
 }
 function go(k){
  if(!enabled()||alternate||E.value.length>1200)return false
  let m=layout(E.value),i=E.selectionStart,here=m.inside(i)
  if(k==='tab'||k==='backtab'){
   let prev=k==='backtab',at=m.slots.indexOf(i)
   if(m.slots.length){
    let next=at>=0?m.slots[at+(prev?-1:1)]:(prev?m.slots.slice().reverse().find(j=>j<i):m.slots.find(j=>j>i))
    if(next!==undefined){focus(next);return true}
   }
   if(!here)return false
   let {g,index}=here,next=g.args[index+(prev?-1:1)]
   if(next)selectRange(next);else focus(prev?g.start:g.end)
   return true
  }
  if(k==='up'||k==='down'){
   if(here){
    let {g,index}=here
    if(g.args.length===2)selectRange(g.args[k==='up'?0:1])
    else focus(k==='down'?g.end:g.start)
    return true
   }
   let group=m.groups.find(g=>g.start===i||g.end===i)
   if(group){selectRange(k==='up'?group.args[0]:group.args.at(-1));return true}
   if(!m.slots.length)return false
   focus(k==='up'?m.slots[0]:m.slots.at(-1));return true
  }
  let d=k==='left'?-1:1,j=m.stops.indexOf(i)+d
  if(d===1&&E.value[i]===blank)j++
  if(d===-1&&E.value[m.stops[j]-1]===blank&&m.stops[j-1]===m.stops[j]-1)j--
  focus(m.stops[j]??(d===1?E.value.length:0));return true
 }
 function fraction(){
  if(done){tape();recall('Ans')}
  let s=E.value,a=E.selectionStart,b=E.selectionEnd
  if(a===b){
   let p=s.slice(0,a),atom=p.match(/(?:\d+(?:\.\d*)?|\.\d+|[a-zA-Z]+|π)[²³!%]*$/)
   if(atom)a-=atom[0].length
   else if(p.endsWith(')')){
    const m=layout(s),g=m.groups.find(x=>x.end===a)
    a=g?.start??m.pairs[a-1]??a
    if(g?.kind==='power')a-=s.slice(0,a).match(/[\d.πa-zA-Z]+$/)?.[0].length||0
    else if(!g)a-=s.slice(0,a).match(/[a-zA-Z]+$/)?.[0].length||0
   }
  }
  let top=s.slice(a,b)||blank,t='(('+top+')÷(□))'
  replace(a,b,t,t.indexOf(blank))
 }
 function insertField(t){
  const forms={'^':'^(□)','10^(':'10^(□)','e^(':'e^(□)','×10^':'×10^(□)','√(':'√(□)','cbrt(':'cbrt(□)','logb(':'logb(□,□)','nthRoot(':'nthRoot(□,□)'}
  let form=Object.hasOwn(forms,t)?forms[t]:null
  if(['²','³','^(-1)'].includes(t)&&!done&&!/[\d²³)πa-zA-Z]$/.test(E.value.slice(0,E.selectionStart)))form='□'+t
  if(!form&&(done||!enabled()||alternate))return false
  if(done){tape();recall(['^','×10^'].includes(t)?'Ans':'')}
  let s=E.value,a=E.selectionStart,b=E.selectionEnd
  const m=layout(s)
  if(t===')'&&a===b&&s[a]===')'){
   let h=m.inside(a)
   focus(h&&h.range[1]===a?h.g.end:a+1);return true
  }
  // A binary operator after an exponent or denominator continues on the main line.
  if(a===b&&/^(?:[+−×÷*/=-]|×10\^)$/.test(t)){
   let h=m.inside(a)
   while(h&&a===h.range[1]&&(h.g.kind==='power'||h.g.kind==='frac'&&h.index===1)){
    a=b=h.g.end;h=m.inside(a)
   }
  }
  let prior=/[\d²³)πa-zA-Z]$/.test(s.slice(0,a))
  if(form){
   if(t==='^'&&!prior)form='□'+form
   if(t==='×10^'&&!prior)form='10^(□)'
   if(prior&&!['^','×10^'].includes(t))form='×'+form
   let cursor=['logb(','nthRoot('].includes(t)?form.lastIndexOf(blank):form.indexOf(blank)
   replace(a,b,form,cursor);return true
  }
  if(prior&&/^(?:√|π|sin\(|cos\(|tan\(|log\(|ln\(|asin\(|acos\(|atan\(|Ans|\()/.test(t))t='×'+t
  if(t.endsWith('(')&&m.inside(a)){
   replace(a,b,t+'□)',t.length);return true
  }
  replace(a,b,t);return true
 }
 function remove(forward=false){
  if(!enabled()||alternate)return false
  let s=E.value,m=layout(s),a=done?s.length:E.selectionStart,b=done?a:E.selectionEnd
  if(a===0&&b===s.length){recall('');return true}
  let h=m.inside(a),target=m.groups.find(g=>forward?g.start===a:g.end===a)
  if(a===b&&target){selectRange(forward?target.args[0]:target.args.at(-1),!forward);return true}
  if(h&&s.slice(...h.range)===blank){
   let g=h.g,remain=g.args.map(r=>s.slice(...r)).find(x=>x!==blank)||''
   let parent=m.inside(g.start)
   if(!remain&&parent&&parent.range[0]===g.start&&parent.range[1]===g.end)remain=blank
   replace(g.start,g.end,remain,remain===blank?0:remain.length);return true
  }
  if(a===b){
   if(forward)b++;else a--
   if(a<0||b>s.length)return true
   if(h&&(a<h.range[0]||b>h.range[1]))return go(forward?'right':'left')
  }
  if(!h&&s[a]===blank&&s.startsWith('^(',b)&&m.pairs[b+1]!==undefined)replace(a,m.pairs[b+1]+1,'')
  else if(!h&&s[a]===blank&&/[²³]/.test(s[b]))replace(a,b+1,'')
  else if(h&&a===h.range[0]&&b===h.range[1])replace(a,b,blank,0)
  else replace(a,b,'')
  return true
 }
 prettyNode.onclick=e=>{
  if(!prettyNode.classList.contains('structured')){focusEnd();edit();return}
  let el=e.target.closest('[data-pos]')
  if(!el){focus(E.value.length);return}
  let i=+el.dataset.pos,rect=el.getBoundingClientRect()
  if(E.value[i]!==blank&&e.clientX>rect.left+rect.width/2)i++
  focus(i)
 }
 document.addEventListener('keydown',e=>{
  if(screen||e.ctrlKey||e.metaKey||e.altKey||e.isComposing||!enabled()||alternate||E.value.length>1200)return
  let used=false,k=e.key
  if(k==='Tab')used=go(e.shiftKey?'backtab':'tab')
  else if(k.startsWith('Arrow')&&!e.shiftKey)used=go(k.slice(5).toLowerCase())
  else if(k==='Home'||k==='End'){focus(k==='Home'?0:E.value.length);used=true}
  else if(k==='Backspace'||k==='Delete')used=remove(k==='Delete')
  else if(k.length===1&&k!=='='&&!done){insert(k);used=true}
  if(used){e.preventDefault();e.stopImmediatePropagation()}
 },true)
 function check(){
  if(!E.value.includes(blank))return true
  focus(E.value.indexOf(blank));toast('Fill the empty number boxes first');return false
 }
 return {render,go,remove,insert:insertField,fraction,check}
})()
extras.fracKey=fields.fraction
extras.root=()=>insert('nthRoot(')
extras.log=()=>insert('logb(')
const completeExpression=commit
commit=function(){if(fields.check())completeExpression()}
