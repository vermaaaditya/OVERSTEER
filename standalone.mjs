import fs from 'node:fs'
const html=fs.readFileSync('dist/index.html','utf8')
fs.writeFileSync('Oversteer.html','\ufeff'+html.replace(/<script [^>]*src="([^"]+)"[^>]*><\/script>/,(_,src)=>'<script type="module">'+fs.readFileSync('dist'+src,'utf8')+'</script>')+'\n<!--\n'+fs.readFileSync('JOLT-LICENSE.txt','utf8')+'\n-->')
