import {mud,coast,depth,lakeCenter,tunnel,bridge} from './maps.mjs'
import {ocean,ford} from './water.js'
import {weather} from './weather.js'
import {circuit,lap,endless,routeSeed} from './course.mjs'
import {serviceBay} from './service-bay.js'
import * as T from 'three'
import {HDRLoader} from 'three/addons/loaders/HDRLoader.js'
import {Reflector} from 'three/addons/objects/Reflector.js'
import url from './winter.hdr?url&inline'
import {jumps,section} from './road-profile.mjs'
import {heading,grade,surface,clamp,setSurfaceMode} from './physics.mjs'
import {powder,normalMap,summerGround} from './snow.js'
import {makePost} from './post.js'
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.16,1500)
const renderer=new T.WebGLRenderer({powerPreference:'high-performance'})
document.body.append(renderer.domElement)
renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
const post=makePost(renderer,scene,cam)
export const overlay=post.layer
// Draw nearby opaque surfaces first. Preserve explicit render order and batch
// by material inside depth bands to avoid excessive shader state changes.
function band(z){return z<.984?0:z<.996?1:z<.9985?2:3}
renderer.setOpaqueSort((a,b)=>a.groupOrder-b.groupOrder||a.renderOrder-b.renderOrder||
 band(a.z)-band(b.z)||a.material.id-b.material.id||a.z-b.z||a.id-b.id)
