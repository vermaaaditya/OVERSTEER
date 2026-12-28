import initJolt from 'jolt-physics'

// One active chassis in this single-player world. Road elevation is sampled by
// the stage; Jolt advances both planar degrees of freedom and rotation about Y.
const J=await initJolt()
const settings=new J.JoltSettings()
settings.mMaxWorkerThreads=0
const layers=new J.BroadPhaseLayerInterfaceTable(1,1)
const layer=new J.BroadPhaseLayer(0)
layers.MapObjectToBroadPhaseLayer(0,layer)
J.destroy(layer)
const pairs=new J.ObjectLayerPairFilterTable(1)
settings.mObjectLayerPairFilter=pairs
settings.mBroadPhaseLayerInterface=layers
settings.mObjectVsBroadPhaseLayerFilter=new J.ObjectVsBroadPhaseLayerFilterTable(layers,1,pairs,1)
const world=new J.JoltInterface(settings)
J.destroy(settings)
const sys=world.GetPhysicsSystem(),bodies=sys.GetBodyInterface()
const pos=new J.RVec3(0,0,0),rot=new J.Quat(0,0,0,1)
const vec=new J.Vec3(.965,.59,2.1),spin=new J.Vec3(0,0,0)
const shape=new J.BoxShape(vec,.04)
const spec=new J.BodyCreationSettings(shape,pos,rot,J.EMotionType_Dynamic,0)
export const mass=1260
spec.mOverrideMassProperties=J.EOverrideMassProperties_CalculateInertia
spec.mMassPropertiesOverride.mMass=mass
spec.mAllowedDOFs=J.EAllowedDOFs_TranslationX|J.EAllowedDOFs_TranslationZ|J.EAllowedDOFs_RotationY
spec.mGravityFactor=0
spec.mLinearDamping=0
spec.mAngularDamping=.035
spec.mAllowSleeping=false
const body=bodies.CreateBody(spec)
J.destroy(spec)
const id=body.GetID()
bodies.AddBody(id,J.EActivation_Activate)
let active,ox,oz,sn,cs
export function sync(d){
 active=d
 pos.Set(0,0,0)
 rot.Set(0,-Math.sin(d.yaw*.5),0,Math.cos(d.yaw*.5))
 bodies.SetPositionAndRotation(id,pos,rot,J.EActivation_Activate)
 vec.Set(Math.sin(d.travel)*d.v,0,-Math.cos(d.travel)*d.v)
 spin.Set(0,-d.rate,0)
 bodies.SetLinearAndAngularVelocity(id,vec,spin)
}
export function begin(d){
 if(active!==d)sync(d)
 const p=body.GetPosition()
 ox=p.GetX();oz=p.GetZ()
 sn=Math.sin(d.yaw);cs=Math.cos(d.yaw)
}
// Local distances in metres (right, forward); forces in newtons.
export function push(right,forward,x=0,z=0){
 vec.Set(cs*right+sn*forward,0,sn*right-cs*forward)
 pos.Set(ox+x*cs+z*sn,0,oz+x*sn-z*cs)
 body.AddForce(vec,pos)
}
export function advance(d,dt){
 world.Step(dt,1)
 const vel=body.GetLinearVelocity(),p=body.GetPosition(),q=body.GetRotation()
 d.dx=p.GetX()-ox;d.dz=oz-p.GetZ()
 d.rate=-body.GetAngularVelocity().GetY()
 const nearest=angle=>angle+2*Math.PI*Math.round((d.yaw-angle)/(2*Math.PI))
 d.yaw=nearest(-2*Math.atan2(q.GetY(),q.GetW()))
 d.v=Math.hypot(vel.GetX(),vel.GetZ())
 d.travel=d.v>.04?nearest(Math.atan2(vel.GetX(),-vel.GetZ())):d.yaw
}