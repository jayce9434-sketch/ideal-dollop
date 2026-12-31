import {audit} from './research.js'
import {api} from './index-data.js'
function knownMethod(type,name){
  while(Object.hasOwn(api,type)){
    if(api[type][1].includes(name))return true
    type=api[type][0]
  }
  return false
}
export function check(file,execute=false) {
  const {source,name}=file, warnings=[]
  if(!source.trim())return Promise.resolve({ok:false,message:'Add some Luau first.',warnings})
  if(/\.server\./.test(name)&&/\bLocalPlayer\b/.test(source))warnings.push('LocalPlayer needs a LocalScript on the client.')
  if(/:FireServer\s*\(/.test(source)&&(/\.server\./.test(name)||/ProximityPrompt/.test(source)&&!source.includes('LocalPlayer')))warnings.push('FireServer requires a client. For a server-side prompt, connect Triggered directly to the action.')
  if(/\.client\./.test(name)&&/DataStoreService|:FireClient\(|OnServerEvent/.test(source))warnings.push('Move server-only calls to a server Script.')
  if(/OnServerEvent/.test(source))warnings.push('Check remote arguments, ownership and rate limits on the server.')
  if(/\bwhile\s+true\s+do/.test(source)&&!/(wait\s*\(|:Wait\()/.test(source))warnings.push('Check for a loop with no yield.')
  if(/loadstring\(|require\(\d+/.test(source))warnings.push('Review external code before running it in Studio.')
  if(/\.MouseButton1Click/.test(source))warnings.push('Consider Activated for touch and gamepad.')
  const request=typeof file.request==='string'?file.request:''
  const logic=source.replace(/--[^\n]*/g,'').replace(/"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*'/g,'')
  for(const m of logic.matchAll(/(?:\bgame\.Workspace|\bworkspace):([A-Za-z_]\w*)\s*\(/g)){
    if(!knownMethod('Workspace',m[1]))warnings.push('Request review: '+m[1]+' is not a known Workspace method. Use script.Parent for the containing part or WaitForChild for a named object.')
  }
  for(const m of logic.matchAll(/\.Touched\s*:\s*Connect\s*\(\s*function\s*\(\s*(\w+)\s*\)/g)){
    const handler=logic.slice(m.index,m.index+1400).split(/\n\s*end\s*\)/)[0]
    if(new RegExp('\\b'+m[1]+'\\.Player\\b').test(handler))warnings.push('Request review: Touched supplies a BasePart. Resolve a player from the character with Players:GetPlayerFromCharacter.')
  }
  if(/\.Touched\s*:/.test(logic)&&/\b(?:debounce|cooldown)\b/i.test(request)&&/\n[ \t]+local[ \t]+(?:debounce|busy)\s*=\s*false\b/i.test(logic))
    warnings.push('Request review: check the debounce scope. A guard reset inside every callback cannot block simultaneous touches.')
  for(const cmd of ['print','assert']){
    const wanted=cmd==='print'?/\bprint(?:s|ing)?\b/i:/\bassert(?:ions?)?\b/i
    if(wanted.test(request)&&!new RegExp('(?:no|without|remove|never|do not|don.t)\\s+(?:a |any )?'+cmd,'i').test(request)&&!new RegExp('\\b'+cmd+'\\s*\\(').test(logic))warnings.push('Request review: no '+cmd+'(...) call detected in this file.')
  }
  if(!/\b(?:no|without|remove|delete)\b/i.test(request)){
    for(const [want,need,what] of [
     [/proximity\s?prompt/i,/\.Triggered\s*:(?:Connect|Once|Wait)\s*\(|\.PromptTriggered\s*:/,'ProximityPrompt trigger handling'],
     [/tweenservice/i,/\bTweenService\b|:Create\s*\(/,'TweenService'],
     [/\b(?:when|on) (?:the )?(?:player )?touch(?:ed|es)?\b/i,/\.Touched\s*:/,'a touch connection'],
     [/\bremoteevent\b/i,/\b(?:FireClient|FireServer|FireAllClients|OnClientEvent|OnServerEvent)\b/,'a RemoteEvent call']
    ])if(want.test(request)&&!need.test(logic))warnings.push('Request review: check for '+what+' in the executable code.')
  }
  const functions=Array.from(logic.matchAll(/\bfunction\s+([\w.:]+)\s*\(/g),m=>m[1])
  if(new Set(functions).size!==functions.length)warnings.push('A function name appears more than once. Check for duplicates.')
  warnings.push(...audit(source,file.deep))
  const test=execute?source:''
  return new Promise(resolve=>{
    const w=new Worker('./runner.js',{type:'module'})
    function end(result){clearTimeout(timer);w.terminate();resolve({...result,warnings})}
    const timer=setTimeout(()=>end({ok:false,message:'Test stopped after 8 seconds. Check loops and browser resources.'}),8000)
    w.onmessage=({data})=>end({...data,ran:!!test})
    w.onerror=e=>end({ok:false,message:e.message||'Could not load the local Luau compiler.'})
    w.postMessage({source,test})
  })
}
