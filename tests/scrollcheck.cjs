require('node:fs').mkdirSync('checks',{recursive:true})
const pw=require('playwright'),path=require('path'),url=require('url'),assert=require('node:assert/strict')
;(async()=>{
 const b=await pw.chromium.launch({executablePath:process.env.CALC991_BROWSER || undefined,headless:true,args:['--disable-background-networking','--disable-extensions','--no-first-run']})
 try{
 const p=await b.newPage({viewport:{width:432,height:838}})
 p.setDefaultTimeout(3000)
 const errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(url.pathToFileURL(path.resolve(process.argv[2]||'Calc991/Calculator.html')).href)
 const mouse=p.mouse, wait=()=>p.waitForTimeout(100)
 async function drag(x,y,dx,dy=0){
  await mouse.move(x,y);await mouse.down();await mouse.move(x+dx,y+dy,{steps:9});await mouse.up();await wait()
 }
 for(const width of [432,315,600]){
  await p.setViewportSize({width,height:Math.round(width*349/180)})
  for(let [cmd,selector,active] of [['palette','#skinList','#skinNum'],['settings','.tabs','.tabs .selected'],['periodic','.periodic','#element']]){
   await p.evaluate(cmd=>{closePage();window[cmd]()},cmd)
   const list=p.locator(selector),selected=()=>p.locator(active).textContent(),left=()=>list.evaluate(e=>e.scrollLeft)
   const initial=await selected()
   const r=await list.boundingBox()
   const x=r.x+r.width*.72,y=r.y+(cmd==='periodic'?width*.055:r.height*.5)
   const max=await list.evaluate(e=>e.scrollWidth-e.clientWidth)
   console.log(width,cmd,'range',max,'selected',initial)
   assert(max>0)
   await mouse.move(x,y);await mouse.wheel(0,82);await wait();assert((await left())>0,'wheel')
   await mouse.wheel(0,-150);await wait();assert.equal(await left(),0)
   await mouse.wheel(64,0);await wait();assert((await left())>0,'trackpad')
   await mouse.wheel(-100,0);await wait()
   await drag(x,y,-width*.38,8)
   assert((await left())>20,'drag')
   assert.equal(await selected(),initial,'drag unexpectedly selected a button')
   assert.equal(await p.locator('.dragScrolling').count(),0)
   await drag(x-width*.38,y,width*.44);assert.equal(await left(),0)
   if(cmd==='palette'){
    await list.locator('button').nth(1).click();assert.match(await selected(),/^2 \//)
    await p.locator('#skinSample').hover();await mouse.wheel(0,100);await wait();assert.match(await selected(),/^3 \//)
    await mouse.wheel(0,-100);await wait();assert.match(await selected(),/^2 \//)
    await mouse.move(x,y);await mouse.wheel(0,10000);await wait()
    assert(Math.abs(await left()-max)<2)
    await list.locator('button').last().click();assert.match(await selected(),/^43 \//)
   }else if(cmd==='settings'){
    await list.locator('button').last().click();assert.equal(await selected(),'Other')
   }else{
    await list.locator('button').nth(1).click();assert.notEqual(await selected(),initial)
   }
  }
 }
 await p.evaluate(()=>{closePage();modes()})
 await mouse.move(250,300);await mouse.wheel(0,145);await wait()
 assert(await p.locator('#veil section').evaluate(e=>e.scrollTop>0),'vertical scrolling')
 assert.deepEqual(errors,[])
 console.log('All list scrolling checks passed')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
