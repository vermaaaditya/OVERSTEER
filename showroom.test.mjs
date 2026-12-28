import { chromium } from 'playwright'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import assert from 'node:assert/strict'

const browser=await chromium.launch({executablePath:process.env.CHROME_PATH||(process.platform==='linux'?'/usr/bin/chromium':'C:/Program Files/Google/Chrome/Application/chrome.exe'),args:['--enable-unsafe-swiftshader']})
try {
 const page=await browser.newPage({viewport:{width:1050,height:650}})
 const errors=[]
 page.on('pageerror',e=>errors.push(e.message))
 const html=readFileSync('dist/index.html','utf8')
 const src=html.match(/<script [^>]*src="([^"]+)"/)[1]
 let ready
 const gate=new Promise(ok=>{ready=ok})
 await page.route('http://localhost:5178/**',async route=>{
  const path=new URL(route.request().url()).pathname
  if(path==='/')return route.fulfill({contentType:'text/html',body:html})
  if(path===src){
   await gate
   return route.fulfill({contentType:'text/javascript',path:resolve('dist'+src)})
  }
  return route.abort()
 })
 await page.goto('http://localhost:5178/',{waitUntil:'commit'})
 await page.waitForSelector('#intro')
 await page.screenshot({path:'test-output/intro.jpg'})
 ready()
 await page.waitForSelector('.ready',{state:'attached',timeout:90000})
 await page.waitForTimeout(700)
 assert.equal(await page.locator('#shots,#angles').count(),0)
 const switchCourse=async(button,match)=>{
  await Promise.all([page.waitForURL(match,{timeout:90000}),page.click(button)])
  await page.waitForSelector('.ready',{state:'attached',timeout:90000})
 }
 await switchCourse('#nextTrack',/track=dry/)
 assert.equal(await page.innerText('#title'),'PINECREST')
 await page.click('[data-rival="3"]')
 assert.equal(await page.inputValue('#opponents'),'3')
 await switchCourse('[data-format="endless"]',/mode=endless/)
 await page.click('#go')
 await page.keyboard.down('w')
 await page.waitForFunction(()=>parseInt(document.querySelector('#speed').textContent)>1,null,{timeout:90000})
 await page.keyboard.up('w')
 assert.equal(await page.innerText('#lap'),'FREE DRIVE')
 await page.keyboard.press('Escape')
 await page.click('#home')
 await switchCourse('[data-format="sprint"]',/track=dry$/)
 await switchCourse('#prevTrack',/track=snow/)
 await page.click('[data-rival="2"]')
 await page.click('#openGarage')
 const before=await page.inputValue('#rotate')
 await page.mouse.move(710,245)
 await page.mouse.down()
 await page.mouse.move(790,240)
 await page.mouse.up()
 assert.notEqual(await page.inputValue('#rotate'),before)
 await page.mouse.wheel(0,-180)
 await page.waitForFunction(()=>document.querySelector('#zoom').textContent==='−')
 await page.click('#zoom')
 await page.click('#hood')
 await page.waitForTimeout(1300)
 assert.equal(await page.getAttribute('#hood','aria-pressed'),'true')
 await page.screenshot({path:'test-output/hood.jpg'})
 await page.click('[aria-label="Next EDITION"]')
 assert.match(await page.innerText('#status'),/Preview/)
 await page.click('#done')
 assert.equal(await page.innerText('#ride'),'R4 TURBO')
 await page.click('#go')
 await page.click('#pause')
 await page.click('#home')
 assert.equal(await page.innerText('#title'),'FROSTPEAK')
 await page.setViewportSize({width:390,height:844})
 await page.waitForTimeout(1700)
 await page.screenshot({path:'test-output/portrait-menu.jpg'})
 await page.click('#openGarage')
 await page.waitForTimeout(600)
 await page.screenshot({path:'test-output/portrait-bay.jpg'})
 assert.deepEqual(errors,[])
 console.log('Intro, automatic camera, drag, zoom, hood, preview, pause and return passed.')
} finally {await browser.close()}