// Fixed rendering budgets so different runs can be compared at the same size.
const presets={
 Low:    {scale:.66,cap:1024,range:136,near:0, mid:45, shadow:0,   hz:0, lake:224,lakeHz:12,probe:1.2, flakes:420, samples:0,ao:0,blur:false},
 Medium: {scale:.85,cap:1440,range:178,near:18,mid:65, shadow:768, hz:25,lake:336,lakeHz:22,probe:.54, flakes:1050,samples:0,ao:3,blur:false},
 High:   {scale:1,  cap:1920,range:220,near:31,mid:84, shadow:1024,hz:42,lake:464,lakeHz:35,probe:.22, flakes:1750,samples:2,ao:6,blur:true},
 Ultra:  {scale:1.2,cap:2880,range:300,near:65,mid:140,shadow:2048,hz:60,lake:832,lakeHz:60,probe:.115,flakes:2100,samples:4,ao:9,blur:true}
}
export const presetNames=Object.keys(presets)
let quality=presets.High,ratio=1
export function resolutionRatio(value){
 if(value===ratio)return
 ratio=value
 resize()
}
function resize(){
 cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()
 const scale=Math.min(devicePixelRatio*quality.scale,quality.cap/innerWidth,quality.cap*.8/innerHeight)
 renderer.setDrawingBufferSize(innerWidth,innerHeight,scale*ratio)
 renderer.domElement.style.width=innerWidth+'px'
 renderer.domElement.style.height=innerHeight+'px'
 post.resize(quality)
}
onresize=resize
export function setGraphics(name){
 quality=presets[name]||presets.High;ratio=1
 const size=quality.shadow
 renderer.shadowMap.enabled=sun.castShadow=!!size
 if(sun.shadow.mapSize.x!==size){
  sun.shadow.map?.dispose();sun.shadow.map=null
  sun.shadow.mapSize.set(size||512,size||512)
 }
 shadowTime=1;lastLake=-1;previousHDR=null
 lake.getRenderTarget().setSize(quality.lake,Math.round(quality.lake*.59))
 snow.geometry.setDrawRange(0,quality.flakes)
 scene.fog.density=.00314*Math.max(1,220/quality.range)
 resize()
}
scene.fog=new T.FogExp2(circuit?0xffb58a:0xb2cde4,.00314)
scene.background=new T.Color(0xc8dffd)
new HDRLoader().load(url,t=>{
 t.mapping=T.EquirectangularReflectionMapping
 scene.background=scene.environment=t;scene.backgroundIntensity=circuit?.49:.88;scene.environmentIntensity=.42
})
const skyLight=new T.HemisphereLight(0xd0e6ff,0x8796ae,.78)
scene.add(skyLight)
const sun=new T.DirectionalLight(circuit?0xffb17a:0xffe4c7,2.3)
sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
Object.assign(sun.shadow.camera,{left:-37,right:37,bottom:-37,top:37,near:1,far:195})
sun.shadow.camera.updateProjectionMatrix()
sun.shadow.camera.layers.enable(1)
sun.shadow.normalBias=.029;sun.shadow.bias=-.00014;sun.shadow.radius=3
scene.add(sun,sun.target)
let seed=routeSeed?1+(routeSeed>>>0)%2147483646:217
export const rand=()=> (seed=seed*16807%2147483647)/2147483647
const {sin,cos}=Math
export const V=(...a)=>new T.Vector3(...a)
const line=[V(0,0,0)]
if(!endless)for(let i=0;i<2520;i++){
 const a=heading(i-29.5)
 line.push(line[i].clone().add(V(sin(a),-grade(i-29.5),-cos(a))))
}
// Integrate one-metre samples lazily. A rolling buffer allows instant
// rewinds to the latest checkpoint without keeping every previous metre.
const samples=endless?Array.from({length:4096},()=>V()):null
let low=0,high=0,originVersion=0
function sample(m){
 if(m<low-4096||m>high+4096){
  low=high=m
  samples[m&4095].set(0,0,0)
  originVersion++
 }
 while(m>high){
  const h=high+.5,a=heading(h)
  const prev=samples[high&4095]
  samples[++high&4095].set(prev.x+sin(a),prev.y-grade(h),prev.z-cos(a))
  low=Math.max(low,high-4095)
 }
 while(m<low){
  const h=low-.5,a=heading(h)
  const prev=samples[low&4095]
  samples[--low&4095].set(prev.x-sin(a),prev.y+grade(h),prev.z+cos(a))
  high=Math.min(high,low+4095)
 }
 return samples[m&4095]
}
export function point(s,x=0,h=0){
 if(endless){
  const i=Math.floor(s),a=heading(s)
  const p=sample(i).clone()
  if(s!==i)p.lerp(sample(i+1),s-i)
  return p.add(V(x*cos(a),h,x*sin(a)))
 }
 s=circuit?((s%lap)+lap)%lap:clamp(s,-30,2488)
 const i=Math.floor(s)+30,a=heading(s)
 return line[i].clone().lerp(line[i+1],s-Math.floor(s)).add(V(x*cos(a),h,x*sin(a)))
}
function mesh(g,m){
 const o=new T.Mesh(g,m);o.receiveShadow=true;scene.add(o);return o
}
function geom(p,uv,idx){
 const g=new T.BufferGeometry()
 g.setAttribute('position',new T.Float32BufferAttribute(p,3))
 if(uv)g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
 if(idx)g.setIndex(idx)
 g.computeVertexNormals();return g
}
const lens=new T.BoxGeometry(),cube=new T.BoxGeometry(),obj=new T.Object3D(),rock=new T.DodecahedronGeometry(1,0)
const chunks=new Map()
let localOrigin=V()
function add(g,c,p,x,y,z,a=0,tilt=0){
 const key=endless?0:Math.floor(p.z/35)+(circuit?':'+Math.floor(p.x/55):'')
 if(!chunks.has(key))chunks.set(key,new Map())
 const batch=chunks.get(key)
 if(!batch.has(g))batch.set(g,[])
 obj.position.copy(p).sub(localOrigin);obj.scale.set(x,y,z);obj.rotation.set(tilt,-a,0,'YXZ');obj.updateMatrix()
 batch.get(g).push([obj.matrix.clone(),new T.Color(c)])
}
// Ragged, overlapping boughs, dark below with upper faces carrying snow.
function spruce(levels=12,branches=8){
 const p=[],col=[]
 function tri(a,b,c,t){p.push(...a,...b,...c);for(let j=0;j<3;j++)col.push(t*.85,t*.95,t)}
 for(let h=0;h<levels;h++){
 const y=.18+h*.792/levels,r=(1-y)*.227+.012
 for(let j=0;j<branches;j++){
 const a=j*6.283185/branches+h*2.41+rand()*.23,w=r*(.68+.52*rand())
 const tip=[sin(a)*w,y-.063-rand()*.049,cos(a)*w]
 const l=[sin(a-.52)*w*.55,y,cos(a-.52)*w*.55],b=[sin(a+.52)*w*.55,y,cos(a+.52)*w*.55]
 const top=[0,Math.min(1,y+.157),0],shade=(.37+rand()*.57)*(.5+y*.52)
 tri(l,top,tip,shade);tri(tip,top,b,shade*.92)
 const mid=[0,y-.045,0]
 tri(l,tip,mid,.047);tri(mid,tip,b,.054)
 }
 }
 const g=geom(p);g.setAttribute('color',new T.Float32BufferAttribute(col,3));return g
}
const pine=spruce()
const terrain=[]
const road=powder(),ice=powder(true),bank=powder(false,true)
const lakeY=endless?0:point(1004).y-2.2
function shore(s){return circuit||endless||mud||coast?0: clamp(Math.min((s-735)/48,(1050-s)/57),0,1)}
function rise(s,x){
 const r=Math.abs(x)
 if(r<=5.4)return 0
 if(mud){
  const span=T.MathUtils.smoothstep(r-5.4,0,5)
  if(bridge(s))return -Math.min(4,(r-5.4)*2)
  const z=Math.abs(s-lakeCenter(s))
  if(z<68){
   const inlet=-Math.min(1.7,(r-5.4)*.32)
   const edge=T.MathUtils.smoothstep(r+3*sin(s*.21),31,43)
   return T.MathUtils.lerp(inlet,.23+span*(1.25+1.85*edge),Math.max(edge,T.MathUtils.smoothstep(z,55,60)))
  }
 }
 if(coast&&x<0){
  if(tunnel(s))return Math.min(10,(r-5.4)*1.86)*T.MathUtils.smoothstep(r,5.4,13)
  return r<7?.15*(r-5.4):.24-(r-7)*(1.05+.22*sin(.046*s))
 }
 if(coast&&x>7)return .4+(r-7)*(.56+.25*sin(.04*s))
 if(circuit)s=(s%lap+lap)%lap
 const hill=.45+.18*sin(s*.45+x)+.076*cos(s*1.46)
 const height=r<7?hill*(r-5.4)/1.6:hill+(r-7)*(.16+.105*sin(s*.062+x*.09)+.065*cos(s*.113))
 if(!mud&&!coast&&!endless&&x<0&&r>7)return T.MathUtils.lerp(height,lakeY-point(s).y-2,shore(s)*clamp((r-7)/10,0,1))
 if(endless&&r>7)return height+(r-7)*(.32*region(s,2)-.21*region(s,1)-.11*region(s,3))
 return height
}
let summer,dryStage=false
function buildRoad(start,endRoad){
 while(start<endRoad){
 let end=Math.min(start+40,endRoad)
 if(mud)for(let i=start+1;i<end;i++){
  if(bridge(i)!==bridge(start)){end=i;break}
 }
 if(!endless)for(const split of [788,990])if(split>start)end=Math.min(split,end)
 for(let kind of [-1,0,1]){
 const p=[],uv=[],idx=[]
 const row=kind? [5.4,5.9,6.45,7,8,10,13,17,24,34,52].map(x=>kind*x):[-5.4,-4,-3,-2,-1,0,1,2,3,4,5.4]
 for(let s=start;s<=end;s++){
 for(let j=0;j<row.length;j++){
 const x=row[j],i=p.length/3
 p.push(...point(s,x,rise(s,x)).sub(localOrigin));uv.push(kind?x/17+sin(s*.31)*.022:.5+x/12,s/12)
 if(s<end&&j<row.length-1){
 const k=i+row.length
 if(kind===-1)idx.push(i,k,i+1,i+1,k,k+1)
 else idx.push(i,i+1,k,i+1,k+1,k)
 }
 }
 }
 const tile=mesh(geom(p,uv,idx),kind?bank:surface(start)==='ice'?ice:road)
 tile.position.copy(localOrigin)
 tile.userData.winter=tile.material
 tile.userData.wood=!kind&&bridge(start)
 if(dryStage)tile.material=kind?summer.grass:tile.userData.wood?summer.wood:summer.asphalt
 tile.userData.bounds=new T.Box3().setFromObject(tile);terrain.push(tile)
 }
 start=end
}
}
// Crossfade the same regional weights in the terrain, props and lighting.
function region(s,n){
 const d=Math.abs(((Math.max(0,s)/600-n+6)%4)-2)
 return 1-T.MathUtils.smoothstep(d,.28,.72)
}
function valleyLight(s){
 const meadow=region(s,1),gorge=region(s,2),village=region(s,3)
 sun.color.setHex(dryStage?0xffedbf:0xffe4c7).lerp(warm,village).lerp(cool,gorge)
 sun.intensity=(dryStage?2.82:2.3)+meadow*.52-gorge*.89
 scene.fog.color.setHex(dryStage?0xbcd8e1:0xb2cde4).lerp(dusk,village).lerp(haze,gorge)
 scene.backgroundIntensity=.88+.18*meadow-.37*gorge-.34*village
}
const warm=new T.Color(0xff9f51),cool=new T.Color(0xadcafa),dusk=new T.Color(0xffb390),haze=new T.Color(0x8da6bb)
function lodge(s,k){
 const x=k*15,y=rise(s,x),a=heading(s)
 const part=(dx,h,d,w,b,l,c,tilt=0)=>add(cube,c,point(s+d,x+dx,y+h),w,b,l,a,tilt)
 part(0,1,0,6,5,7,coast?0xf6d8ad:mud?0x673a20:0x874331)
 for(const side of [-1,1]){
  part(0,4.45,side*1.95,7.3,.36,4.65,coast?0xc25533:dryStage||mud?0x392e32:0xf1f7ff,-side*.47)
  add(lens,0xffb657,point(s+side*2,x-k*3.03,y+2),.12,1.2,1.35,a)
 }
 part(0,3.95,0,6,1.1,4,0x623927)
 part(k*1.7,5,1,.7,2.9,.8,0x553d36)
}
// Detail props share geometry and are batched with the existing scenery.
// Each rail spans adjacent centreline samples so bends don't leave gaps.
function rail(s,x,y,w,h,color,shape=cube){
 const p=point(s,x,y),q=point(s+2,x,y)
 add(shape,color,p.clone().lerp(q,.5),w,h,p.distanceTo(q)+.12,heading(s+1),-grade(s))
}
function streetLight(s,k){
 const a=heading(s)
 add(cube,0x343841,point(s,6.75*k,3.15),.13,6.4,.13,a)
 add(cube,0x393f49,point(s,5.76*k,6.3),2.1,.13,.14,a)
 add(lens,0xffdc8d,point(s,4.9*k,6.21),.52,.11,.66,a)
}
function boardwalk(s,k){
 const x=k*5.39
 rail(s,x,.97,.19,.19,0x683e27)
 rail(s,x,.39,.18,.22,0x634126)
 rail(s,x,-.24,.36,.47,0x382318)
 if(s%4===0){
  add(cube,0x5b3b2a,point(s,x,-1.4),.26,5.25,.26,heading(s))
  add(lens,0xffc42c,point(s,x,1.21),.29,.13,.29,heading(s))
  add(rock,0x2a4553,point(s,k*15,-3.9),12,.8,5)
 }
}
function shoreLine(s,k){
 const a=heading(s)
 if(s%10===0){
  add(cube,0x293438,point(s,k*5.55,.89),.14,2,.14,a)
  add(lens,0xff7219,point(s,k*5.55,1.81),.25,.54,.25,a)
  add(lens,0xfff5ce,point(s,k*5.55,1.76),.26,.13,.26,a)
 }
 const x=k*(37+rand()*6)
 add(rock,0x5f5147,point(s,x,.37),2+rand()*2,2+rand()*3,3,a)
 add(pine,0x94aa7a,point(s,x,1),10,15+rand()*8,10,a)
 // Reed clusters emerge from shallow water by the rocks.
 if(s%6===0)for(let i=0;i<9;i++){
  add(cube,i%2?0x768234:0x9f893d,point(s+rand()*2,k*(30+rand()*2),.46),.05,1.1+rand(),.065,a,.4*(rand()-.5))
 }
}
function bore(s,k){
 const a=heading(s)
 rail(s,k*6.31,3.4,1.1,7.4,0x484b51)
 rail(s,k*5.76,.48,.4,1.2,0x92929a)
 rail(s,k*5.53,.95,.095,.14,0xff9e33,lens)
 rail(s,k*4.52,6.79,3.85,1.34,0x333640)
 if(k<0)rail(s,0,7.12,8,1.1,0x323339)
 if(s%8===0){
  add(lens,0xffdea6,point(s,k*3.7,6.03),.28,.12,3.1,a,-grade(s))
  add(cube,0x171e29,point(s,k*5.71,3.57),.28,5.44,.46,a)
 }
 if(s%6===0){
  add(rock,0x574c42,point(s,k*13,5.8),7.1,7+rand()*4,8,a)
  add(rock,0x756950,point(s,k*4.5,11.7),6,3+rand(),7,a)
 }
 if(!tunnel(s-2)||!tunnel(s+2)){
  add(cube,0xeed5ab,point(s,k*6.6,3.4),1.98,7.5,1,a)
  add(cube,0xefe1be,point(s,k*3.45,7.23),7.12,1.8,1,a)
  add(lens,0x46ffd8,point(s,k*2.9,7.15),1,.17,1.02,a)
 }
}
function buildForest(start,end){
if(endless){
 const jump=section(start).lip
 if(jump>=start&&jump<end)jumpMarkers(jump)
}
for(let s=start;s<end;s+=2){
 for(let k of [-1,1]){
 const a=heading(s)
 if(tunnel(s)){
  bore(s,k)
  continue
 }
 if(bridge(s)){
  boardwalk(s,k)
  continue
 }
 if(mud&&Math.abs(s-lakeCenter(s))<68){
  shoreLine(s,k)
  continue
 }
 if(s%12===0){
 add(cube,0x232d35,point(s,k*5.94,.66),.11,1.34,.13,a)
 add(cube,0xff5210,point(s,k*5.94,1.18),.134,.23,.15,a)
 add(lens,0xeefbff,point(s,k*5.94,.97),.135,.088,.15,a)
 }
 if(circuit||k<0&&(shore(s)>0||coast)||Math.abs(heading(s+9)-heading(s-9))>.72){
 const p=point(s,k*6.24,.72),q=point(s+2,k*6.24,.72)
 add(cube,0x82939c,p.clone().lerp(q,.5),.17,.34,p.distanceTo(q)+.12,heading(s+1),-grade(s))
 if(s%4===0)add(cube,0x505964,p,.19,1.1,.19,a)
 }
 if(coast&&k<0){
  if(s%42===0){
   const x=-22-rand()*10
   add(rock,0xdcbd89,point(s,x,-15),8,3+rand()*6,13,a)
  }
  if(s%96===0)streetLight(s,k)
  continue
 }
 if(circuit&&k===1||k<0&&shore(s)>.01)continue
 const open=mud?.04:coast?.43:endless?region(s,1):0
 const cliff=mud?0:coast?.62:endless?region(s,2):0
 const town=coast?Math.max(region(s,1),region(s,3)):endless||mud?region(s,3):0
 if(town>.55&&s%48===(k<0?0:24))streetLight(s,k)
 if(town>.65&&s%48===(k<0?0:24))lodge(s,k)
 for(let j=0;j<2;j++){
 const x=k*(9+j*10+rand()*(j?20:9)),h=4+rand()*10
 if(rand()<(coast?.55+.36*town:.18+.78*open+.58*cliff+.74*town))continue
 const base=rise(s,x)-.37
 add(cube,0x392d2a,point(s,x,base+h*.19),h*.02,h*.4,h*.02)
 if(coast){
  add(rock,0x497137,point(s,x,base+h*.53),h*.29,h*.26,h*.26,rand()*5)
 }else{
  add(pine,rand()>.5?0xe7f1ff:0xbcd4db,point(s,x,base),h,h,h,rand()*6)
  if(mud&&s%4===0)add(rock,0x477231,point(s,x,base+h*.5),h*.26,h*.27,h*.23,a)
 }
 }
 if(rand()<.6){
 const x=k*(8.2+rand()*4),r=rand()*1.7+.18
 add(rock,0x566575,point(s,x,rise(s,x)),r,r*.82,r,rand()*5)
 add(rock,0xe7f4ff,point(s,x,rise(s,x)+r*.48),r*.95,r*.52,r)
 }
 if(s%6===0&&open<.45&&town<.45&&(cliff>.4||k===1||sin(s*.021)>.47)){
 const h=(4+rand()*6+8*(1+sin(s*.041)))*(s<120?.28:1)*(mud?.28:1+cliff*.7),x=k*(23+rand()*10-cliff*6),a=rand()*1.6
 add(rock,0x5c6672,point(s,x,1),10,h,12,a)
 add(rock,0xe6efff,point(s,x,h*.61),8.7,h*.43,10.5,a)
 }
 }
}
}
if(!endless){
 buildRoad(circuit?0:-30,circuit?lap:2440)
 buildForest(circuit?0:-28,circuit?lap:2442)
}
const rotors=[]
if(circuit){
 // Striped rumble strips and a line of wind turbines inside the circuit.
 for(let s=0;s<lap;s+=2)for(const k of [-1,1]){
  const p=point(s,k*5.08),q=point(s+2,k*5.08)
  add(cube,s%4?0xff4610:0xffffff,p.clone().lerp(q,.5),.59,.065,p.distanceTo(q)+.03,heading(s+1),-grade(s))
 }
 const enamel=new T.MeshStandardMaterial({color:0xf2eee2})
 for(let s=70;s<lap;s+=150){
  const base=point(s,39,-2)
  const mast=mesh(new T.CylinderGeometry(.6,1.35,34,12),enamel)
  mast.position.copy(base);mast.position.y+=17
  const rotor=new T.Group()
  scene.add(rotor);rotor.position.copy(base);rotor.position.y+=34
  rotor.rotation.y=-heading(s);rotor.translateZ(2)
  rotor.rotation.z=s
  rotors.push(rotor)
  for(let j=0;j<3;j++){
   const arm=new T.Group()
   arm.rotation.z=j*Math.PI*2/3
   const blade=new T.Mesh(new T.CylinderGeometry(.13,.89,15,4),enamel)
   blade.position.y=7.5;blade.scale.z=.28;arm.add(blade);rotor.add(arm)
  }
 }
}
if(!endless)for(let s of circuit?[0]:[600,1200,1800,2400]){
 for(let k of [-1,1])add(cube,0xff4710,point(s,5.6*k,3),.5,6,.5)
 for(let j=-11;j<=11;j++)for(let r=0;r<2;r++)add(cube,(r+j)%2?0x102438:0xffffff,point(s,j*.5,5.4+r*.5),.51,.5,.55,heading(s))
}
// Paired orange chevrons before each takeoff.
if(!circuit&&!endless)for(const jump of jumps)jumpMarkers(jump)
function jumpMarkers(jump){for(const k of [-1,1]){
 for(const back of [5,9,13]){
  const s=jump-back
  add(cube,0xff6610,point(s,k*5.52,1.06),.13,1.8,.13,heading(s))
  for(const side of [-1,1]){
   const p=point(s,k*5.52+side*.23,1.78)
   add(cube,0xfff1b2,p,.14,.13,.68,heading(s)+side*Math.PI/2,-.77)
  }
 }
}
}
const treeSeed=seed
const midPine=spruce(6,6),farPine=spruce(3,5)
seed=treeSeed
const groups=[]
const treeMat=new T.MeshStandardMaterial({flatShading:true,side:T.DoubleSide,vertexColors:true})
const objectMat=new T.MeshStandardMaterial({flatShading:true})
const markerMat=new T.MeshBasicMaterial({color:0xffffff})
// The paint probe only needs silhouettes and sky. A separate small scene
// avoids reflecting the entire road, particle system and detailed car six times.
const proxy=new T.Scene()
const proxyMat=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})
const floor=new T.Mesh(new T.PlaneGeometry(210,210),new T.MeshBasicMaterial({color:0xb4c7dd}))
floor.rotation.x=-Math.PI/2;proxy.add(floor)
const stone=new T.MeshStandardMaterial({flatShading:true})
// One conservative bound per tree covers all three branch meshes. Keep the
// full instance list for shadows and reflections, which have different views.
const pineBounds=new T.Sphere()
for(const model of [pine,midPine,farPine]){
 model.computeBoundingSphere()
 pineBounds.union(model.boundingSphere)
}
function treeList(mesh,list){
 const matrices=mesh.instanceMatrix,colors=mesh.instanceColor
 const bounds=list.map(([matrix])=>pineBounds.clone().applyMatrix4(matrix).translate(localOrigin))
 const indices=new Int32Array(list.length).fill(-1)
 mesh.instanceMatrix=matrices.clone().setUsage(T.DynamicDrawUsage)
 mesh.instanceColor=colors.clone().setUsage(T.DynamicDrawUsage)
 return (frustum,reflecting)=>{
  let count=0,changed=false
  for(let i=0;i<bounds.length;i++){
   if(!reflecting&&!frustum.intersectsSphere(bounds[i]))continue
   if(indices[count]!==i){
    indices[count]=i
    mesh.instanceMatrix.copyAt(count,matrices,i)
    mesh.instanceColor.copyAt(count,colors,i)
    changed=true
   }
   count++
  }
  mesh.count=count
  if(changed)mesh.instanceMatrix.needsUpdate=mesh.instanceColor.needsUpdate=true
 }
}
function flushBatches(){
for(const chunk of chunks.values()){
 const group=new T.Group();group.position.copy(localOrigin);scene.add(group)
 let trees,reflection,selectTrees
 for(const [g,list] of chunk){
  const m=new T.InstancedMesh(g,g===pine?treeMat:g===rock?stone:g===lens?markerMat:objectMat,list.length)
  list.forEach(([mat,col],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,col)})
  m.castShadow=m.receiveShadow=true;group.add(m)
  m.computeBoundingSphere()
  if(g===pine){
   trees=m
   // Only shadow cameras see this simplified stand of pines.
   const caster=new T.InstancedMesh(midPine,treeMat,list.length)
   caster.instanceMatrix=m.instanceMatrix;caster.layers.set(1);group.add(caster)
   reflection=new T.InstancedMesh(farPine,proxyMat,list.length)
   reflection.instanceMatrix=m.instanceMatrix;reflection.instanceColor=m.instanceColor
   reflection.position.copy(localOrigin);proxy.add(reflection)
   selectTrees=treeList(trees,list)
  }
 }
 const bounds=new T.Box3().setFromObject(group)
 groups.push({group,trees,reflection,bounds,selectTrees})
}

