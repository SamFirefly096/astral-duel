'use strict'
const assert=require('node:assert/strict')
const fs=require('node:fs')
const path=require('node:path')
require('../rules.js')
require('../portraits.js')
const all=require('../cards.json')
// The workshop assigns new drafts IDs above 10001. Only shipped units and
// explicitly illustrated additions have a dedicated asset in this build.
const cards=all.filter(c=>!c.deleted&&(!c.key.startsWith('custom-')||c.id===10001||Portraits.byId.has(c.id)))
const css=fs.readFileSync(path.join(__dirname,'../game.css'),'utf8')
const owned=new Map(),sizes=new Map()
const {byId,sheets,motif}=Portraits
const slotKey=slot=>[slot.name,slot.col,slot.row].join('-')
const needed=c=>c.type==='随从'||c.type==='衍生物'||/^hsr-[cs]-/.test(c.key)
const targets=[...cards.filter(needed),...DB.tokens,...[108,109,110].map(id=>({id}))]
for(const c of targets){
 const tile=byId.get(c.id)
 assert(tile,'缺失立绘 #'+c.id+' '+c.name)
 const {name,cols,rows,col,row}=tile
 assert(sheets.has(name))
 assert(col>=0&&col<cols&&row>=0&&row<rows,c.id+' 图位越界')
 const key=slotKey(tile)
 assert(!owned.has(key),key+' 同时用于 '+owned.get(key)+' 和 '+c.id)
 owned.set(key,c.id)
 if(sizes.has(name))assert.deepEqual(sizes.get(name),[cols,rows])
 sizes.set(name,[cols,rows])
}
for(const c of cards.filter(c=>!needed(c))){
 const m=motif(c.id)
 assert(m.col>=0&&m.row>=0&&m.col<m.cols&&m.row<m.rows,'未知图案 '+c.id)
 assert(!owned.has(slotKey(m)),c.id+' 复用了人物或单位立绘')
}
for(const name of sheets){
 const file='assets/'+name+'.jpg'
 assert(css.includes('url('+file+')'),'未加载 '+file)
 assert(fs.statSync(path.join(__dirname,'..',file)).size>5000,'丢失图集 '+file)
}
for(const x of [...DB.decks,...DB.encounters])assert(byId.has(x.hero),'未配置英雄 '+x.name)
assert.equal(byId.get(674).name,'aeons')
assert.equal(byId.get(689).name,'aeons')
// Unlike the other four action sheets, the fifth uses its own character order.
const castEX=[113,118,121,135,324,411,430,475,289,294,333,349,356,412,458,514,686,477,133,674]
for(const c of cards.filter(c=>c.key.startsWith('hsr-s-'))){
 const src=all.find(v=>v.key===c.sourceKey)
 assert(src,c.name+' 缺少角色来源')
 const a=byId.get(src.id),b=byId.get(c.id)
 if(b.name==='castex')assert.equal(castEX[b.row*b.cols+b.col],src.id,c.name+' 终结技与角色不符')
 else assert.deepEqual(b,{...a,name:a.name+'x'},c.name+' 终结技图位与人物不符')
}
console.log('OK • '+owned.size+' 套独立插画，含 '+cards.filter(c=>c.key.startsWith('hsr-c-')).length+' 张角色、'+cards.filter(c=>c.key.startsWith('hsr-s-')).length+' 张终结技。无缺失或复用。')
