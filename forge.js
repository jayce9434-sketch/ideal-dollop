import {parse,zipSync,strToU8} from './extras.js'
import {guard} from './touch.js'
import {grain} from './material.js'
export function bytes(f){return f.binary?Uint8Array.from(atob(f.source.split(',')[1]),x=>x.charCodeAt(0)):strToU8(f.source)}
export function pack(files){return new Blob([zipSync(Object.fromEntries(files.map(f=>[f.name,bytes(f)])))],{type:'application/zip'})}
export function makeAsset(q,kind){
 if(kind==='texture'){
   const name=/wood|oak|bark|pine|timber/i.test(q)?'wood':/steel|metal|iron/i.test(q)?'metal':'stone'
   return {name:name+'.png',binary:true,source:grain(name,q).toDataURL()}
 }
 const fx=/jump|hop/i.test(q)?'jump':/impact|hit|crash/i.test(q)?'impact':/whoosh|wind/i.test(q)?'wind':/pickup|collect|coin/i.test(q)?'pickup':/zap|laser/i.test(q)?'zap':'click'
 const n=Math.round(22050*({jump:.29,impact:.42,wind:.72,pickup:.31,zap:.22,click:.1})[fx])
 const a=new Uint8Array(44+2*n),v=new DataView(a.buffer)
 a.set(strToU8('RIFF'));a.set(strToU8('WAVEfmt '),8);a.set(strToU8('data'),36)
 for(const [p,x] of [[4,a.length-8],[16,16],[24,22050],[28,44100],[40,n*2]])v.setUint32(p,x,true)
 for(const [p,x] of [[20,1],[22,1],[32,2],[34,16]])v.setUint16(p,x,true)
 let phase=0,r=0
 for(let i=0;i<n;i++){
   const t=i/n,f=({jump:200+t*790,impact:90-50*t,wind:200,pickup:710+(t>.32?510:0),zap:130+1850*(1-t)**4,click:560-350*t})[fx]
   phase+=6.283185*f/22050;r=r*.78+Math.random()*.44-.22
   v.setInt16(44+i*2,17500*(fx==='wind'?Math.sin(t*Math.PI)**2*r:Math.min(1,i/45)*(1-t)**2*(Math.sin(phase)*.72+(fx==='impact'?r:0))),true)
 }
 return {name:fx+'.wav',binary:true,source:'data:audio/wav;base64,'+base64(a)}
}
function base64(a){let s='';for(let i=0;i<a.length;i+=8192)s+=String.fromCharCode(...a.subarray(i,i+8192));return btoa(s)}
const policy='<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; script-src \'unsafe-inline\' \'wasm-unsafe-eval\' blob:; style-src \'unsafe-inline\'; img-src data: blob:; media-src data: blob:; connect-src data: blob:; worker-src blob:; form-action \'none\'; base-uri \'none\'; frame-src \'none\'">'
function pyWorker(){
 let mp,count=0
 self.onmessage=async({data:d})=>{
  try{
   if(d.wasm){
    const log=s=>{if(++count<180)postMessage({log:String(s).slice(0,600)})}
    mp=await Micro.loadMicroPython({url:d.wasm,stdout:log,stderr:log,heapsize:3145728})
    if(d.check){mp.runPython('compile('+JSON.stringify(d.code)+',"game.py","exec")');postMessage({done:true});return}
    mp.runPython(d.code);mp.runPython('_active=callable(globals().get("frame"))')
    if(mp.globals.get('_active')){mp.runPython('import json as _json');postMessage({ready:true})}
    else postMessage({done:true})
   }else{
    mp.runPython('_result=_json.dumps(frame('+[d.x,d.y,d.down?'True':'False',d.dt].join(',')+'))')
    postMessage({frame:JSON.parse(mp.globals.get('_result'))})
   }
  }catch(e){postMessage({error:String(e).slice(0,550)})}
 }
}
let py
async function runtime(){
 if(!py)py=await Promise.all([fetch('./python.js').then(r=>r.text()),fetch('./python.wasm').then(r=>r.arrayBuffer())]).then(([js,b])=>[js+'\n;('+pyWorker.toString()+')()','data:application/wasm;base64,'+base64(new Uint8Array(b))])
 return py
}
async function compilePy(code){
 const [engine,wasm]=await runtime()
 return new Promise(resolve=>{
  const url=URL.createObjectURL(new Blob([engine],{type:'text/javascript'})),w=new Worker(url)
  const stop=message=>{clearTimeout(timer);w.terminate();URL.revokeObjectURL(url);resolve(message)}
  const timer=setTimeout(()=>stop('Python compiler timed out'),9000)
  w.onmessage=({data})=>{if(data.error||data.done)stop(data.error)}
  w.onerror=e=>stop(e.message||'Compiler unavailable')
  w.postMessage({code,wasm,check:true})
 })
}
function renderPython(engine,wasm,code){
 const worker=new Worker(URL.createObjectURL(new Blob([engine],{type:'text/javascript'})))
 const canvas=document.querySelector('canvas'),ctx=canvas.getContext('2d'),pre=document.querySelector('pre')
 let x=240,y=150,down=false,last=performance.now(),clock
 const put=s=>pre.textContent=(pre.textContent+s+'\n').slice(-10000)
 function send(d){clock=setTimeout(()=>{worker.terminate();put('Python stopped after 8 seconds.')},8000);worker.postMessage(d)}
 function tick(){let t=performance.now();send({x,y,down,dt:Math.min(.08,(t-last)/1000)});down=false;last=t}
 canvas.onpointermove=e=>{let b=canvas.getBoundingClientRect();x=(e.clientX-b.x)*480/b.width;y=(e.clientY-b.y)*300/b.height}
 canvas.onpointerdown=e=>{canvas.onpointermove(e);down=true}
 worker.onmessage=({data:m})=>{
  if(m.log!==undefined){put(m.log);return}
  clearTimeout(clock)
  if(m.done||m.error){worker.terminate();if(m.error||!pre.textContent)put(m.error||'Done');return}
  canvas.hidden=false
  if(m.frame){
   ctx.clearRect(0,0,480,300)
   for(let [kind,x,y,a,b,c] of m.frame.slice(0,500)){
    ctx.fillStyle=c
    if(kind==='rect')ctx.fillRect(x,y,a,b)
    if(kind==='circle'){ctx.beginPath();ctx.arc(x,y,Math.abs(a),0,7);ctx.fill()}
    if(kind==='text'){ctx.font='bold '+b+'px system-ui';ctx.fillText(a,x,y)}
   }
  }
  requestAnimationFrame(tick)
 }
 worker.onerror=e=>put(e.message)
 send({code,wasm})
}
export async function pythonDoc(code){
 let data=JSON.stringify([...(await runtime()),code]).replace(/</g,'\\u003c')
 return '<!doctype html>'+policy+guard+'<style>body{background:#101621;color:#78eacc;margin:0}pre{padding:1em;white-space:pre-wrap}canvas{width:100%}</style><canvas width="480" height="300" hidden></canvas><pre></pre><script>('+renderPython.toString()+')(...'+data+')</script>'
}
export function htmlDoc(source,files){
 const load=n=>files.find(f=>f.name===n)?.source
 return '<!doctype html>'+policy+guard+source.replace(/<script[^>]*src=["'](?:\.\/)?([\w.-]+)["'][^>]*><\/script>/gi,(s,n)=>load(n)?'<script>'+load(n)+'</script>':s).replace(/<link[^>]*href=["'](?:\.\/)?([\w.-]+\.css)["'][^>]*>/gi,(s,n)=>load(n)?'<style>'+load(n)+'</style>':s).replace(/(src=["'])(?:\.\/)?([\w.-]+)(["'])/gi,(s,a,n,b)=>files.some(f=>f.binary&&f.name===n)?a+load(n)+b:s)
}
export async function inspect(text,kind){
 const types={html:'index.html',python:'game.py',py:'game.py',javascript:'game.js',js:'game.js',css:'style.css',svg:'sprite.svg',json:'data.json',csv:'data.csv',txt:'notes.txt',text:'notes.txt',md:'notes.md'}
 const items=[],errors=[]
 for(const m of text.matchAll(/\x60{3}([a-z0-9_-]*)(?:[ \t]+(?:file=)?([\w.-]+))?[ \t]*\r?\n([\s\S]*?)(?:\x60{3}|$)/ig)){
  const name=/^[\w-]+\.(html|py|js|css|txt|md|json|csv|svg)$/i.test(m[2])?m[2]:types[m[1].toLowerCase()]||types[kind]
  if(name&&m[3].trim())items.push({name,source:m[3].trim()})
 }
 if(!items.length&&text.trim())items.push({name:types[kind],source:text.trim()})
 if(!items.length||kind==='python'&&!items.some(x=>x.name.endsWith('.py'))||kind==='html'&&!items.some(x=>x.name.endsWith('.html')))errors.push('Missing '+kind+' file')
 for(const a of items)try{
   if(a.name.endsWith('.py')){const err=await compilePy(a.source);if(err)errors.push(err)}
   if(a.name.endsWith('.json'))JSON.parse(a.source)
   if(a.name.endsWith('.js'))parse(a.source,{ecmaVersion:'latest',sourceType:'module'})
   if(a.name.endsWith('.html')){
     if(!/<\/html>/i.test(a.source))errors.push('Missing closing HTML tag')
     for(const x of a.source.matchAll(/<script[^>]*>([\s\S]*?)<\/script>/gi))parse(x[1],{ecmaVersion:'latest',sourceType:'module'})
     a.source=a.source.replace(/^(?:<!doctype html>\s*)?/i,'<!doctype html>'+guard)
   }
 }catch(e){errors.push(a.name.endsWith('.json')?a.name+' is incomplete or invalid JSON. Check quotes and closing brackets.':e.message)}
 return {items,errors}
}
