require('node:fs').mkdirSync('checks',{recursive:true})
const pw=require('playwright'),path=require('path'),url=require('url'),assert=require('node:assert/strict')
;(async()=>{
const b=await pw.chromium.launch({executablePath:process.env.CALC991_BROWSER || undefined,headless:true,args:['--disable-background-networking','--disable-extensions','--no-first-run']})
try{
let p=await b.newPage({viewport:{width:1080,height:2094}});p.setDefaultTimeout(3200)
const errors=[]
p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'Calc991/Calculator.html')).href)
const press=k=>p.keyboard.press(k),type=s=>p.keyboard.type(s),key=k=>p.locator('#pad [data-t="'+k+'"]').first().click(),joy=k=>p.locator('#joy [data-command="'+k+'"]').click()
const state=()=>p.evaluate(()=>[E.value,E.selectionStart,E.selectionEnd,done,done?value:null,getComputedStyle(prettyNode).fontFamily])
const shot=async name=>{await p.mouse.move(1,1);await p.screenshot({path:'checks/'+name+'.png',clip:{x:15,y:43,width:400,height:130},animations:'disabled'})}
const seq=async(...keys)=>{for(let k of keys)if(k.startsWith(':'))await joy(k.slice(1));else await key(k)}
const result=async want=>{await press('Enter');let got=await state();console.log(got);assert(got[3]&&Math.abs(got[4]-want)<1e-6);await press('Escape')}
await seq('(','0','.','2','@fracKey',':right','×','1','0','.','7','×10^',':right',')')
console.log(await state())
console.log(await p.locator('.operand').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON())))
await shot('emptyfields')
assert.equal(await p.locator('.operand').count(),2)
await p.locator('.operand').last().click();await type('9');await press('Enter');assert.equal((await state())[3],false)
await p.locator('.operand').first().click();await type('2.8');await shot('filledfields')
await result(.2/2.8*10.7*1e9)
await key('@fracKey');await shot('frblank');await type('12');await press('ArrowDown');await type('4');await press('ArrowRight');await type('+5');await result(8)
await seq('@fracKey','2',':down','√(','9');await shot('nestedfields');await result(2/3)
await seq('^');await type('2');await press('Tab');await type('12');await result(4096)
await seq('2','^','−','2');await result(.25)
await seq('2','^','3','+','1');await result(9)
await seq('5','×10^','3');await result(5000)
await seq('@log');await shot('emptylog');await type('2');await press('Tab');await type('8');await result(3)
await seq('@shift','^');await shot('emptyroot');await type('3');await press('ArrowRight');await type('27');await result(3)
await seq('2','@fracKey','5','@del');assert.equal(await p.locator('.operand').count(),1);await key('@del');assert.equal((await state())[0],'2')
await press('Escape')
await seq('@fracKey','1',':right','2',':right','×','1','0','^');await press('Shift+Tab');console.log('backtab',await state());await press('Escape')
for(let w of [328,432,560,800]){
 await p.setViewportSize({width:w,height:Math.round(w*349/180)})
 await p.evaluate(()=>recall('(((0.2)÷(□))×10.7×10^(□))'))
 await p.screenshot({path:'checks/slots'+w+'.png'})
 let rects=await p.locator('.operand').evaluateAll(els=>els.map(e=>e.getBoundingClientRect().toJSON()))
 assert(rects[0].height>rects[1].height&&rects[1].height>6)
 await p.locator('.operand').last().click();await key('9');await p.locator('.operand').first().click();await type('2.8');await result(.2/2.8*10.7*1e9)
}
assert.deepEqual(errors,[])
console.log('Slot tests passed')
}finally{await b.close()}})().catch(e=>{console.log(e);process.exitCode=1})
