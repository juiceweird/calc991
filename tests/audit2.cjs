require('node:fs').mkdirSync('checks',{recursive:true})
const pw=require('playwright'),path=require('path'),url=require('url'),fs=require('fs')
;(async()=>{
const b=await pw.chromium.launch({executablePath:process.env.CALC991_BROWSER || undefined,headless:true,args:['--disable-background-networking','--disable-extensions','--no-first-run']})
let bad=0
try{
const p=await b.newPage({viewport:{width:432,height:838}});p.setDefaultTimeout(4000)
p.on('pageerror',e=>{console.log('ERROR',e.message,e.stack?.slice(0,200));bad++})
p.on('console',m=>{if(m.type()==='error'){bad++;console.log(m.text().slice(0,150))}})
await p.goto(url.pathToFileURL(path.resolve('Calc991/Calculator.html')).href)
const shot=async n=>p.screenshot({path:'checks/'+n+'.png',animations:'disabled'}),key=async t=>p.locator('#pad [data-t="'+t+'"]').first().click(),cmd=async k=>p.locator('[data-command="'+k+'"]').first().click(),op=async k=>p.evaluate(k=>{closePage();recall('');command(k)},k)
const waitOut=async()=>{await p.waitForFunction(()=>el('out')?.textContent&&!el('out').textContent.includes('Calculating'));return await p.locator('#out').textContent()}
function assert(ok,msg){if(!ok){bad++;console.log('FAIL',msg)}}
console.log('--- all command handlers ---')
console.log(await p.evaluate(()=>{
 let warnings=[],total=0
 for(let k of new Set([...primary,...secondary].flatMap(a=>a.slice(1)).filter(s=>s?.startsWith('@')).map(s=>s.slice(1)).concat(navs.filter(Boolean).map(a=>a[1])))){
 if(['copy','paste','camera'].includes(k))continue
 closePage();recall('12');el('toast').textContent=''
 let old=E.value;try{command(k);if(el('toast').textContent)warnings.push([k,el('toast').textContent]);else if(!screen&&old===E.value&&!done)warnings.push([k,'no page or entry change'])}catch(e){warnings.push([k,e.message])}
 total++
 }
 closePage();second=false;build();recall('')
 return {warnings,total}
}))
console.log('--- direct button tests ---')
for(let [expr,keys,expected] of [
 ['1/3',['1','@fracKey','3'],1/3],['trig',['sin(','3','0',')'],.5],['asin',['@shift','sin(','1',')'],90],['arithmetic',['2','+','3','×','4'],14],['sqrt',['√(','9',')'],3],['pow',['3','²'],9],['factorial',['5','@shift','^(-1)'],120],['pi',['@shift','×10^'],Math.PI],['log',['log(','1','0','0',')'],2],['exp',['3','×10^','2'],300],['cube',['2','@shift','²'],8],['percent',['1','0','0','+','2','0','@shift','('],120],['ln',['ln(','@alpha','×10^',')'],1],['negative',['−','4','×','2'],-8],['inverse',['4','^(-1)'],.25],
]){await key('@ac');for(let k of keys)await key(k);await key('@equal');let r=await p.evaluate(()=>[E.value,done,value]);console.log(expr,r);assert(r[1]&&Math.abs(r[2]-expected)<1e-9,expr)}
await key('@ac');await p.keyboard.type('0.2/2.8*10.7*10^9');await p.waitForTimeout(220);await shot('example')
console.log('exact',await p.evaluate(()=>[E.value,R.innerText,rational(E.value,calc(E.value))]))
await p.keyboard.press('Enter');await key('@ac');await p.keyboard.type('sin(30)+sqrt(9)');await p.keyboard.press('Enter')
await p.keyboard.type('*2');await p.keyboard.press('Enter')
console.log('ans',await p.evaluate(()=>[E.value,value]));assert(await p.evaluate(()=>value===7),'ans')
await key('@ac');await p.keyboard.type('123');await p.keyboard.press('ArrowLeft');await p.keyboard.type('4');await p.keyboard.press('Enter');assert(await p.evaluate(()=>value===1243),'cursor')
await key('@ac');await cmd('angle');await p.locator('.angle .item').first().click();await p.locator('.textbtn').click()
assert(await p.evaluate(()=>cfg.angle==='RAD'),'RAD');await p.keyboard.type('sin(pi/2)');await p.keyboard.press('Enter');assert(await p.evaluate(()=>value===1),'radians')
await p.evaluate(()=>{cfg.angle='DEG';applyCfg()})
for(let [k,match] of [['solve','1/2'],['cas','3*x^2'],['matrix','[2, 1]'],['vector','32'],['stats','Mean = 3'],['integral','3333333'],['diff','4'],['complex','21 + i'],['base','FF'],['dist','0.24'],['ncr','28'],['notebook','area = 28.27']]){
 await op(k);await p.locator('section .primary').first().click();let r=await waitOut();console.log(k,r.substring(0,80));assert(r.includes(match),k)}
await op('modes');await p.locator('.modeRow').nth(7).locator('button').first().click();await p.locator('section .primary').click();let sol=await waitOut();console.log('quadratic',sol);assert(sol.includes('-1'),'quadratic')
await op('graph');await p.getByText('Tools',{exact:true}).click();await p.getByText('Roots',{exact:true}).click();console.log('graph',await p.locator('.gpanel').innerText());await shot('analysis')
for(let i of [1,2,3,0]){
 await p.locator('.gtop button').nth(2).click();await p.locator('#graphKind').selectOption({index:i});await shot('graph'+i)
}

console.log('--- unit conversion ---')
await op('units')
await p.locator('#catalog .unitItem').first().click()
await p.locator('#cv').fill('2+3')
assert(await p.locator('#cvAnswer').innerText()==='500000','km to cm')
await p.locator('.cvPair button').click()
assert(await p.locator('#cvAnswer').innerText()==='0.00005','cm to km')
await p.locator('.cvKeys [aria-label="="]').click()
await p.locator('header .searchicon').click()
await p.mouse.move(0,0);await shot('length')
console.log(await p.evaluate(()=>{
 let tests=0,mismatch=[]
 conversions.forEach((row,i)=>{if(!row[3])return
 let a=measures(i)
 a.forEach((_,j)=>a.forEach((__,k)=>{
   let y=convertValue(i,3.6,j,k);let z=convertValue(i,y,k,j);if(!Number.isFinite(y)||Math.abs(z-3.6)>1e-8)mismatch.push([row[1],j,k])
   tests++
 }))
 })
 return {tests,mismatch,unitPairs:read('favConv',[]).length}
}))
await op('palette')
console.log('skin count',await p.locator('#skinList button').count())
for(let i of [39,3,5,0]){
 await p.locator('#skinList button').nth(i).evaluate(b=>b.click())
 await p.waitForTimeout(350);await shot('skin'+i)
 await p.locator('.skinActions .primary').click();await p.waitForTimeout(150);await p.mouse.move(1,1);await shot('theme'+i);await cmd('palette')
}
await p.keyboard.press('Escape')
await op('sigma')
for(let i=0;i<5;i++){await op('sigma');await p.locator('.category').nth(i).click();await shot('library'+i)}
console.log('--- persistence and resize ---')
await p.reload()
console.log(await p.evaluate(()=>[historyList.length,mem.M]))
for(let [width,height] of [[350,555],[460,910],[432,838],[1366,768]]){
 await p.setViewportSize({width,height});await p.mouse.move(0,0);await shot('w'+width)
 console.log(width,await p.evaluate(()=>[main.clientWidth,main.clientHeight,document.querySelectorAll('.face').length,document.body.scrollHeight]))
}
}finally{await b.close()}
console.log('FAILURES',bad)
if(bad)process.exitCode=1
})().catch(e=>{console.log(e.message.slice(0,550));process.exitCode=1})
