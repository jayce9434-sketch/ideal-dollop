import {groupName,stamp,matches} from './sculpt.js'
import * as T from './graphics.js'
import {geometry} from './geometry.js'
export function viewport(canvas){
  let lost=false,renderer,camera,scene,orbit,asset,wire=false,requested=false
  try{
    renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:true})
    renderer.setPixelRatio(Math.min(navigator.maxTouchPoints?1.35:1.8,devicePixelRatio))
    canvas.addEventListener('webglcontextlost',e=>{
      e.preventDefault();lost=true
      const status=canvas.parentElement.querySelector('.gpuError')
      status.textContent='3D paused. Your project is still open. You can return to chat.'
      status.hidden=false
    })
    canvas.addEventListener('webglcontextrestored',()=>{
      lost=false;canvas.parentElement.querySelector('.gpuError').hidden=true;resize();frame()
    })
    renderer.toneMapping=T.ACESFilmicToneMapping
    renderer.toneMappingExposure=.79
    scene=new T.Scene()
    const pm=new T.PMREMGenerator(renderer),room=new T.RoomEnvironment()
    scene.environment=pm.fromScene(room,.04).texture
    pm.dispose();room.dispose();scene.environmentIntensity=.56
    scene.add(new T.HemisphereLight(0xdbfaff,0x9fa0bc,1.14))
    function light(rgb,x,y,z,p) {
      const l=new T.DirectionalLight(rgb,p)
      l.position.set(x,y,z);scene.add(l)
    }
    light(0xffffff,4,7,5,2.1);light(0x73ffd8,-5,4,-5,3);light(0x9ac7ff,-4,1,4,.81)
    camera=new T.PerspectiveCamera(33,1,.005,300)
    orbit=new T.OrbitControls(camera,canvas)
    orbit.enablePan=false;orbit.addEventListener('change',frame)
    new ResizeObserver(resize).observe(canvas)
  }catch(err){
    renderer=null;camera=null;canvas.hidden=true
    canvas.parentElement.querySelector('.gpuError').hidden=false
  }
  let scale=1
  function frame(){
    if(requested||!renderer)return
    requested=true
    requestAnimationFrame(()=>{requested=false;if(!lost&&renderer&&canvas.clientWidth)renderer.render(scene,camera)})
  }
  function resize(){
    if(lost||!renderer||!canvas.clientWidth||!canvas.clientHeight)return
    const aspect=canvas.clientWidth/canvas.clientHeight
    renderer.setSize(canvas.clientWidth,canvas.clientHeight,false)
    camera.aspect=aspect;camera.updateProjectionMatrix()
    if(asset)reset()
    frame()
  }
  function reset(){
    if(!renderer||!asset)return
    const s=asset.size,target=new T.Vector3(0,s.y*.5,0)
    const direction=new T.Vector3(.74,.83,1.08).normalize()
    const dist=Math.max((s.x*.79+s.z*.615)/camera.aspect,(s.y*.895+.34*s.x+.35*s.z))*1.93
    orbit.target.copy(target);camera.position.copy(target).addScaledVector(direction,dist)
    orbit.minDistance=dist*.25;orbit.maxDistance=dist*4
    orbit.update();frame()
  }
  function update(spec,keep=false){
    scale=spec.scale;const next=geometry(spec)
    if(asset){
      scene?.remove(asset.group)
      for(const m of asset.group.children){m.geometry.dispose();for(const x of Object.values(m.material))if(x?.isTexture)x.dispose();m.material.dispose()}
    }
    asset=next;asset.group.name='KodeAI'
    scene?.add(asset.group)
    if(!keep)reset()
    mode(wire);frame()
    return asset.count
  }
  function mode(w){wire=w;for(const m of asset.group.children)m.material.wireframe=w;frame()}
  async function glb(){
    const data=await new T.GLTFExporter().parseAsync(asset.group,{binary:true,onlyVisible:false})
    return new Blob([data],{type:'model/gltf-binary'})
  }
  function photo(){
    if(lost||!renderer)throw Error("3D preview unavailable")
    renderer.render(scene,camera)
    return new Promise(resolve=>canvas.toBlob(resolve,'image/png'))
  }
  function parts(){
    const names=asset.group.children.map(groupName).map(k=>k.replace(/^(Left|Right)(?=Horns|Legs|Palps|Antennae|Eyes)/,''))
    return ['All',...new Set(names)]
  }
  function listen(settings,commit){
    const ray=new T.Raycaster()
    let active,pt,prev,ptr,last
    function apply(e){
      const rect=canvas.getBoundingClientRect()
      ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera)
      const hit=ray.intersectObjects(asset.group.children.filter(m=>matches(m,active.part)),false)[0]
      if(!hit)return
      let point=hit.point.clone().divideScalar(scale),normal=hit.face.normal
      if(active.tool==='Grab'){
        const diff=prev?point.clone().sub(prev):new T.Vector3()
        prev=point.clone()
        if(diff.length()<.001)return
        normal=diff.clampLength(0,.2)
      }
      let data={p:point.toArray(),n:normal.toArray()}
      active.stamps.push(data);stamp(asset.group,active,data,scale);frame()
    }
    canvas.addEventListener('pointerdown',e=>{
      if(!camera)return
      if(active){e.stopImmediatePropagation();return}
      active=settings();if(!active)return
      e.stopImmediatePropagation();e.preventDefault();ptr=e.pointerId;canvas.setPointerCapture(ptr)
      last=performance.now();prev=null;apply(e)
    },true)
    canvas.addEventListener('pointermove',e=>{
      if(!active||ptr!==e.pointerId)return
      e.stopImmediatePropagation()
      if(performance.now()-last<(active.tool==='Smooth'?100:32)||active.stamps.length>=80)return
      last=performance.now();apply(e)
    },true)
    for(const event of ['pointerup','pointercancel','lostpointercapture'])canvas.addEventListener(event,e=>{
      if(!active||ptr!==e.pointerId)return
      e.stopImmediatePropagation();const op=active;active=null
      if(op.stamps.length)commit(op)
    },true)
  }

  return {update,reset,resize,mode,glb,photo,parts,listen}
}
