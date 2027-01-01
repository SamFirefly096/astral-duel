const fs=require('node:fs'),path=require('node:path')
require('../rules.js')
require('../model.js')
require('../balance.js')
const args=process.argv.slice(2)
const file=args.find(a=>a.endsWith('.json'))||path.join(__dirname,'..','cards.json')
const filter=args.find(a=>!a.endsWith('.json'))||''
try{
 const cards=JSON.parse(fs.readFileSync(file,'utf8').replace(/^\uFEFF/,''))
 DB.derivatives=cards.filter(c=>c&&c.kind==='衍生物')
 Forge.validate(cards)
 const chosen=cards.filter(c=>!c.deleted).filter(c=>!filter||c.key===filter||c.path===filter||c.name.includes(filter)||String(c.id)===filter)
 if(!chosen.length)throw Error('没有匹配的卡牌')
 const rows=chosen.flatMap(c=>[suggestCard(c),...(c.extra&&c.native?[suggestCard(c,true)]:[])])
 console.table(rows.map(r=>({卡牌:r.name,模式:r.mode,费用:r.cost,预算:r.budget,身材:r.body,关键词:r.keys,效果:r.effects,总估值:r.value,差额:r.delta,贴合度:r.score,参考:r.label,建议:r.tips.join('；')||r.label})))
 if(filter)for(const r of rows)if(r.notes.length)console.log(r.name,r.mode,r.notes.join('。'))
 console.log('贴合度只衡量与费用预算的距离；建议为可选调整，需结合实战。持续效果按两次触发估算。')
}catch(e){console.error(e.message);process.exitCode=1}
