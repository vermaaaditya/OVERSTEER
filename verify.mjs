import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:960,height:560}})
page.on('pageerror',e=>console.log('ERROR',e.message.slice(-800)))
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(-600))})
await page.goto(pathToFileURL(resolve('Oversteer.html')).href,{timeout:60000})
await page.waitForFunction(()=>!!document.querySelector('#go')?.onclick);await page.waitForTimeout(1600)
await page.screenshot({path:'menu2.jpg'})
await page.evaluate(()=>document.querySelector('#openGarage').click())
await page.evaluate(()=>{
 document.querySelector('#choices button').click()
 document.querySelector('#rim').previousElementSibling.click()
 if(document.querySelector('#rim').textContent!=='Glacier')throw Error('Sculta rim selection')
 const p=document.querySelector('#paint');p.value='#1453aa';p.dispatchEvent(new Event('input'))
 document.querySelector('#done').click()
 const saved=JSON.parse(localStorage.getItem('r4'))
 if(saved.wing!==1||saved.paint!=='#1453aa')throw Error('save failed')
 document.querySelector('#openGarage').click()
})
await page.waitForTimeout(750)
await page.screenshot({path:'garage.jpg'})
await page.evaluate(()=>{document.querySelector('#done').click();document.querySelector('#go').click()})
await page.evaluate(()=>{
 const names=[]
 for(let i=0;i<5;i++){document.querySelector('#camera').click();names.push(document.querySelector('#camera').textContent)}
 if(new Set(names).size!==5)throw Error('camera')
})
await page.keyboard.down('w')
await page.waitForTimeout(1800)
await page.screenshot({path:'race2.jpg'})
console.log(await page.locator('#hud').innerText())
await page.keyboard.press('Escape')
await page.locator('#title').waitFor({state:'visible'})
await page.keyboard.press('r')
await page.keyboard.up('w')
await page.waitForTimeout(550)
console.log('Restart:',await page.locator('#timer').innerText())
await page.setViewportSize({width:390,height:844})
await page.evaluate(()=>{document.querySelector('#pause').click();document.querySelector('#openGarage').click()})
await page.screenshot({path:'mobile.jpg'})
}finally{await browser.close()}