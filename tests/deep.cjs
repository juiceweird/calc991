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

let results=await p.evaluate(()=>{let cases=[
['2^3^2',512],['2^-2',.25],['(-3)^2',9],['-2^2',-4],['2(3+4)',14],['2π',2*Math.PI],['3×10^(-3)',.003],['10%+20%',.12],['100-10%',90],['1÷2π',1/(2*Math.PI)],['tan(45)',1],['ln(e)',1],['sin(30)+cos(60)',1],['acos(0)',90],['gcd(25,10)',5],['lcm(10,4)',20],['3!+4!',30],['log(1000)',3],['logb(8,2)',3],['cbrt(-8)',-2],['nthRoot(32,5)',2],['abs(-4)',4],['randomInt(1,2)',1],['det([[5,2],[2,1]])',1],['trace([[1,2],[2,4]])',5],['dot([1,2],[2,3])',8],['mod(17,4)',1],['conj(i)*i',1],['combinations(10,4)',210],['permutations(10,4)',5040],['cot(45)',1],['acot(1)',45],['(0.2/2.8)*10.7*10^9',5350000000/7],['100*10%',10],['0.1+0.2',.3],['1e-6',1e-6],['2.5e3',2500],['1+2×3',7],['0!',1],['mean(3,6,9)',6],['3+5²',28]
],fail=[]
for(let [s,x] of cases)try{let y=calc(s);if(math.abs(math.subtract(y,x))>1e-10*Math.max(1,Math.abs(x)))fail.push([s,String(y),x])}catch(e){fail.push([s,e.message])}
return {total:cases.length,fail}})
console.log(results);bad+=results.fail.length
await key('@shift');await key('4');await shot('mx1');await p.locator('.matrixLine').first().click();await shot('mx2')
await p.locator('#sizes button').nth(8).click();await p.locator('section .primary').click()
for(let j=0;j<4;j++)await p.locator('#cell'+j).fill(String(j+1))
await p.locator('section .primary').click();await key('@equal');console.log('matrix inserted',await p.evaluate(()=>E.value));await shot('mx3')
await key('@ac');await key('@shift');await key('7');await shot('consts')
await p.locator('.constRow').first().locator('button').last().click();await p.locator('.constRow').first().locator('button').first().click();await key('@equal');console.log('Planck constant',await p.evaluate(()=>[E.value,fmt(value)]))
await key('@ac')
await cmd('camera');await shot('ink');let box=await p.locator('#inkPad').boundingBox()
for(let [x0,y0,x1,y1] of [[20,50,160,50],[90,10,90,110]]){await p.mouse.move(box.x+x0,box.y+y0);await p.mouse.down();await p.mouse.move(box.x+x1,box.y+y1,{steps:15});await p.mouse.up()}
await p.waitForTimeout(200);await shot('ink1');console.log('ink candidates',await p.locator('#guesses').innerText())
await op('palette')
let count=await p.evaluate(async()=>{let n=0;for(let i=1;i<themes.length;i++){let test=await artwork(i);if([...test.values()].every(s=>s.startsWith('data:image/png'))&&test.has(art.dpad))n++}return n})
console.log('skin renders',count+1);assert(count===42,'skin build')
for(let k of ['history','gear','modes','sigma','angle','zoom','dots','menu','camera']){await op(k);await p.keyboard.press('Escape');assert(!await p.locator('#veil').isVisible(),'esc '+k)}
await op('gear');for(let i=0;i<6;i++){await p.locator('.tabs button').nth(i).click();await shot('setup'+i)}
await op('modes');let L=await p.locator('.modeRow').count()
for(let n=0;n<L;n++){await op('modes');await p.locator('.modeRow').nth(n).locator('button').first().click();if(n!==0)assert(await p.locator('#veil').isVisible(),'mode '+n)}
console.log('mode entries',L)
for(let s of ['x^2=4','x^2+1=0','2x^3+x^2-13x+6=0','x^4-1=0','x^5-1=0','(x-1)^4=0','x^3=0','x^2=0','(x-3)*(x+5)=0']){
 await op('solve');await p.locator('#eq').fill(s);await p.locator('section .primary').click();let r=await waitOut();console.log(s,r.slice(0,190));if(s==='(x-1)^4=0')assert(r.startsWith('x = 1Copy'),'repeated root')}
await p.evaluate(()=>precision());await p.locator('section .primary').click();console.log('precision',await waitOut())
await op('history');await shot('history')
await p.evaluate(()=>{closePage();command('ac');recall('√(81)+sin(30)');commit()});await p.mouse.move(0,1);await shot('portrait')
}finally{await b.close()}
console.log('FAILURES',bad);if(bad)process.exitCode=1
})().catch(e=>{console.log(e.message.slice(0,550));process.exitCode=1})
