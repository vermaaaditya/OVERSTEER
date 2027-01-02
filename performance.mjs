// Run with CHROME_PATH set to a hardware-accelerated Chrome installation.
// npm run build first. Compare the same route, window and seed between builds.
import {chromium} from 'playwright'
import {mkdirSync,writeFileSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
const [label='profile',width='1920',track='dry',seconds='12']=process.argv.slice(2)
mkdirSync('test-output',{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH})
try{
 const p=await browser.newPage({viewport:{width:+width,height:Math.round(width*9/16)}})
 p.setDefaultTimeout(90000)
 const errors=[]
 p.on('pageerror',e=>{console.error(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.type()==='error'){console.log(m.text().slice(-500));errors.push(m.text())}})
 await p.route('http://localhost:5192/**',r=>r.fulfill({path:resolve('Oversteer.html'),contentType:'text/html'}))
 await p.addInitScript(adapt=>{
  localStorage.setItem('adaptive-resolution',JSON.stringify(adapt))
  localStorage.setItem('drive-help','true')
  localStorage.setItem('graphics-preset','"Medium"')
 },process.argv[6]||'off')
 await p.goto('http://localhost:5192/?mode=endless&track='+track+'&seed=517')
 await p.waitForSelector('.ready',{state:'attached'})
 console.log(await p.evaluate(()=>{
  const gl=document.querySelector('body>canvas').getContext('webgl2')
  const ext=gl.getExtension('WEBGL_debug_renderer_info')
  return ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)
 }))
 for(const preset of ['Medium','Ultra']){
  await p.selectOption('#quality',preset)
  await p.waitForTimeout(1000)
  await p.click('#go')
  await p.keyboard.down('w')
  await p.waitForTimeout(process.argv[6]==='on'?6000:2500)
  await p.keyboard.up('w')
  await p.keyboard.press('r')
  await p.keyboard.down('w')
  const stats=await p.evaluate(async duration=>{
   const frames=[]
   const raf=()=>new Promise(resolve=>requestAnimationFrame(resolve))
   let start=await raf(),last=start
   while(last-start<duration){
    const t=await raf()
    frames.push(t-last);last=t
   }
   const sorted=frames.slice().sort((a,b)=>a-b)
   const q=p=>+sorted[Math.floor(sorted.length*p)].toFixed(2)
   const canvas=document.querySelector('body>canvas')
   return {size:[canvas.width,canvas.height],fps:+(1000*frames.length/(last-start)).toFixed(2),p50:q(.5),p95:q(.95),p99:q(.99),over34:frames.filter(ms=>ms>34).length,frames}
  },seconds*1000)
  const stem='test-output/'+label+'-'+width+'-'+track+'-'+preset
  writeFileSync(stem+'.json',JSON.stringify(stats))
  delete stats.frames
  console.log(preset,stats)
  const distance=await p.innerText('#timer')
  console.log('Distance',distance)
  assert.ok(parseFloat(distance)>0.03,'Throttle input did not advance the car')
  await p.keyboard.up('w')
  await p.screenshot({path:stem+'.jpg'})
  if(preset==='Medium'){
   await p.keyboard.press('Escape')
   await p.click('#home')
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close()}
