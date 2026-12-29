import assert from 'node:assert/strict'
import {mkdirSync} from 'node:fs'
import {createServer} from 'vite'
import {chromium} from 'playwright'
import {climate} from './climate.mjs'
assert.equal(climate(0,true,42).daylight,0)
assert.equal(climate(0,true,42).lamps,1)
assert.equal(climate(195,true,42).daylight,1)
for(let i=0;i<720;i++){
 const a=climate(i,false,456),b=climate(i+.01,false,456)
 for(const k of ['wet','daylight','mist','lamps'])assert.ok(Math.abs(a[k]-b[k])<.01)
}
mkdirSync('test-output',{recursive:true})
const vite=await createServer({server:{hmr:false,host:'127.0.0.1',port:5197}})
await vite.listen()
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined), args:['--enable-unsafe-swiftshader']})
try{
 const p=await browser.newPage({viewport:{width:940,height:540}})
 p.setDefaultTimeout(90000)
 const errors=[]
 p.on('pageerror',e=>{console.log(e.message);errors.push(e.message)})
 p.on('console',m=>{if(m.text().includes('Shader Error'))errors.push(m.text())})
 await p.addInitScript(()=>localStorage.setItem('graphics-preset','"Low"'))
 for(const [file,hook] of [
  ['main','window.clockAt=t=>{time=t}'],
  ['audio','window.fxTest=()=>fxBus.gain.value'],
  ['stage','window.skyTest=()=>[sun.intensity,snow.visible,scene.children.filter(x=>x.isSpotLight).map(x=>x.intensity)]']
 ]){
  await p.route('**/'+file+'.js*',async r=>{
   const response=await r.fetch()
   await r.fulfill({response,body:await response.text()+'\n'+hook})
  })
 }
 for(const track of ['dry','snow']){
  await p.goto(vite.resolvedUrls.local[0]+'?mode=endless&seed=437&track='+track)
  await p.waitForSelector('.ready',{state:'attached'})
  if(track==='dry'){
   await p.click('#departure')
   await p.click('#radio')
   await p.locator('#stations button').nth(2).click()
   await p.evaluate(()=>{for(const [id,v] of [['fxVolume',36],['radioVolume',18]]){const el=document.getElementById(id);el.value=v;el.dispatchEvent(new Event('input'))}})
   await p.click('#fxToggle')
   await p.screenshot({path:'test-output/mixer.jpg'})
   await p.click('#radioClose')
  }
  assert.equal(await p.getAttribute('#departure','aria-pressed'),'true')
  await p.click('#go')
  await p.waitForTimeout(1250)
  assert.ok(Math.abs(await p.evaluate(()=>window.fxTest())-(track==='dry'?0:.36))<.01)
  assert.equal(await p.inputValue('#radioVolume'),'18')
  for(const t of [0,41,193]){
   await p.evaluate(t=>window.clockAt(t),t)
   await p.waitForTimeout(700)
   const [sun,wet,lights]=await p.evaluate(()=>window.skyTest())
   console.log(track,t,sun,wet,lights)
   assert.equal(lights.length,2)
   assert.equal(lights[0]>95,t!==193)
   assert.equal(wet,t!==0)
   await p.screenshot({path:'test-output/'+track+t+'.jpg'})
  }
  if(track==='dry'){
   await p.click('#pause');await p.click('#radio');await p.click('#fxToggle')
   await p.click('#radioClose');await p.click('#go')
   await p.waitForTimeout(500)
   assert.ok(Math.abs(await p.evaluate(()=>window.fxTest())-.36)<.01)
  }
 }
 assert.deepEqual(errors,[])
}finally{await browser.close();await vite.close()}
