const path=require('node:path'), fs=require('node:fs')
const root=path.join(__dirname,'..')
const read=f=>fs.readFileSync(path.join(root,f),'utf8')
const images=new Map()
const css=read('game.css').replace(/url\((assets\/[a-z]+\.jpg)\)/g,(_,f)=>{
 if(!images.has(f))images.set(f,fs.readFileSync(path.join(root,f)).toString('base64'))
 return 'url(data:image/jpeg;base64,'+images.get(f)+')'
})
const html=read('index.html')
 .replace('<!-- embedded cards -->',()=>'<script id="bundled-cards" type="application/json">'+read('cards.json').replaceAll('<','\\u003c')+'</script>')
 .replace('<link rel="stylesheet" href="game.css">',()=>'<style>'+css+'</style>')
 .replace(/<script src="([a-z]+\.js)"><\/script>/g,(_,f)=>'<script>\n'+read(f).replaceAll('</script','<\\/script')+'</script>')
require('../portraits.js')
for(const name of ['relics','board','cover','spells',...Portraits.sheets]){
 if(!images.has('assets/'+name+'.jpg'))throw Error('未嵌入 '+name)
}
if(html.includes('script src=')||html.includes('url(assets/'))throw new Error('资源未完整嵌入')
const out=path.join(root,'命途对决.html')
fs.writeFileSync(out,html)
console.log('独立版',out,(Buffer.byteLength(html)/1024/1024).toFixed(2),'MiB')