chunks.clear()
}
function freeze(objects){
for(const object of objects){
 object.updateMatrixWorld(true)
 object.traverse(o=>{o.matrixAutoUpdate=false;o.matrixWorldAutoUpdate=false})
}
}
if(!endless){
 flushBatches()
 freeze([...terrain,...groups.map(item=>item.group),...proxy.children.filter(child=>child!==floor)])
}

// Stream a fixed distance around the player, using page-local mesh coordinates
// to avoid floating point jitter far from the start. Reseeding each page keeps
// every tree and rock identical after checkpoint recovery or a restart.
const pages=new Map()
let activePage,activeOrigin
function streamRoad(s){
 const size=40,page=Math.floor(s/size)
 if(activePage===page&&activeOrigin===originVersion)return
 for(const [id,entry] of pages){
  if(activeOrigin===originVersion&&Math.abs(id-page)<=12)continue
  for(const tile of entry.tiles){
   terrain.splice(terrain.indexOf(tile),1)
   scene.remove(tile);tile.geometry.dispose()
  }
  const {group,reflection}=entry.batch
  groups.splice(groups.indexOf(entry.batch),1)
  scene.remove(group)
  for(const instance of group.children)instance.dispose()
  if(reflection){proxy.remove(reflection);reflection.dispose()}
  pages.delete(id)
 }
 const previous=seed
 for(let id=page-12;id<=page+12;id++){
  if(pages.has(id))continue
  const start=id*size,end=start+size
  seed=1+((routeSeed^Math.imul(id,0x9e3779b9))>>>0)%2147483646
  localOrigin=point(start)
  const offset=terrain.length
  buildRoad(start,end)
  buildForest(start,end)
  flushBatches()
  const tiles=terrain.slice(offset),batch=groups.at(-1)
  freeze([...tiles,batch.group,batch.reflection].filter(Boolean))
  pages.set(id,{tiles,batch})
 }
 seed=previous
 activePage=page;activeOrigin=originVersion
}
const peaks=new T.Group();peaks.renderOrder=100;scene.add(peaks)
const peakMaterial=new T.MeshStandardMaterial({flatShading:true,vertexColors:true,side:T.DoubleSide})
// These immutable matte materials have roughness 1 and metalness 0. At
// roughness 1 both PMREM samples use the normal at the coarsest mip.
function matte(shader){
 shader.fragmentShader=shader.fragmentShader
  .replace('#include <metalnessmap_fragment>', 'const float metalnessFactor=0.;')
  .replace('#include <roughnessmap_fragment>', 'const float roughnessFactor=1.;')
  .replace('#include <lights_fragment_maps>',T.ShaderChunk.lights_fragment_maps
   .replace('getIBLRadiance( geometryViewDir, geometryNormal, material.roughness )','getIBLIrradiance( geometryNormal ) * RECIPROCAL_PI'))
  .replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin
   .replaceAll('RE_Direct( directLight,','if ( directLight.visible ) RE_Direct( directLight,'))
}
for(const material of [treeMat,stone,objectMat,peakMaterial])material.onBeforeCompile=matte
// Divide the skyline into wedges. Three culls each wedge for each camera.
for(let layer=0;layer<2;layer++){
 const heights=17,width=34,parts=12
 const ring=[],colors=[]
 for(let i=0;i<parts*width;i++)for(let j=0;j<=heights;j++){
  const a=i/(parts*width)*Math.PI*2,t=j/heights
  const ridge=sin(a*13+layer)+.55*sin(a*31)+.29*cos(a*61)+.12*sin(a*151)
  const vista=coast?T.MathUtils.smoothstep(sin(a),-.25,.47):1
  const y=-60+t*(114+ridge*29+layer*38)*vista+rand()*6
  const r=220+layer*89+95*t+ridge*18+sin(a*82+t*3)*7+rand()*8
  ring.push(r*sin(a),y,r*cos(a))
  const c=t>.67+.17*sin(a*27)+rand()*.13?0xf2f6ff:0x566273
  colors.push(...new T.Color(c))
 }
 for(let wedge=0;wedge<parts;wedge++){
  const p=[],col=[],idx=[]
  for(let i=0;i<=width;i++)for(let j=0;j<=heights;j++){
   const k=i*(heights+1)+j
   const u=3*(wedge*width*(heights+1)+k)%ring.length
   p.push(ring[u],ring[u+1],ring[u+2]);col.push(colors[u],colors[u+1],colors[u+2])
   if(i<width&&j<heights)idx.push(k,k+1,k+heights+1,k+1,k+heights+2,k+heights+1)
  }
  const g=geom(p,null,idx)
  g.setAttribute('color',new T.Float32BufferAttribute(col,3))
  peaks.add(new T.Mesh(g,peakMaterial))
 }
}

