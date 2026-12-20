// Small in-memory model for the shared calculator's panel descriptions.
// There is no browser, navigation, networking, or file access in the JS context.
const self=globalThis,window=self,devicePixelRatio=1,events={},outbox=[]
const localStorage={
 getItem:k=>saved[k]??null,
 setItem(k,v){saved[k]=String(v);emit('save',k,v)},
 removeItem(k){this.setItem(k,'null')}
}
function emit(...fields){outbox.push(fields.map(x=>String(x??'').replace(/%/g,'%25').replace(/\r/g,'%0D').replace(/\n/g,'%0A').replace(/\t/g,'%09').replace(/\0/g,'')).join('\t'))}
const navigator={clipboard:{writeText(t){emit('copy',t);return {then(f){f();return {catch(){}}}}},readText(){emit('paste');return {then(){return {catch(){}}}}}}}
const addEventListener=(k,fn)=>(events[k]??=[]).push(fn)
const removeEventListener=(k,fn)=>events[k]=events[k]?.filter(f=>f!==fn)
Object.assign(window,{addEventListener,removeEventListener})
let timers=new Map(),serial=0,focusId='',nodes=new Map(),reload=0
function setTimeout(f,t){let k=++serial;timers.set(k,f);emit('timer',k,t);return k}
function clearTimeout(k){if(timers.delete(k))emit('cancel',k)}
function requestAnimationFrame(f){return setTimeout(f,16)}
function getSelection(){return ''}
const entity=t=>t.replace(/&(?:amp|lt|gt|quot|apos|nbsp|#\d+|#x[0-9a-f]+);/gi,x=>({'&amp;':'&','&lt;':'<','&gt;':'>','&quot;':'"','&apos;':"'",'&nbsp;':' '})[x]??String.fromCodePoint(+(x.slice(2,-1).replace(/^x/,'0x'))))
const plain=x=>String(x?.textContent??'')
class Item {
 constructor(tag,attrs={},parent=null){
  this.tag=tag;this.tagName=tag.toUpperCase();this.a=attrs;this.parent=parent;this.children=[];this.dataset={}
  this.id=attrs.id||'';this.className=attrs.class||'';this.key=++serial
  for(let k in attrs)if(k.startsWith('data-'))this.dataset[k.slice(5)]=attrs[k]
  this.style={setProperty(){},removeProperty(){}}
  this.classList={contains:c=>this.has(c),add:c=>{if(!this.has(c))this.className+=' '+c},remove:c=>this.className=this.className.split(' ').filter(x=>x!==c).join(' '),toggle:(c,v=!this.has(c))=>v?this.classList.add(c):this.classList.remove(c)}
  this.value=attrs.value??'';this.selectionStart=this.selectionEnd=this.value.length;this.hidden='hidden' in attrs
  this.clientWidth=400;this.clientHeight=665;this.scrollLeft=this.scrollTop=0
 }
 has(c){return this.className.split(' ').includes(c)}
 get textContent(){return this.literal??this.children.map(plain).join('')}
 set textContent(v){this.literal=String(v??'');this.children=[]}
 get innerText(){return this.textContent}
 get innerHTML(){return this.raw??''}
 set innerHTML(s){this.literal=null;this.children=[];this.raw=String(s);this.parse(this.raw)}
 insertAdjacentHTML(p,s){this.parse(s)}
 parse(s){
  if(this.literal){let t=new Item('text',{},this);t.literal=this.literal;this.children.push(t);this.literal=null}
  let cur=this
  for(let m of String(s).matchAll(/<\/?[\w-]+(?:[^>"']|"[^"]*"|'[^']*')*>|[^<]+|</g)){
   let t=m[0]
   if(t.startsWith('</')){
    if(cur===this)continue
    if(cur.tag==='textarea')cur.value=cur.textContent
    if(cur.tag==='select'){let i=cur.children.findIndex(q=>'selected' in q.a);cur.selectedIndex=Math.max(0,i)}
    cur=cur.parent;continue
   }
   if(t[0]!='<'||t.length===1){if(!t.trim()&&!['span','button','option'].includes(cur.tag))continue
    let q=new Item('text',{},cur);q.literal=entity(t);cur.children.push(q);continue}
   let a={},tag=t.match(/^<([\w-]+)/)[1]
   for(let p of t.slice(tag.length+1,-1).matchAll(/([\w:-]+)(?:=(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g))a[p[1]]=entity(p[2]??p[3]??p[4]??'')
   let q=new Item(tag,a,cur);cur.children.push(q)
   if(!['img','input','br','hr','path','circle','rect'].includes(tag)&&!t.endsWith('/>'))cur=q
   else if(['path','circle','rect'].includes(tag)&&!t.endsWith('/>'))cur=q
  }
 }
 get selectedIndex(){return this.children.findIndex(q=>(q.a.value??q.textContent)===String(this.value))}
 set selectedIndex(i){let q=this.children[i];if(q)this.value=q.a.value??q.textContent}
 get options(){return this.children}
 get firstElementChild(){return this.children[0]}
 get lastElementChild(){return this.children.at(-1)}
 match(sel){return sel.split(',').some(s=>{s=s.trim();if(s.includes(' '))s=s.split(' ').at(-1)
  let [tag,c]=s.split('.');return tag[0]==='#'?this.id===tag.slice(1):(!tag||tag===this.tag)&&(!c||this.has(c))})}
 closest(s){return this.match(s)?this:this.parent?.closest(s)}
 querySelectorAll(s){let a=[];function walk(q){for(let x of q.children){if(x.match(s))a.push(x);walk(x)}}walk(this);return a}
 querySelector(s){return this.querySelectorAll(s)[0]||null}
 getBoundingClientRect(){return {left:0,top:0,right:400,bottom:665,width:400,height:665}}
 setAttribute(k,v){this.a[k]=v}
 removeAttribute(k){delete this.a[k]}
 addEventListener(k,fn){this['on'+k]=fn}
 removeEventListener(k){delete this['on'+k]}
 setPointerCapture(){}
 scrollIntoView(){this.reveal=true}
 remove(){if(this.parent)this.parent.children=this.parent.children.filter(x=>x!==this)}
 setSelectionRange(a,b){this.selectionStart=Math.min(this.value.length,Math.max(0,a));this.selectionEnd=Math.min(this.value.length,Math.max(0,b))}
 setRangeText(t,a=this.selectionStart,b=this.selectionEnd){this.value=this.value.slice(0,a)+t+this.value.slice(b);this.setSelectionRange(a+t.length,a+t.length)}
 select(){this.setSelectionRange(0,this.value.length)}
 focus(){document.activeElement=this;focusId=this.key;this.onfocus?.()}
 blur(){if(document.activeElement===this)document.activeElement=null}
 click(){if(this.download)return emit('png');if(this.onclick)this.onclick({target:this});else if('a' in this.dataset)actions[+this.dataset.a]?.()}
 getContext(){return this.g??=new Plot()}
 toDataURL(){return ''}
}
const roots={}
for(let id of 'expr result section main header display details answer pretty toast mod signals resultDots tape veil pad nav deck'.split(' '))roots[id]=new Item(id,{id})
const document={getElementById:id=>roots[id]||roots.section.querySelector('#'+id)||roots.header.querySelector('#'+id),
 querySelector(s){if(s.includes('header button'))return s.includes('last')?roots.header.lastElementChild:roots.header.firstElementChild
 if(s.startsWith('header '))return roots.header.querySelector(s.slice(7));if(s.includes('nth-of-type'))return roots.section.querySelector('.gtop')?.querySelectorAll('button')[1]
 return roots[s]||roots.section.querySelector(s)},querySelectorAll:s=>roots.section.querySelectorAll(s),
 createElement:s=>new Item(s),addEventListener,removeEventListener}
const art={drawer:Array.from({length:14},(_,i)=>'drawer'+i),modeIcons:Array.from({length:12},(_,i)=>'mode'+i)}
class ResizeObserver{observe(){}disconnect(){}}
class Plot{
 constructor(){this.cmd=[]}
 scale(){this.cmd=[]}
 beginPath(){this.path=[];this.dot=null}
 moveTo(x,y){this.path.push('M',Math.round(x*10),Math.round(y*10))}
 lineTo(x,y){this.path.push('L',Math.round(x*10),Math.round(y*10))}
 stroke(){this.cmd.push(['path',this.strokeStyle,this.lineWidth,this.path.join(' ')])}
 fillText(t,x,y){this.cmd.push(['label',t,x,y])}
 arc(x,y,r){this.dot=[x,y,r]}
 fill(){if(this.dot)this.cmd.push(['dot',this.fillStyle,...this.dot]);else this.cmd.push(['poly',this.fillStyle,1,this.path.join(' ')])}
 fillRect(x,y,w,h){this.cmd.push(['pixel',this.fillStyle,x,y,w,h])}
 drawImage(){}
}
