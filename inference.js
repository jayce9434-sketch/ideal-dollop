// The model and its tokenizer live away from the UI. Fall back to the
// engine's own worker on browsers that cannot create nested workers.
import * as local from './ai.js'
export const models=local.models
export let threads=1
let worker,loaded='',direct=false
function drop(){worker?.terminate();worker=null;loaded=''}
function call(op,input,signal,update){
 signal.throwIfAborted()
 return new Promise((resolve,reject)=>{
  worker??=new Worker('./infer-worker.js',{type:'module'})
  const finish=(e,r)=>{
    signal.removeEventListener('abort',cancel)
    if(worker){worker.onmessage=null;worker.onerror=null}
    if(e)reject(e)
    else resolve(r)
  }
  const cancel=()=>{drop();finish(new DOMException('Stopped','AbortError'))}
  signal.addEventListener('abort',cancel,{once:true})
  worker.onmessage=({data:m})=>{
   if(m.progress!==undefined){update(m.progress);return}
   finish(m.error?Error(m.error):null,m.result)
  }
  worker.onerror=e=>{e.preventDefault();finish(Error(e.message||'Model worker failed'))}
  worker.postMessage({op,input})
 })
}
export async function load(index,gpu,signal,update){
 const m=models[index],key=m.label+'/'+gpu
 if(loaded===key)return
 update('Opening '+m.label+'…')
 if(!direct){
  try{threads=await call('load',{index,gpu},signal,update);loaded=key;return}
  catch(e){
   drop();signal.throwIfAborted()
   if(gpu||/missing|incomplete|download failed|wrong model size/i.test(e.message))throw e
   direct=true;update('Switching to compatible inference…')
  }
 }
 await local.unload()
 let n=-1
 const blob=await local.obtain(m,x=>{let pct=Math.floor(x*100);if(pct!==n){n=pct;update('Loading '+m.label+' · '+pct+'%')}},signal)
 signal.throwIfAborted();threads=await local.boot(blob,m.label,gpu);loaded=key
}
export async function generate({signal,update,...input}){
 if(direct)return local.generate({...input,signal,update})
 return call('generate',input,signal,update)
}
