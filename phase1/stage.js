import * as T from 'three'
export const scene=new T.Scene(),cam=new T.PerspectiveCamera(60,1,.08,1500)
const renderer=new T.WebGLRenderer({antialias:true})
document.body.append(renderer.domElement)
onresize=()=>{cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix();renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(innerWidth,innerHeight)}
onresize()
scene.fog=new T.FogExp2(0xffe4d9,.0036)
scene.add(new T.HemisphereLight(0xfffaff,0x889ac8,1.65))
const sun=new T.DirectionalLight(0xffdfb0,2.05)
sun.position.set(70,55,-65);scene.add(sun)
let seed=21
const rand=()=> (seed=seed*16807%2147483647)/2147483647
const {sin,cos}=Math
export const V=(...a)=>new T.Vector3(...a)
const sky=new T.Mesh(new T.SphereGeometry(1200,48,32),new T.ShaderMaterial({side:T.BackSide,vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',fragmentShader:`varying vec3 p;void main(){
vec3 d=normalize(p);float s=distance(d,normalize(vec3(.42,.26,-1.)));
vec3 c=mix(vec3(1.,.79,.68),vec3(.12,.39,.69),smoothstep(.01,.65,d.y));
gl_FragColor=vec4(c+vec3(1.,.69,.31)*(.05/(s+.015)+smoothstep(.044,.042,s)),1.);}`}))
scene.add(sky)
export const heading=s=>.68*sin(s/53)+.43*sin(s/26+.6)-.32*sin(s/18+.9)
const line=[V(0,0,0)]
for(let i=0;i<2490;i++){
 const a=heading(i-29.5)
 line.push(line[i].clone().add(V(sin(a),-.075,-cos(a))))
}
export function point(s,x=0,h=0){
 const i=Math.floor(s)+30,a=heading(s)
 return line[i].clone().lerp(line[i+1],s-Math.floor(s)).add(V(x*cos(a),h,x*sin(a)))
}
const cube=new T.BoxGeometry(),cone=new T.ConeGeometry(1,1,8), batches=new Map(),obj=new T.Object3D()
function add(g,c,p,x,y,z,a=0){
 if(!batches.has(g))batches.set(g,[])
 obj.position.copy(p);obj.scale.set(x,y,z);obj.rotation.set(0,-a,0);obj.updateMatrix()
 batches.get(g).push([obj.matrix.clone(),new T.Color(c)])
}
const vertices=[],colors=[]
function strip(s,x,X,y,Y,c,variation){
 const pts=[point(s,x,y),point(s,X,Y),point(s+2,x,y),point(s+2,X,Y)]
 const col=new T.Color(c).multiplyScalar(variation)
 for(const i of [0,1,2,2,1,3]){vertices.push(...pts[i]);colors.push(...col)}
}
for(let s=-30;s<2440;s+=2){
 for(let k of [-1,1]){
 const edges=[0,1.35,2,3.3,4,5.5,6.4,8,14,24,38]
 const heights=[0,0,0,0,0,0,.42,.68,1,2,4]
 const palette=[0x7893b4,0x5d7799,0x7995b5,0x607b9d,0x91acc6,0xe3f4ff,0xcadff5,0xe5f3ff,0xddedff,0xbfd5eb]
 for(let j=0;j<10;j++)strip(s,k*edges[j],k*edges[j+1],heights[j],heights[j+1],palette[j],.93+rand()*.1)
 if(s%16===0){
 add(cube,0x283852,point(s,k*6,.81),.16,1,.16)
 add(cube,0xff4612,point(s,k*6,1.22),.18,.28,.18)
 }
 if(rand()<.62){
 const x=9+rand()*17,h=4+rand()*10
 add(cube,0x473e49,point(s,k*x,2),.42,4,.42)
 for(let n=0;n<3;n++){
 const w=h*(.23-.05*n)
 add(cone,0x18394a,point(s,k*x,1.3+h*(.31+.21*n)),w,h*.51,w)
 add(cone,0xdcecff,point(s,k*x,1.3+h*(.39+.21*n)),w*.94,h*.47,w*.94)
 }
 }
 if(s%30===0){
 const h=8+rand()*35
 add(cone,0x657893,point(s,k*39,h/2),19,h,18)
 add(cone,0xecf6ff,point(s,k*39,h*.72),13,h*.72,13)
 }
 }
}
const ground=new T.BufferGeometry()
ground.setAttribute('position',new T.Float32BufferAttribute(vertices,3))
ground.setAttribute('color',new T.Float32BufferAttribute(colors,3))
scene.add(new T.Mesh(ground,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true})))
for(let s of [600,1200,1800,2400]){
 for(let k of [-1,1])add(cube,0xff4710,point(s,5.6*k,3),.5,6,.5)
 for(let j=-11;j<=11;j++)for(let r=0;r<2;r++)add(cube,(r+j)%2?0x102438:0xffffff,point(s,j*.5,5.4+r*.5),.51,.5,.55,heading(s))
}
for(const [g,list] of batches){
 const m=new T.InstancedMesh(g,new T.MeshStandardMaterial({flatShading:true}),list.length)
 list.forEach(([mat,col],i)=>{m.setMatrixAt(i,mat);m.setColorAt(i,col)})
 scene.add(m)
}
const peaks=new T.Group()
for(let i=0;i<45;i++){
 const a=i*.35,h=75+rand()*145
 const m=new T.Mesh(new T.ConeGeometry(80+rand()*90,h,7),new T.MeshStandardMaterial({color:0xbcd5f6,flatShading:true}))
 m.position.set(365*sin(a),-42,365*cos(a));peaks.add(m)
}
scene.add(peaks)
const flakes=new Float32Array(4500)
for(let i=0;i<flakes.length;i++)flakes[i]=rand()*48-24
const snow=new T.Points(new T.BufferGeometry(),new T.PointsMaterial({size:.044,color:0xffffff}))
snow.geometry.setAttribute('position',new T.BufferAttribute(flakes,3));scene.add(snow)
export function render(dt){
 sky.position.copy(cam.position);peaks.position.copy(cam.position)
 for(let i=0;i<flakes.length;i++){
 const p=cam.position.getComponent(i%3)
 if(i%3===1)flakes[i]-=dt*2
 flakes[i]=p+T.MathUtils.euclideanModulo(flakes[i]-p+24,48)-24
 }
 snow.geometry.attributes.position.needsUpdate=true
 renderer.render(scene,cam)
}
