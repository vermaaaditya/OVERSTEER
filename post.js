import * as T from 'three'
export function makePost(renderer,scene,camera){
 const rt=new T.WebGLRenderTarget(1,1,{type:T.HalfFloatType,samples:2,depthTexture:new T.DepthTexture(1,1)})
 const layer=new T.Scene(),lens=new T.OrthographicCamera(-1,1,1,-1,0,2)
 const uniforms={taps:{value:6},frame:{value:rt.texture},depthMap:{value:rt.depthTexture},px:{value:new T.Vector2()},speed:{value:0}}
 layer.add(new T.Mesh(new T.PlaneGeometry(2,2),new T.ShaderMaterial({uniforms,
 vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=vec4(position.xy,0.,1.);}`,
 fragmentShader:`uniform sampler2D frame,depthMap;uniform vec2 px;uniform float speed,taps;varying vec2 v;
 float z(vec2 p){return .16/(1.0001067-texture2D(depthMap,p).x);}
 void main(){
 vec2 l=v-.5;float center=z(v);
 float ao=0.;
 vec3 c=texture2D(frame,v).rgb;
 for(int i=1;i<=9;i++){
 if(float(i)>taps) break;
 float k=float(i)*6./taps;
 vec2 dir=vec2(cos(k*2.4),sin(k*2.4));
 float diff=center-z(v+dir*px*k*1.6*clamp(12./center,.35,2.));
 ao+=smoothstep(.035,.27,diff)*(1.-smoothstep(.32,1.4,diff));
 if(speed>0.) c+=texture2D(frame,v-l*k*.008*speed*smoothstep(.19,.6,length(l))).rgb;
 }
 c*=(speed>0.?1./(1.+taps):1.)*(1.-.534*ao/max(1.,taps));
 c=mix(c*vec3(.89,.98,1.09),c*vec3(1.07,1.018,.97),smoothstep(.14,1.1,c.g));
 c*=1.-.52*dot(l,l);
 c=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }` })))
 let blur=true
 return {resize(quality){
 const samples=Math.min(quality.samples,renderer.capabilities.maxSamples)
 if(rt.samples!==samples){rt.dispose();rt.samples=samples}
 uniforms.taps.value=quality.ao;blur=quality.blur
 const p=renderer.getDrawingBufferSize(new T.Vector2());rt.setSize(p.x,p.y);uniforms.px.value.set(1/p.x,1/p.y)},
 draw(speed,world=scene){uniforms.speed.value=blur?T.MathUtils.smoothstep(speed,24,45):0;renderer.setRenderTarget(rt);renderer.render(world,camera);renderer.setRenderTarget(null);renderer.render(layer,lens)}}
}