const lake=new Reflector(mud?new T.PlaneGeometry(92,120,80,100):new T.CircleGeometry(159,72),{textureWidth:464,textureHeight:272,multisample:0,clipBias:.002})
if(!mud){
lake.position.copy(point(893));lake.position.x-=122;lake.position.z+=24;lake.scale.y=.73;lake.position.y=lakeY;lake.rotation.x=-Math.PI/2
lake.material.uniforms.grain={value:normalMap}
lake.material.fragmentShader='uniform sampler2D grain;\n'+lake.material.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`vec2 uv=vUv.xy/vUv.w;
 vec3 n=texture2D(grain,uv*6.).rgb;
 vec4 base=texture2D(tDiffuse,uv+(n.xy-.5)*.012);`).replace('blendOverlay( base.rgb, color )','mix(vec3(.16,.34,.46),base.rgb,.62)+n.r*.06')
}
const updateFord=mud?ford(lake,normalMap,point,heading):null
const updateOcean=coast?ocean(scene,normalMap):null
scene.add(lake)
const ridgeMaterial=new T.MeshStandardMaterial({color:0x64788e,flatShading:true})
const shoreRocks=new T.InstancedMesh(rock,ridgeMaterial,60);scene.add(shoreRocks)
for(let i=0;i<60;i++){
 const a=1.56+i*.054
 const m=new T.Object3D()
 m.position.copy(lake.position).add(V(cos(a)*159,-4,sin(a)*113));m.scale.set(14,rand()*19+5,14);m.updateMatrix();shoreRocks.setMatrixAt(i,m.matrix)
}
const flakes=new Float32Array(6300)
for(let i=0;i<flakes.length;i++)flakes[i]=rand()*48-24
const snow=new T.Points(new T.BufferGeometry(),new T.ShaderMaterial({
 uniforms:{clock:{value:0},rain:{value:0},wind:{value:0},light:{value:1}},transparent:true,depthWrite:false,
 vertexShader:`uniform float clock,rain,wind;
 void main(){
  float span=48.-rain*17.;
  vec3 p=mod(position*(span/48.)-vec3(wind,clock*(2.+rain*17.),0.)-cameraPosition+.5*span,span)-.5*span;
  vec4 v=vec4(mat3(viewMatrix)*p,1.);
  gl_Position=projectionMatrix*v;
  gl_PointSize=clamp((14.+rain*76.)/max(.1,-v.z),1.,10.+rain*20.);
 }`,
 fragmentShader:`uniform float rain,light;
 void main(){
  vec2 uv=gl_PointCoord-.5;
  float a=rain>.5?(1.-smoothstep(.035,.115,abs(uv.x+uv.y*.13)))*.44:.76;
  gl_FragColor=vec4(vec3(light),a);
 }`
}))
snow.geometry.setAttribute('position',new T.BufferAttribute(flakes,3))
snow.frustumCulled=false;scene.add(snow)

