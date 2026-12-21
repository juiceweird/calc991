// Compile ordinary real curves once. Complex or unsupported operations use
// the calculator evaluator, preserving functions, memory and angle settings.
function plotFunction(source,params){
 const tree=parse(norm(source)),radians=angle()
 function scalar(n){
  if(n.isParenthesisNode)return scalar(n.content)
  if(n.isConstantNode&&Number.isFinite(n.value))return ()=>n.value
  if(n.isSymbolNode){
   if(n.name==='x'||n.name==='t')return x=>x
   if(Object.hasOwn(params,n.name))return ()=>params[n.name]
   if(n.name==='pi')return ()=>Math.PI
   if(n.name==='e')return ()=>Math.E
  }
  if(n.isOperatorNode){
   let a=scalar(n.args[0]),b=n.args[1]&&scalar(n.args[1])
   switch(n.op){
    case '+':return b?x=>a(x)+b(x):a
    case '-':return b?x=>a(x)-b(x):x=>-a(x)
    case '*':return x=>a(x)*b(x)
    case '/':return x=>a(x)/b(x)
    case '^':return x=>a(x)**b(x)
   }
  }
  if(n.isFunctionNode&&n.args.length===1&&!userFns.some(f=>f.name===n.name)){
   let a=scalar(n.args[0])
   switch(n.name){
    case 'sin':return x=>Math.sin(a(x)*radians)
    case 'cos':return x=>Math.cos(a(x)*radians)
    case 'tan':return x=>{let t=a(x)*radians;return Math.abs(Math.cos(t))<1e-14?NaN:Math.tan(t)}
    case 'sqrt':case 'abs':case 'exp':return x=>Math[n.name](a(x))
   }
  }
  throw Error('Use full evaluator')
 }
 try{return scalar(tree)}catch{
  const fn=tree.compile(),o=scope(params)
  return x=>{o.x=x;o.t=x;let n=fn.evaluate(o);return Number.isFinite(n)?n:NaN}
 }
}

function buildPlotControls(stored,changed,edit,draw){
 let vars={}
 for(let id of ['a','b','c']){
  let v=stored?.[id]??mem[id]??(id==='a'?1:0)
  vars[id]=Number.isFinite(v)?v:0
 }
 return {vars,tab:0,
  action(key,arg,start,end){
   if(key==='tab'){
    this.tab=this.tab===arg?0:arg
    $('.gpanel').innerHTML='';draw()
   }else if(key==='edit')edit(arg,start,end)
   else if(key==='slide'){
    let id='abc'[arg]
    if(!id)return
    vars[id]=Math.max(-10,Math.min(10,Math.round(start*10)/10))
    changed(end)
   }else if(key==='reset'){
    Object.assign(vars,{a:1,b:0,c:0});changed(true)
   }
  }
 }
}
let plotControls=null,lastDrawing

