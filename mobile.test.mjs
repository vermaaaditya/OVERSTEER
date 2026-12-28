import {chromium} from 'playwright'
import {mkdirSync} from 'node:fs'
import {resolve} from 'node:path'
import assert from 'node:assert/strict'
mkdirSync('test-output',{recursive:true})
const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='linux'?'/usr/bin/chromium':undefined),args:['--enable-unsafe-swiftshader']})
try{
 const page=await browser.newPage({hasTouch:true,isMobile:true,viewport:{width:844,height:390}})
 page.setDefaultTimeout(120000)
 const errors=[]
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)})
 await page.addInitScript(()=>{
  localStorage.setItem('r4',JSON.stringify({vehicle:2,paint:'#ffba11'}))
 })
 await page.route('http://localhost:5178/**',route=>route.fulfill({path:resolve('Oversteer.html'),contentType:'text/html'}))
 await page.goto('http://localhost:5178/?track=ember')
 await page.waitForSelector('.ready',{state:'attached'})
 await page.waitForTimeout(1100)
 await page.screenshot({path:'test-output/atlas.jpg'})
 assert.equal(await page.innerText('#title'),'EMBER RING')
 assert.equal(await page.innerText('#ride'),'ATLAS X SUV')
 await page.tap('#go')
 await page.waitForSelector('#launch')
 await page.screenshot({path:'test-output/landscape.jpg'})
 const session=await page.context().newCDPSession(page)
 const points=await page.evaluate(()=>['KeyW','KeyD','Space'].map((code,id)=>{
  const button=document.querySelector('[data-k="'+code+'"]')
  const r=button.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
  if(document.elementFromPoint(x,y)!==button)throw Error('Covered '+code)
  return {id,x,y}
 }))
 await session.send('Input.dispatchTouchEvent',{type:'touchStart',touchPoints:points})
 await page.waitForSelector('#launch',{state:'hidden'})
 assert.equal(await page.locator('#touch .down').count(),3)
 await session.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
 await page.waitForFunction(()=>!document.querySelector('#touch .down'))
 await page.setViewportSize({width:390,height:844})
 await page.waitForFunction(()=>innerWidth===390&&document.querySelector('body>canvas').clientWidth===390)
 await page.waitForTimeout(600)
 await page.screenshot({path:'test-output/portrait.jpg'})
 assert.deepEqual(errors,[])
 console.log('Atlas and circuit, three simultaneous controls, release, rotation passed')
}finally{await browser.close()}
