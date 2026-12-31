import * as ai from './ai.js'
const signal=new AbortController().signal
self.onmessage=async({data:{op,input}})=>{
 let last=0
 function update(text){
  let t=performance.now()
  if(t-last<255)return
  last=t
  postMessage({progress:text})
 }
 try{
  if(op==='load'){
   if(typeof Worker==='undefined')throw Error('Fallback needed')
   const m=ai.models[input.index]
   await ai.unload()
   let n=-1
   const blob=await ai.obtain(m,value=>{
    const pct=Math.floor(value*100)
    if(pct!==n){n=pct;update('Loading '+m.label+' · '+pct+'% of '+m.size)}
   },signal)
   postMessage({progress:'Starting '+m.label+' on this device…'})
   const threads=await ai.boot(blob,m.label,input.gpu)
   postMessage({result:threads})
  }else{
   const r=await ai.generate({...input,signal,update})
   postMessage({result:r})
  }
 }catch(e){postMessage({error:String(e.message||e).slice(0,450)})}
}