const probe=new T.WebGLCubeRenderTarget(64,{type:T.HalfFloatType,generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter})
const mirror=new T.CubeCamera(.25,560,probe)
export const reflections=probe.texture
const view=new T.Frustum(),vp=new T.Matrix4(),shadowReach=new T.Box3()
const offset=V(-46,58,-40),extent=V(115,85,115)
const lastProbe=V(1e5,0,0)
let probeTime=1,shadowTime=1,previousHDR=null,elapsed=0
renderer.shadowMap.autoUpdate=false
const lakeUpdate=lake.onBeforeRender
let lastLake=-1
lake.onBeforeRender=function(...args){
 // Reflector stores the corresponding projection along with its color target.
 if(elapsed-lastLake<1/quality.lakeHz||(quality.lakeHz<60&&shadowTime===0&&elapsed-lastLake<1.5/quality.lakeHz))return
 lastLake=elapsed
 lakeUpdate.apply(this,args)
}
const updateWeather=endless||mud||coast?weather(scene,skyLight,sun,offset,routeSeed,point):null
function portalBlend(s){
 if(tunnel(s))return 1
 // Estimate the portal distance with sub-frame precision while respecting
 // the shared course definition, including each new Endless tile cycle.
 const direction=tunnel(s+26)?1:tunnel(s-26)?-1:0
 if(!direction)return 0
 let lo=0,hi=26
 for(let i=0;i<9;i++){
  const d=(lo+hi)*.5
  if(tunnel(s+d*direction))hi=d;else lo=d
 }
 return 1-T.MathUtils.smoothstep(hi,3,26)
}
function constrainTunnelCamera(s){
 // The aerial and orbit views can otherwise cross the roof or side walls.
 if(!tunnel(s)&&!tunnel(s+40)&&!tunnel(s-40))return
 const a=heading(s),p=point(s)
 const delta=cam.position.clone().sub(p)
 const at=s+sin(a)*delta.x-cos(a)*delta.z
 const center=point(at),yaw=heading(at)
 const side=V(cos(yaw),0,sin(yaw))
 const x=delta.copy(cam.position).sub(center).dot(side)
 const h=cam.position.y-center.y
 const weight=portalBlend(at)
 if(weight>0&&(Math.abs(x)>5.12||h>5.43)){
  cam.position.addScaledVector(side,(clamp(x,-5.12,5.12)-x)*weight)
  cam.position.y-=Math.max(0,h-5.43)*weight
  const original=cam.quaternion.clone()
  cam.lookAt(point(s+4,0,1.05))
  cam.quaternion.slerp(original,1-weight)
 }
}
export function render(dt,d,car,seconds=0,nightStart=false){
 if(endless)streamRoad(d.s)
 if(updateWeather)valleyLight(d.s)
 for(const rotor of rotors)rotor.rotation.z+=dt*.42
 elapsed+=dt;probeTime+=dt;shadowTime+=dt
 const pos=car.position
 if(coast)constrainTunnelCamera(d.s)
 cam.updateMatrixWorld()
 if(updateWeather){
  updateWeather(seconds,nightStart,cam,car,snow,quality,dryStage?summer?.asphalt:null,d,markerMat,dt)
 }
 view.setFromProjectionMatrix(vp.multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse))
 peaks.position.copy(pos)
 if(updateOcean)updateOcean(point(d.s),seconds,scene.backgroundIntensity)
 if(updateFord)updateFord(car,d,seconds,scene.backgroundIntensity)
 else lake.visible=!coast&&!endless&&!circuit&&d.s>620&&d.s<1170&&cam.position.y>lakeY
 shoreRocks.visible=!mud&&lake.visible
 const lakePass=lake.visible&&view.intersectsObject(lake)
 shadowReach.setFromCenterAndSize(pos,extent)
 for(const item of groups){
  const {group,bounds,trees,reflection}=item
  const distance=bounds.distanceToPoint(pos)
  const shadows=quality.shadow>0&&shadowReach.intersectsBox(bounds)
  const visible=distance<quality.range&&(shadows||lakePass||view.intersectsBox(bounds))
  group.visible=visible
  if(reflection)reflection.visible=distance<69
  if(!visible)continue
  if(trees){
   trees.geometry=distance<quality.near?pine:distance<quality.mid?midPine:farPine
   item.selectTrees(view,lakePass)
  }
  if(item.shadows!==shadows){
   for(const m of group.children)m.castShadow=shadows&&m!==trees
   item.shadows=shadows
  }
 }
 for(const tile of terrain){
  const bounds=tile.userData.bounds
  tile.visible=bounds.distanceToPoint(pos)<quality.range&&(lakePass||view.intersectsBox(bounds))
 }
 // Keep the light transform and shadow map synchronized between updates.
 if(shadowTime>=1/quality.hz||sun.target.position.distanceToSquared(pos)>225||d.impact>.15){
  sun.target.position.copy(pos);sun.target.position.z-=10
  sun.position.copy(sun.target.position).add(offset)
  shadowTime=0
 }
 if(!updateWeather)snow.material.uniforms.clock.value=elapsed
 const moved=lastProbe.distanceToSquared(pos)
 const sliding=d.slide>.06||Math.abs(d.yaw-d.travel)>.1
 if(previousHDR!==scene.background||(updateWeather&&probeTime>quality.probe&&Math.abs(scene.backgroundIntensity-proxy.backgroundIntensity)>.05)||moved>1600||(moved>25&&probeTime>quality.probe*(sliding?1.75:1))){
  previousHDR=proxy.background=scene.background;proxy.backgroundIntensity=scene.backgroundIntensity
  floor.position.copy(pos)
  mirror.position.copy(pos);mirror.position.y+=1.2
  mirror.update(renderer,proxy)
  lastProbe.copy(pos);probeTime=0
 }
 renderer.shadowMap.needsUpdate=shadowTime===0
 post.draw(d.v)
}
let workshop
export function showRoom(car){
 if(!workshop)workshop=serviceBay()
 if(car.parent!==workshop){
  workshop.environment=scene.environment;workshop.environmentIntensity=.32
  car.removeFromParent()
  mirror.position.set(0,1.1,0);mirror.update(renderer,workshop)
  workshop.add(car);previousHDR=null
 }
 post.draw(0,workshop)
}

