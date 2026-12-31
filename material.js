export function grain(kind,q=''){
 const canvas=document.createElement('canvas'),n=canvas.width=canvas.height=/1k|1024/i.test(q)?1024:512
 const c=canvas.getContext('2d'),d=c.createImageData(n,n)
 let seed=17
 const rnd=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
 const grids=[4,16,64,128].map(s=>Float32Array.from({length:s*s},rnd))
 const noise=(i,x,y)=>{
   const a=grids[i],s=Math.sqrt(a.length)
   x=(x+5)*s;y=(y+5)*s
   const j=Math.floor(x),k=Math.floor(y),tx=x-j,ty=y-k,g=(u,v)=>a[(k+v)%s*s+(j+u)%s]
   return (1-ty)*(g(0,0)*(1-tx)+g(1,0)*tx)+ty*(g(0,1)*(1-tx)+g(1,1)*tx)
 }
 c.fillStyle=q.match(/#[a-f0-9]{6}|\b(?:blue|brown|red|orange|white|green|black|purple|gray|yellow)\b/i)?.[0]||({wood:'#ce9056',metal:'#8d9eac',stone:'#968b83'})[kind]
 const base=c.fillStyle.match(/[a-f0-9]{2}/gi).map(x=>parseInt(x,16))
 for(let i=0;i<n*n;i++){
  const u=i%n/n,v=Math.floor(i/n)/n,a=noise(0,u,v),b=noise(1,u,v),t=noise(2,u,v),warp=v+a*.05+b*.012+t*.003
  let light=.84+.15*rnd()
  if(kind==='wood'){const r=Math.sin(6.283185*(warp*48+a));light+=.103*r+.19*(noise(1,u,warp*7)-.5)+.23*(a-.5)-(r>.96?.16:0)}
  else if(kind==='metal'){light+=.09*Math.sin(v*628.32)+.11*Math.sin(6.283*(u+v));if(Math.min(u%.5,v%.5)<.008)light*=.44}
  else light+=.55*(a-.5)+.46*(b-.5)+.28*(t-.5)+.17*(noise(3,u,v)-.5)-(Math.abs(a+.22*b-.58)<.015?.32:0)
  for(let j=0;j<3;j++)d.data[i*4+j]=light*base[j]
  d.data[i*4+3]=255
 }
 c.putImageData(d,0,0);return canvas
}
