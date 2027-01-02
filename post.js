import * as T from 'three'
export function makePost(renderer,scene,camera){
 // The grade consumes RGB only. Keep HDR range while halving scene-buffer traffic.
 const gl=renderer.getContext()
 const packed=renderer.extensions.has('EXT_color_buffer_float')&&
  Array.from(gl.getInternalformatParameter(gl.RENDERBUFFER,gl.R11F_G11F_B10F,gl.SAMPLES)||[]).includes(Math.min(4,renderer.capabilities.maxSamples))
 const color=packed?{type:T.UnsignedInt101111Type,format:T.RGBFormat}:{type:T.HalfFloatType}
 const rt=new T.WebGLRenderTarget(1,1,{...color,samples:2,depthTexture:new T.DepthTexture(1,1)})
 const layer=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const uniforms={frame:{value:rt.texture},depthMap:{value:rt.depthTexture},px:{value:new T.Vector2()},speed:{value:0}}
 const grade=new T.ShaderMaterial({uniforms,depthTest:false,depthWrite:false,defines:{TAPS:6,MOTION:1},
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D frame,depthMap;uniform vec2 px;uniform float speed;varying vec2 v;
 float z(vec2 p){return .16/(1.0001067-texture2D(depthMap,p).x);}
 void main(){
 vec2 l=v-.5;
 #if TAPS > 0
 float center=z(v);
 vec2 radius=px*1.6*clamp(12./center,.35,2.);
 const float taps=float(TAPS);
 float ao=0.;
 for(int i=1;i<=TAPS;i++){
 float k=float(i)*6./taps;
 vec2 dir=vec2(cos(k*2.4),sin(k*2.4));
 float diff=center-z(v+dir*radius*k);
 ao+=smoothstep(.035,.27,diff)*(1.-smoothstep(.32,1.4,diff));
 }
 vec3 c=texture2D(frame,v).rgb;
 #ifdef MOTION
 if(speed>0. && dot(l,l)>.0361){
  vec2 stepUV=l*(.048/taps)*speed*smoothstep(.19,.6,length(l));
  for(int i=1;i<=TAPS;i++) c+=texture2D(frame,v-stepUV*float(i)).rgb;
  c*=1./(1.+taps);
 }
 #endif
 c*=1.-.534*ao/taps;
 #else
 vec3 c=texture2D(frame,v).rgb;
 #endif
 c=mix(c*vec3(.89,.98,1.09),c*vec3(1.07,1.018,.97),smoothstep(.14,1.1,c.g));
 c*=1.-.52*dot(l,l);
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }` })
 layer.add(new T.Mesh(new T.PlaneGeometry(2,2),grade))
 let blur=true
 return {layer,resize(quality){
 const samples=Math.min(quality.samples,renderer.capabilities.maxSamples)
 if(rt.samples!==samples){rt.dispose();rt.samples=samples}
 if(grade.defines.TAPS!==quality.ao||blur!==quality.blur){
  blur=quality.blur
  grade.defines=blur?{TAPS:quality.ao,MOTION:1}:{TAPS:quality.ao}
  grade.needsUpdate=true
 }
 const p=renderer.getDrawingBufferSize(new T.Vector2());rt.setSize(p.x,p.y);uniforms.px.value.set(1/p.x,1/p.y)},
 draw(speed,world=scene){uniforms.speed.value=blur?T.MathUtils.smoothstep(speed,24,45):0;renderer.setRenderTarget(rt);renderer.render(world,camera);renderer.setRenderTarget(null);renderer.render(layer,lens)}}
}