export function setStageDry(dry){
 if(circuit)return
 dryStage=dry;setSurfaceMode(dry)
 if(dry)summer??=summerGround()
 for(const tile of terrain){
  const winter=tile.userData.winter
  tile.material=dry?(winter===bank?summer.grass:tile.userData.wood?summer.wood:summer.asphalt):winter
 }
 snow.visible=!dry
 treeMat.color.setHex(mud?0x506939:dry?0x548033:0xffffff)
 proxyMat.color.copy(treeMat.color)
 stone.color.setHex(mud?0x7b7455:coast?0xeac99d:dry?0x9e8d70:0xffffff)
 peakMaterial.color.setHex(mud?0x526b50:coast?0xe5c499:dry?0x8b9d7a:0xffffff)
 floor.material.color.setHex(dry?0x4d5239:0xb4c7dd)
 scene.fog.color.setHex(dry?0xbcd8e1:0xb2cde4)
 sun.color.setHex(dry?0xffedbf:0xffe4c7)
 sun.intensity=dry?2.82:2.3
 previousHDR=null;lastLake=-1;shadowTime=1
}

export async function prewarm(){
 // Let the loading screen cover the first shader compilation on supported GPUs.
 if(!renderer.extensions.has('KHR_parallel_shader_compile'))return
 try{await renderer.compileAsync(scene,cam)}catch(error){console.warn('Shader warmup skipped',error)}
}
