self.onmessage=function(e){
try{
let {op,s,digits,key,at}=e.data,r;
if(op==='big'){
math.config({number:'BigNumber',precision:digits+6})
r=math.format(math.evaluate(s),{precision:digits})
}else{
s=s.replace(/(\d|\))\s+(?=[a-zA-Z])/g,'$1*')
if(op==='Solve'){
let sides=s.split('='),expr='('+sides[0]+')-('+(sides[1]||'0')+')'
let polynomial=false
try{
let expanded=nerdamer(expr).expand().toString()
if(!/^[0-9.a-zA-Z*+()^/-]+$/.test(expanded))throw Error()
let a=nerdamer('coeffs('+expanded+','+key+')').toString().slice(1,-1).split(',').map(c=>Number(nerdamer(c).evaluate().text('decimals',16)))
if(!a.every(Number.isFinite)||a.length<2||a.length>31)throw Error()
for(let x of [-1.3,.21,2.4]){let p=a.reduceRight((m,b)=>m*x+b,0),q=math.evaluate(expanded,{[key]:x});if(!Number.isFinite(q)||Math.abs(p-q)>1e-7*(1+Math.abs(q)))throw Error()}
polynomial=true
// Remove repeated factors before solving numerically. Keep the original for the residual test.
const original=a.slice()
function distinct(coeff){
 if(coeff.length<3||coeff.length>15||coeff.some(t=>Math.abs(t)>1e12))return coeff
 const f=coeff.map(x=>math.fraction(String(x)))
 const divRem=(a,b)=>{
   let r=a.slice(),q=[]
   while(r.length>=b.length){
    const offset=r.length-b.length,v=r.at(-1).div(b.at(-1))
    if(v.n.toString().length+v.d.toString().length>200)throw Error('coefficient too large')
    q[offset]=v
    for(let j=0;j<b.length;j++)r[offset+j]=r[offset+j].sub(b[j].mul(v))
    r.pop()
   }
   while(r.length&&r.at(-1).n==0)r.pop()
   return [q,r]
 }
 let p=f,d=f.slice(1).map((x,i)=>x.mul(i+1))
 while(d.length>1){let r=divRem(p,d)[1];p=d;d=r}
 if(!d.length&&p.length>1)return divRem(f,p)[0].map(Number)
 return coeff
}
try{a=distinct(a)}catch{a=original}
let d=a.length-1
const evalp=z=>a.reduceRight((m,b)=>math.add(math.multiply(m,z),b),0)
const valid=z=>math.abs(evalp(z))<=1e-9*a.reduceRight((m,b)=>m*math.abs(z)+Math.abs(b),0)+1e-14
let roots
if(d<=3)roots=d===1?[-a[0]/a[1]]:math.polynomialRoot(...a)
else{
 let radius=2*Math.max(...a.slice(0,d).map((v,i)=>Math.pow(Math.abs(v/a[d]),1/(d-i))))
 if(!radius)roots=[0]
 else{
 roots=Array.from({length:d},(_,i)=>math.complex({r:radius,phi:Math.PI*2*(i+.17)/d}))
 for(let pass=0;pass<350;pass++){
  let largest=0
  roots=roots.map((z,i)=>{
   let den=roots.reduce((m,w,j)=>j===i?m:math.multiply(m,math.subtract(z,w)),a[d])
   if(!math.abs(den))return z
   let delta=math.divide(evalp(z),den);largest=Math.max(largest,math.abs(delta))
   return math.subtract(z,delta)
  })
  if(largest<1e-13*Math.max(1,radius))break
 }
 }
}
if(!roots.length||!roots.every(z=>valid(z)&&math.abs(original.reduceRight((m,b)=>math.add(math.multiply(m,z),b),0))<=1e-9*original.reduceRight((m,b)=>m*math.abs(z)+Math.abs(b),0)+1e-14))throw Error('Root check failed')
function tidy(v){if(Math.abs(v)<1e-12)return '0';if(Math.abs(v)<1e8){let f=math.fraction(v);if(f.d<10000&&Math.abs(Number(f)-v)<1e-11)return f.toFraction()}return math.format(v,{precision:12})}
r=[...new Set(roots.sort((a,b)=>math.re(a)-math.re(b)).map(z=>{
 let re=math.re(z),im=math.im(z)
 if(Math.abs(im)<1e-11&&valid(re))return key+' = '+tidy(re)
 if(Math.abs(re)<1e-11&&valid(math.complex(0,im)))re=0
 return key+' = '+math.format(math.complex(re,im),{precision:11})
}))].join('\n')
if(!r)throw Error()
}catch{if(polynomial)throw Error('Could not verify all roots. Check the coefficients or use the graph.');r=nerdamer.solve(s,key).toString()}
}
if(op==='Differentiate')r=nerdamer.diff(s,key).toString()
if(op==='Integrate')r=nerdamer.integrate(s,key).toString()
if(op==='Factor')r=nerdamer('factor('+s+')').toString()
if(op==='Expand')r=nerdamer(s).expand().toString()
if(op==='Simplify')r=nerdamer('simplify('+s+')').toString()
if(op==='Limit')r=nerdamer('limit('+s+','+key+','+at+')').toString()
}
self.postMessage({result:r})
}catch(e){self.postMessage({error:e.message})}}
