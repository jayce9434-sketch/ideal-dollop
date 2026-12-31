import * as T from './graphics.js'
const V=(...v)=>new T.Vector3(...v),pi=Math.PI
// Closed loft construction, with smooth normals across the longitudinal seam.
function surface(rows,cols,sample){
 const xyz=[],uv=[],idx=[]
 for(let i=0;i<=rows;i++)for(let j=0;j<cols;j++){
  xyz.push(...sample(i/rows,j*2*pi/cols));uv.push(j/cols,i/rows)
  if(i<rows){
   const a=i*cols+j,b=i*cols+(j+1)%cols
   idx.push(a,b,a+cols,b,b+cols,a+cols)
  }
 }
 for(let end of [0,rows]){
  const at=end*cols,center=V()
  for(let i=0;i<cols;i++)center.add(V(...xyz.slice((at+i)*3,(at+i+1)*3)))
  const p=xyz.length/3;xyz.push(...center.divideScalar(cols).toArray());uv.push(.5,.5)
  for(let j=0;j<cols;j++){let a=at+j,b=at+(j+1)%cols;idx.push(p,end?a:b,end?b:a)}
 }
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 g.setIndex(idx);g.computeVertexNormals();return g
}
export function sweep(pts,radii,detail=1,flat=1){
 const n=Math.max(7,(pts.length-1)*[3,5,8][detail]),m=[7,10,14][detail]
 const curve=new T.CatmullRomCurve3(pts.map(a=>V(...a))),frames=curve.computeFrenetFrames(n,false),positions=curve.getSpacedPoints(n)
 return surface(n,m,(u,a)=>{
  let i=Math.round(u*n),p=u*(radii.length-1),k=Math.min(Math.floor(p),radii.length-2),f=p-k
  const r=radii[k]+(radii[k+1]-radii[k])*(f*f*(3-2*f))
  return positions[i].clone().addScaledVector(frames.normals[i],r*Math.cos(a)).addScaledVector(frames.binormals[i],flat*r*Math.sin(a)).toArray()
 })
}
export function insect(spec,{part,set,oval}){
 const d=spec.detail,form=spec.form||{},shell=spec.color,dark=spec.accent,black='#1f1615',tip='#110e13'
 const add=(g,c,fx='chitin')=>part(g,c,[0,0,0],undefined,fx)
 const tube=(c,p,r,flat=1,q=d)=>add(sweep(p,r,q,flat),c)
 function body(name,col,z0,z1,y,w,h,profile,power,taper=0){
   set(name)
   const root=x=>Math.sign(x)*Math.abs(x)**power
   add(surface([18,30,44][d],[24,48,68][d],(u,a)=>{
    const t=2*u-1,f=Math.max(.0001,1-Math.abs(t)**profile)**.42
    return [w*f*root(Math.cos(a))*(1+t*taper),y+h*f*root(Math.sin(a))-.052*t*t,z0+u*(z1-z0)]
   }),col)
 }
 body('Abdomen',black,-2.27,.22,.79,.946,.495,2.5,.84,.085)
 body('Thorax',dark,-.12,.98,.957,.99,.503,3.6,.73,-.067)
 body('Head',dark,.81,1.86,.96,.837,.42,3.45,.66,.11)
 body('Face',black,1.54,1.94,.863,.714,.218,2.8,.78)
 const splay=form.splay||1,eye=form.eye||1,jaw=form.jaw||1
 for(const sign of [-1,1]){
  const side=sign<0?'Left':'Right'
  const path=a=>a.map(([x,y,z])=>[sign*x,y,z])
  const draw=(c,a,r,f=1,q=d)=>tube(c,path(a),r,f,q)
  set('Carapace')
  const ribs=form.ribs||11
  add(surface([26,42,57][d],[46,82,126][d],(u,a)=>{
    const t=2*u-1,r=Math.max(.0002,1-Math.abs(t)**(t>0?5:2))**.45
    const sx=sign*Math.cos(a),x=(sx+1)*.5
    const width=1.025*r*(1+.055*t)
    const up=Math.max(0,Math.sin(a))
    const ripple=(.009*Math.cos(x*ribs*2*pi)+.0025*Math.sin(x*ribs*4*pi))*(Math.sin(13*u)+3)*.29
    const y=.906+.615*r*Math.pow(Math.max(.00001,1-x*x),.5)*Math.pow(up,.154)+ripple*r*up-.066*t*t
    return [sign*(.009+width*x),Math.sin(a)>0?y:.886+Math.sin(a)*.165*r-.06*t*t,-2.32+2.29*u]
  }),shell,'wing')
  draw('#572411',[[.012,.865,-2.31],[.014,1.297,-1.99],[.014,1.485,-1.52],[.014,1.524,-1.17],[.014,1.47,-.55],[.01,1.31,-.16]],[.005,.01,.012,.012,.012,.008],1,0)
  set(side+'Eyes')
  oval(black,[.822*sign,1.081,1.479],[.202*eye,.223*eye,.26*eye],[0,-sign*.28,0],'chitin',24)
  oval('#080911',[.867*sign,1.123,1.539],[.185*eye,.203*eye,.211*eye],undefined,'eye',32)
  oval('#d9ece9',[sign*(.867+.09*eye),1.123+.133*eye,1.539+.125*eye],[.027,.026,.026],undefined,'eye',10)
  set(side+'Horns')
  const mand=(a,r)=>draw('#54291c',a.map(([x,y,z])=>[x,y,1.67+(z-1.67)*jaw]),r,.74)
  mand([[.545,.92,1.584],[.681,.963,1.968],[.78,.934,2.394],[.715,.912,2.801],[.537,.973,3.079],[.32,1.122,3.275],[.128,1.303,3.34]],[.193,.188,.146,.121,.087,.052,.003])
  mand([[.747,.944,2.167],[.579,.969,2.286],[.366,1.086,2.427],[.251,1.193,2.429]],[.11,.111,.055,.004])
  mand([[.522,.988,3.072],[.328,1.059,3.079],[.162,1.165,3.028]],[.076,.051,.003])
  for(let i=0;i<4;i++)mand([[.746-i*.019,.934,2.47+i*.108],[.585-i*.023,.965,2.546+i*.092]],[.055,.003])
  set(side+'Antennae')
  draw(black,[[.65,.951,1.615],[.98,.92,1.844],[1.38,.918,2.075],[1.559,1.017,2.378],[1.558,1.131,2.575]],[.059,.046,.033,.029,.041])
  for(let i=0;i<5;i++)draw(black,[[1.54,1.111+i*.023,2.523+i*.044],[1.594+i*.021,1.17+i*.034,2.621+i*.047],[1.677+i*.012,1.213+i*.042,2.67+i*.045]],[.027,.049,.008],.6,0)
  set(side+'Palps')
  draw(black,[[.23,.82,1.77],[.302,.79,1.929],[.28,.735,2.076],[.155,.78,2.198]],[.077,.054,.032,.015])
  set(side+'Legs')
  const legs=[[[.61,.686,.73],[1.46,1.042,1.352],[1.817,.252,2.18],[1.96,.047,2.659]],[[.61,.666,.335],[1.72,1.012,.207],[2.228,.246,-.092],[2.69,.048,-.232]],[[.68,.633,-.39],[1.458,.978,-.956],[1.828,.234,-1.927],[2.069,.048,-2.533]]]
  for(let i=0;i<3;i++){
    const [a,b,c,e]=legs[i].map(([x,y,z],j)=>[j?x*splay:x,y,z])
    const mix=(a,b,t,h=0)=>a.map((v,j)=>v+(b[j]-v)*t+(j===1?h:0))
    draw(dark,[a,mix(a,b,.3,.03),mix(a,b,.62,.051),b],[.107,.168,.143,.089],.78)
    draw(black,[mix(a,b,.945),b,mix(b,c,.24),mix(b,c,.72),c],[.08,.113,.075,.096,.079],.82)
    for(let k=0;k<4;k++){
      const v=mix(b,c,.54+k*.128)
      draw(black,[v,[v[0]+.121,v[1]-.04,v[2]+(1-i)*.15]],[.046,.002],.65,0)
    }
    for(let k=0;k<5;k++)draw(black,[mix(c,e,k/5,-.058*Math.sin(pi*k/5)),mix(c,e,(k+.54)/5,-.055*Math.sin(pi*(k+.54)/5)),mix(c,e,(k+1)/5,-.058*Math.sin(pi*(k+1)/5))],[.04,.056,.035],.83,0)
    for(let k of [-1,1])draw(tip,[e,[e[0]+.065+k*.043,.075,e[2]+(1-i)*.084+k*.024],[e[0]+.103+k*.036,.006,e[2]+(1-i)*.13+k*.055]],[.03,.022,.001],1,0)
  }
 }
}
