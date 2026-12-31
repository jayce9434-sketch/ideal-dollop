// The model and its tokenizer live away from the UI. Fall back to the
// engine's own worker on browsers that cannot create nested workers.
import * as local from './ai.js'
export const models=local.models
export let threads=1,backend='CPU'
let worker,loaded='',direct=false
function drop(){worker?.terminate();worker=null;loaded=''}
export async function release(){
 drop()
 if(direct)await local.unload()
 direct=false;backend='CPU';threads=1
}
async function canTryGPU(){
 try{
   if(!navigator.gpu)return false
   const adapter=await Promise.race([navigator.gpu.requestAdapter({powerPreference:'high-performance'}),new Promise(r=>setTimeout(()=>r(null),2200))])
   if(!adapter||adapter.isFallbackAdapter||adapter.info?.isFallbackAdapter)return false
   const info=adapter.info||{}
   return !/software|swiftshader|llvmpipe/i.test([info.vendor,info.device,info.architecture,info.description].join(' '))
 }catch{return false}
}
function call(op,input,signal,update){
 signal.throwIfAborted()
 return new Promise((resolve,reject)=>{
  worker??=new Worker('./infer-worker.js',{type:'module'})
  let timer,done=false
  const reset=()=>{
    clearTimeout(timer)
    timer=setTimeout(()=>{drop();finish(Error('The model worker stopped responding. Retry your request.'))},op==='load'?150000:240000)
  }
  const finish=(e,r)=>{
    if(done)return
    done=true;clearTimeout(timer)
    signal.removeEventListener('abort',cancel)
    if(worker){worker.onmessage=null;worker.onerror=null;worker.onmessageerror=null}
    if(e)reject(e)
    else resolve(r)
  }
  const cancel=()=>{drop();finish(new DOMException('Stopped','AbortError'))}
  signal.addEventListener('abort',cancel,{once:true})
  reset()
  worker.onmessage=({data:m})=>{
    reset()
   if(m.progress!==undefined){update(m.progress);return}
   finish(m.error?Error(m.error):null,m.result)
  }
  worker.onerror=e=>{e.preventDefault();drop();finish(Error('Model worker failed. '+(e.message||'')))}
  worker.onmessageerror=()=>{drop();finish(Error('The worker returned an incomplete response. Try again.'))}
  try{worker.postMessage({op,input})}catch(e){finish(e)}
 })
}
let requested=''
const failedGPU=new Set()
export async function load(index,preference,signal,update){
 const k=index+'/'+preference
 if(loaded&&requested===k)return
 let gpu=preference!==false&&!failedGPU.has(index)&&await canTryGPU()
 signal.throwIfAborted()
 if(preference===true&&!gpu)update('WebGPU unavailable · using CPU…')
 try{await start(index,gpu,signal,update)}
 catch(e){
   signal.throwIfAborted()
   if(!gpu||/storage|incomplete|missing|download|fetch|network|wrong model size/i.test(e.message))throw e
   failedGPU.add(index)
   await release()
   update('WebGPU could not start · switching to CPU…')
   gpu=false
   await start(index,false,signal,update)
 }
 requested=k
 backend=gpu?'WebGPU requested · '+threads+' CPU threads':threads+' CPU thread'+(threads===1?'':'s')
}
async function start(index,gpu,signal,update){
 const m=models[index],key=m.label+'/'+gpu
 if(loaded===key)return
 update('Opening '+m.label+'…')
 if(!direct){
  try{threads=await call('load',{index,gpu},signal,update);loaded=key;return}
  catch(e){
   drop();signal.throwIfAborted()
   if(/missing|incomplete|download|wrong model size|storage|allocat|memory|fetch|network/i.test(e.message)||gpu&&!/fallback needed/i.test(e.message))throw e
   direct=true;update('Switching to compatible inference…')
  }
 }
 await local.unload()
 let n=-1
 const blob=await local.obtain(m,x=>{let pct=Math.floor(x*100);if(pct!==n){n=pct;update('Loading '+m.label+' · '+pct+'%')}},signal)
 signal.throwIfAborted();threads=await local.boot(blob,m.label,gpu);loaded=key
}
export async function generate({signal,update,...input}){
 try{
   if(direct)return await local.generate({...input,signal,update})
   return await call('generate',input,signal,update)
 }catch(e){
   if(!signal.aborted&&/worker|unreachable|memory|JSON|allocat|unterminated|invalid state|interrupted/i.test(e.message)){
     if(loaded.endsWith('/true'))failedGPU.add(models.findIndex(m=>loaded===m.label+'/true'))
     await release()
   }
   throw e
 }
}
