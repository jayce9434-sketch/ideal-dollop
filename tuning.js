export const levels=[['Low',1],['Medium',2],['High',3.5],['Extreme',5.5],['Ultra',8]]
export const speeds=[['Slow',.5,3.5],['Normal',1,1],['Fast',2,.75]]
export const modes=['Chat','Code','Mesh','Learn','Creation']
export const voices=['Studio buddy','Direct','Teacher','Senior developer','Creative']
export const defaults={model:0,level:2,speed:1,persona:0,voice:'',mode:'Code',web:true,gpu:'auto',codeStyle:'auto'}
export function normalize(v){
 let p={...defaults,...v}
 for(const k of ['model','level','speed','persona'])if(!Number.isInteger(p[k])||p[k]<0||p[k]>(k==='speed'?2:4))p[k]=defaults[k]
 if(!['auto','compact','expanded'].includes(p.codeStyle))p.codeStyle='auto'
 if(!modes.includes(p.mode))p.mode='Code'
 if(![true,false,'auto'].includes(p.gpu))p.gpu='auto'
 p.voice=String(p.voice||'').slice(0,900)
 return p
}
export function tune(p,w){
 let i=p.level,f=p.speed===2,s=p.speed===0,b=s?1:f?-1:0
 return {codeStyle:p.codeStyle,fast:f,score:Math.round(w*levels[i][1]*speeds[p.speed][2]*1000)/1000,
 maxTokens:Math.floor([640,1024,1536,2400,3600][i]*(f?.65:s?1.45:1)),
 depth:Math.max(1,Math.min(5,i+1+b)),deep:s||i>=3,review:s||(!f&&i>=3),
 detail:Math.max(0,Math.min(2,(i===0?0:i>=3?2:1)+b)),temperature:s?.07:f?.22:.12,
 repairs:f?0:Math.min(2,Math.ceil(i/2)+b),pairs:Math.max(1,[1,2,4,5,7][i]+b),
 instruction:['Friendly and casual. Keep focused.','Be direct and brief.','Teach with small steps.','Check edge cases and optimize carefully.','Try original, visually polished solutions.'][p.persona]+' '+p.voice+' '+(s||i>=3?'Review every requirement and edge case carefully.':'')}
}
