const fs=require('node:fs'),path=require('node:path')
require('../rules.js')
require('../model.js')
require('../balance.js')
const args=process.argv.slice(2)
const file=args.find(a=>a.endsWith('.json'))||path.join(__dirname,'..','cards.json')
const filter=args.find(a=>!a.endsWith('.json'))||''
try{
 const cards=Forge.validate(JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,'')))
 const chosen=cards.filter(c=>!filter||c.key===filter||c.name.includes(filter)||String(c.id)===filter)
 if(!chosen.length)throw Error('没有匹配的卡牌')
 const rows=chosen.flatMap(c=>[estimateCard(c),...(c.extra&&c.native?[estimateCard(c,true)]:[])])
 console.table(rows.map(r=>({卡牌:r.name,模式:r.mode,费用:r.cost,预算:r.budget,身材:r.body,关键词:r.keys,效果:r.effects,总估值:r.value,差额:r.delta,贴合度:r.score,参考:r.label})))
 if(filter)for(const r of rows)if(r.notes.length)console.log(r.name,r.mode,r.notes.join('。'))
 console.log('贴合度只衡量与费用预算的距离。特殊机制、条件与多次触发仍需人工复核。')
}catch(e){console.error(e.message);process.exitCode=1}
