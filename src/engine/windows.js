globalThis.nativeWindowSize=cmd=>emit("size",cmd)
function icons(k){return '<i>'+({back:'‹',close:'×',gear:'⚙',calc:'▦',history:'◷',sigma:'Σ',camera:'▣',menu:'☰',right:'›',left:'‹',copy:'▤'})[k]+'</i>'}
function typeset(t){return esc(t.replace(/\\(?:mathrm|left|right)/g,'').replaceAll('\\pi','π').replaceAll('\\sqrt','√').replaceAll('\\cdot','·').replace(/\\frac\{([^{}]+)\}\{([^{}]+)\}/g,'$1/$2').replace(/[{}\\]/g,''))}
function mathHTML(s){return esc(s)}
function renderEdit(){if(!fields.render()){prettyNode.classList.remove('structured');prettyNode.textContent=E.value}}
pretty=renderEdit
editable=()=>{}
function download(n,t){emit('file',n,t)}
let job=0,rawJob=''
function nativeCompute(data){rawJob=data.raw;emit('job',++job,JSON.stringify(data),data.op)}
function jobDone(i,res){if(i!==job||!el('out'))return;if(res.error)errorOut(res.error);else{showOut(res.result);record(rawJob,res.result)}}
function timeZone(){emit('zones')}
function zones(names,now){page('Time zone',field('tztime','Local time on this PC',now)+sel('destzone','Convert to',names,'UTC')+row(btn('Convert',()=>emit('zone',v('tztime'),v('destzone')),'primary'))+'<div id="out" class="out"></div>',unitList)}
scan=function(){
 openPanel('full inkPage','Math input',row(btn('Choose image',()=>emit('photo','choose')),btn('Camera',()=>emit('photo','camera')),btn('Paste image',()=>emit('photo','paste')))+
 '<div id="cameraLive" hidden><canvas id="live"></canvas>'+row(btn('Capture',()=>emit('photo','capture'),'primary'),btn('Stop',()=>emit('photo','stop')))+'</div><small>Draw one symbol and select a suggestion, or use Windows Ink for a whole line.</small><canvas id="inkPad"></canvas><div id="guesses" class="row"></div>'+
 row(btn('Undo',()=>emit('strokes','undo')),btn('Clear',()=>emit('strokes','clear')),btn('Read line',()=>emit('strokes','read')))+
 '<small id="inkMsg">Check the recognized math before using it.</small>'+field('ocr','Expression',E.value,true)+
 row(btn('⌫',()=>{el('ocr').value=v('ocr').slice(0,-1)}),btn('Use expression',()=>{let t=v('ocr');closePage();recall(t)},'primary')),closePage)
}
function inkSuggestions(paths){if(el('guesses'))el('guesses').innerHTML=(paths.length?inkGuess(paths):[]).map(s=>btn(s,()=>{el('ocr').value+=s;emit('strokes','clear')})).join('')}
let skin=0
palette=function(){
 skin=cfg.theme
 function go(d){skin=(skin+d+themes.length)%themes.length;preview()}
 function preview(){
   el('skinNum').textContent=(skin+1)+' / '+themes.length
   el('skinList').innerHTML=themes.map(([n],i)=>btn(n,()=>go(i-skin),i===skin?'selected':'')).join('')
 }
 function apply(){cfg.theme=skin;build();closePage()}
 openPanel('full skins','Calculator skin<small id="skinNum"></small>','<div class="tabs" id="skinList"></div><div id="skinSample"></div><div class="skinActions">'+btn('◀',()=>go(-1))+btn('✓　　 Select',apply,'primary')+btn('⚄ Random',()=>go(Math.floor(Math.random()*themes.length)-skin))+btn('▶',()=>go(1))+'</div>'+btn('Customize skin',customEditor,'customize'),closePage)
 V.skin=go;V.apply=apply;preview()
}
function button(k){
 if(cfg.sound)emit('beep')
 if(k>=106)return press(secondary[k-106])
 if(k>=70)return command(['left','right','up','down','equal','dots','more'][k-70])
 if(k>=46)return command(navs[k-46][1])
 press(primary[k])
}
function press(desc){
 let t=(mode==='shift'?desc[2]:mode==='alpha'?desc[3]:'')||desc[1]
 if(mode&&t!=='@shift'&&t!=='@alpha')setMode('')
 if(t.startsWith('@'))command(t.slice(1));else insert(t)
}
function keyboard(k,shift=false){
 if(k==='Escape'){if(screen)closePage();else if(mode)setMode('');else command('ac');return}
 if(screen){if(V.has('skins')){if(k==='Enter')V.apply();else if(k.startsWith('Arrow'))V.skin(k==='ArrowLeft'?-1:1)}else if(k==='Enter')S.querySelector('.primary')?.click();return}
 if(k==='Enter'||k==='='){if(shift||k==='='&&/\bx\b|\dx/.test(E.value)&&!E.value.includes('='))insert('=');else commit();return}
 if(k==='Tab')return fields.go(shift?'backtab':'tab')
 if(k.startsWith('Arrow'))return move(k.slice(5).toLowerCase())
 if(k==='Backspace')return command('del')
 if(k==='Delete'){if(!fields.remove(true)){let a=E.selectionStart;E.setRangeText('',a,Math.max(a+1,E.selectionEnd));edit()}return}
 if(k==='Home'||k==='End')return cursor(k==='Home'?0:E.value.length)
 if(k.length&&E.value.length+k.length<=1000)insert(k)
}
function cursor(n){done=false;E.setSelectionRange(n,n+(E.value[n]==='□'?1:0));renderEdit()}
function handle(action,...args){
 let [k,t,a,b]=args,x=nodes.get(k)
 if(action==='rates')acceptRates(k,t)
 if(action==='setColor'&&draft&&k>=0&&k<7&&/^#[0-9a-f]{6}$/i.test(t))draft[k]=t
 if(action==='desktop')desktopAction(k)
 if(action==='btn')button(k)
 if(action==='key')keyboard(k,t)
 if(action==='timer'){let f=timers.get(k);timers.delete(k);f?.()}
 if(action==='click')x?.click()
 if(action==='close')closePage()
 if(action==='cursor')cursor(k)
 if(action==='selectall'){done=false;E.select();renderEdit()}
 if(action==='copy')copy(done?fmt(value):E.value.substring(E.selectionStart,E.selectionEnd)||E.value)
 if(action==='field'&&x){x.value=t;x.setSelectionRange(a,b);if(x.dataset.eq!=null)x.focus();x.oninput?.({target:x});x.onchange?.({target:x})}
 if(action==='focus'&&x){x.focus();x.setSelectionRange(t,a)}
 if(action==='return'&&x){if(x.onkeydown)x.onkeydown({key:'Enter',preventDefault(){}});else S.querySelector('.primary')?.click()}
 if(action==='skin')V.skin(k)
 if(action==='ink')inkSuggestions(k)
 if(action==='camera'&&el('cameraLive'))el('cameraLive').hidden=!k
 if(action==='photo'&&el('ocr'))el('ocr').value=k.replace(/[‐‑–—]/g,'-').replace(/(\d)\s*[xX]\s*(?=\d)/g,'$1×')
 if(action==='job')jobDone(k,t)
 if(action==='zone')showOut(k)
 if(action==='zones')zones(k,t)
 if(action==='plotControl')plotControls?.action(...args)
 if(action==='graph'){let c=el('plot');c?.['on'+k]?.({offsetX:t,offsetY:a,clientX:t,clientY:a,deltaY:b,preventDefault(){}})}
}
function dispatch(...args){
 try{handle(...args)}catch(e){toast(e.message||e)}
 try{layoutWindow()}catch(e){emit('fault',e.stack+' '+e)}
 return outbox.splice(0).join('\n')
}
