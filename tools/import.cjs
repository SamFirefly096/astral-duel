const fs = require('node:fs'), path = require('node:path'), assert = require('node:assert/strict')
const root = path.resolve(__dirname,'..')
const file = fs.readdirSync(root).find(f=>f.startsWith('命途卡牌工坊_') && f.endsWith('.md'))
if(!file) throw new Error('请将原始 Markdown 放在项目根目录')
const buf = Buffer.alloc(1024 * 512)
const fd = fs.openSync(path.join(root,file),'r')
fs.readSync(fd, buf)
fs.closeSync(fd)
const src=buf.toString('utf8').replaceAll('\r','').split('## 5. 星穹铁道数据库')[0]
const lines=section=>src.split('### '+section)[1].split('\n### ')[0].split('\n').filter(l=>l.startsWith('| ') && !l.startsWith('|---')).slice(1).map(l=>l.slice(1,-1).split('|').map(c=>c.trim()))
const powers=Object.fromEntries(lines('2.3 ').slice(0,-1))
const keywords=Object.fromEntries(lines('2.4 ').map(l=>[l[1],l[3]]))
const cards=[null], ids={}
for(const [,idx,name,body] of src.split('## 4. 经典卡组')[0].matchAll(/^#### (\d{3})\. (.+?)\n([\s\S]*?)(?=<a id=|$END|$(?![\s\S]))/gm)){
 const f=Object.fromEntries([...body.matchAll(/^- (.+?)：(.*)$/gm)].map(m=>[m[1],m[2].replace(/<br>/g,'\n').replaceAll('\\_','_')]))
 const id=+idx
 assert.equal(id,cards.length)
 ids[f['卡牌 ID']]=id
 cards.push({id,key:f['卡牌 ID'],name,type:f.类别[0],path:f.命途,rarity:f.稀有度,cost:+f.费用,atk:+f.攻击力,hp:+f.生命值,
   group:f.派系,tags:f.流派,kw:f.关键词,text:f.卡牌文本,extra:+f.爆能强化消耗,boost:f.爆能强化文本||'',field:f.战场模式,uses:+f.每局次数,set:f.扩展包||'核心系列',source:f['版本 / 来源']})
}
const decks=src.split(/^### 4\.\d+ /m).slice(1).map((s,i)=>{
 const [path,name]=s.split('\n')[0].split(' · ')
 const cards=[...s.matchAll(/^\| (\d+) \| \[.*?\]\(#card-(.*?)\)/gm)].flatMap(m=>Array(+m[1]).fill(ids[m[2]]))
 assert.equal(cards.length,30)
 assert(cards.every(Boolean))
 return {name,path,desc:s.match(/- 说明：(.*)/)[1],cards,art:i}
})
assert.equal(cards.length,107)
assert.equal(decks.length,4)
assert.equal(Object.keys(powers).length,10)
assert.equal(Object.keys(keywords).length,26)
const data=require('./prepare.cjs')({cards,decks,powers,keywords})
// A new import must not overwrite edits to the live database.
const dist=process.argv.includes('--init')?root:path.join(root,'.check','import')
fs.mkdirSync(dist,{recursive:true})
fs.writeFileSync(path.join(dist,'cards.json'),JSON.stringify(data.cards,null,2)+'\n')
fs.writeFileSync(path.join(dist,'rules.js'),'globalThis.DB = '+JSON.stringify(data.rules,null,2)+'\n')
console.log(dist)
console.log('已导入',cards.length-1,'张牌和',decks.length,'副卡组')
