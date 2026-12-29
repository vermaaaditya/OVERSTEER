import fs from 'node:fs'
const html=fs.readFileSync('dist/index.html','utf8').replaceAll('\r\n','\n')
const bundle=html.replace(/<script [^>]*src="([^"]+)"[^>]*><\/script>/,(_,src)=>{
 const code=fs.readFileSync('dist'+src,'utf8').replace(/\/assets\/[\w-]+\.mp3/g,
  path=>'data:audio/mpeg;base64,'+fs.readFileSync('dist'+path).toString('base64'))
 return '<script type="module">'+code+'</script>'
})
const notices=['JOLT-LICENSE.txt','node_modules/howler/LICENSE.md'].map(path=>fs.readFileSync(path,'utf8')).join('\n')
fs.writeFileSync('dist/THIRD-PARTY-NOTICES.txt',notices)
fs.writeFileSync('Oversteer.html','\ufeff'+bundle.trimEnd()+'\n<!--\n'+notices+'\n-->')