// Store the feed and its retrieval time. Amounts and selected currencies
// stay local. Manual conversion is always available.
const offlineCurrency=currency
let ratesPage=null
function acceptRates(json,when){
 let feed=null
 try{
  let data=JSON.parse(json).data
  if(data.currency!=='USD')throw Error()
  let rates={USD:1}
  for(let [code,value] of Object.entries(data.rates)){
   if(/^[A-Z]{3}$/.test(code)&&Number.isFinite(+value)&&+value>0)rates[code]=+value
  }
  if(!rates.EUR||!rates.JPY)throw Error()
  feed={rates,when};save('exchange',feed)
 }catch{}
 if(screen==='Currency converter'&&el('fxStatus'))ratesPage?.(feed)
}
currency=function(){
 let cache=read('exchange',null)
 const codes='USD EUR GBP TRY JPY CAD AUD CHF CNY INR AED ARS BGN BHD BRL CLP COP CZK DKK EGP HKD HUF IDR ILS ISK JOD KRW KWD MAD MXN MYR NGN NOK NZD OMR PEN PHP PKR PLN QAR RON SAR SEK SGD THB TWD UAH VND ZAR'.split(' ')
 let pair=read('currencyPair',['USD','EUR'])
 openPanel('full fx','Currency converter',field('amount','Amount','1')+
  row(sel('fxFrom','From',codes,pair[0]),sel('fxTo','To',codes,pair[1]))+
  row(btn('Swap',()=>{let a=v('fxFrom');el('fxFrom').value=v('fxTo');el('fxTo').value=a;choose()}),
      btn('Refresh rates',refresh,'primary'))+
  '<div class="out" id="fxResult"></div><div id="fxStatus"></div>'+
  btn('Enter a rate manually',offlineCurrency)+
  '<small>Indicative exchange rates from Coinbase. Your amount stays on this device.</small>',menu)
 function result(){
  let from=v('fxFrom'),to=v('fxTo'),amt=Number(v('amount').trim().replace(',','.'))
  let k=cache?.rates[to]/cache?.rates[from]
  let fmtRate=n=>Number(n.toPrecision(8)).toString()
  el('fxResult').textContent=!cache?'Waiting for rates…':!Number.isFinite(k)?'Rate unavailable. Enter a manual rate instead.':
   !v('amount').trim()||!Number.isFinite(amt*k)?'Enter a valid amount':fmtRate(amt*k)+' '+to+'\n1 '+from+' = '+fmtRate(k)+' '+to
 }
 function choose(){save('currencyPair',[v('fxFrom'),v('fxTo')]);result()}
 function status(msg){el('fxStatus').textContent=msg+(cache?' · Retrieved '+cache.when:'')}
 function refresh(){status(cache?'Refreshing cached rates…':'Fetching rates…');emit('ratesRequest')}
 ratesPage=data=>{
  if(data)cache=data
  result();status(data?'Latest available rates':cache?'Offline · cached rates':'Rates unavailable. Try again or use a manual rate.')
  if(!cache)el('fxResult').textContent='No saved rates'
 }
 el('amount').oninput=result
 el('fxFrom').onchange=el('fxTo').onchange=choose
 result();refresh()
}

const customIndex=themes.length
const factorySkin=['#252930','#504d59','#2a2e36','#ffc332','#7868b3','#f49451','#d9e8e5',0]
const surfaces=['Carbon','Brushed','Satin','Gloss']
let design=read('customSkin',null),draft=null
function readable(hex){
 let [r,g,b]=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
 return r*.2126+g*.7152+b*.0722>.18?'#181923':'#f8f8ff'
}
function customTheme(p){
 return [customIndex,p[6],readable(p[6]),0,+(readable(p[0])==='#181923'),0,18]
}
function registerDesign(){
 if(design)themes[customIndex]=['Custom',design[0],design[1],design[2],design[1],readable(design[1]),design[6],readable(design[6]),'#ffd258','#bf9aff','#252529','1.2cqw',design[5]]
}
if(!Array.isArray(design)||design.length!==8||design.slice(0,7).some(s=>!/^#[0-9a-f]{6}$/i.test(s))||!surfaces[design[7]])design=null
if(!design&&cfg.theme===customIndex)cfg.theme=0
registerDesign()
function customEditor(){
 draft=(design||factorySkin).slice()
 const labels=['Case','Functions','Numbers','Shift','Alpha','Clear','Display']
 function render(){
  el('designButtons').innerHTML=labels.map((name,i)=>btn(name,()=>emit('skinColor',i,draft[i]),'swatch')).join('')
  el('surfacePicker').innerHTML=seg(surfaces,draft[7],i=>{draft[7]=i;render()})
 }
 function apply(){design=draft.slice();save('customSkin',design);registerDesign();cfg.theme=customIndex;build();closePage()}
 openPanel('full designer','Custom skin','<div id="designButtons"></div><h4>Surface finish</h4><div id="surfacePicker"></div>'+
  '<small>Pick a color to preview it. Label colors adjust for contrast.</small>'+
  row(btn('Reset',()=>{draft=factorySkin.slice();render()}),btn('Save and use',apply,'primary')),palette)
 render()
}
