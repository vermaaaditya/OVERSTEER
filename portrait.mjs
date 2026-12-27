import {chromium} from 'playwright'
import {pathToFileURL} from 'node:url'
import {resolve} from 'node:path'
const browser=await chromium.launch({executablePath:'C:/Program Files/Google/Chrome/Application/chrome.exe',args:['--enable-unsafe-swiftshader']})
try{
const page=await browser.newPage({viewport:{width:390,height:844}})
page.on('pageerror',e=>console.log('ERROR',e.message.slice(-800)))
page.on('console',m=>{if(m.type()==='error'||m.type()==='warning')console.log(m.text().slice(-600))})
await page.goto(pathToFileURL(resolve('Oversteer.html')).href,{timeout:60000})
await page.waitForTimeout(1600)
await page.evaluate(()=>document.querySelector('#openGarage').click());await page.waitForTimeout(900);await page.screenshot({path:'mobile.jpg'});console.log('portrait verified')}finally{await browser.close()}