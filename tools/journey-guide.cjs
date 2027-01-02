'use strict'
const fs=require('node:fs')
const path=require('node:path')
require('../rules.js')
const cards=require('../cards.json').filter(c=>!c.deleted&&c.expansion==='踏上旅途')
const tips={
 毁灭:'刃能把本回合第一次受伤转为群攻和自疗。对方英雄即将被击破时，优先让饮月打出高额主击，再让轻伤害吃到易伤加成。',
 智识:'用权杖检索终结技并减费，留一个格子给神君。落雷会在回合结束时重新选取存活敌人，先清场可以让更多落雷命中英雄。',
 同谐:'先让主力攻击，再用「舞！舞！舞！」或布洛妮娅拉回行动机会。队友的追击每回合仅触发一次，安排好第一次攻击的目标。',
 存护:'三月七能同时净化和加盾。符玄存活时其他随从受到的伤害由她承担，群攻前尽量给符玄补盾。',
 巡猎:'为彦卿预留四格，冰剑会先出手。需要素裳再动时，选择她自身能够击杀的目标。追击补刀不会触发主攻者再动。',
 虚无:'先用银狼植入弱点或让桑博叠风化，再由卡芙卡引爆。引爆不会消耗层数，让后续自然结算仍有收益。',
 丰饶:'留意白花之刻的剩余次数。罗刹入场时英雄已经低于 15 点生命会立刻治疗一次。藿藿更适合在手里有低费牌时上场。',
 中立:'用嘲讽保护主力，用追击放大攻击收益。衍生物只能通过效果或脚本登场，不能直接放进卡组。'
}
const paths=DB.decks.map(d=>d.path).concat('中立')
const fmt=v=>String(v).replaceAll('|','&#124;').replaceAll('\n','<br>')
const line=items=>'| '+items.map(fmt).join(' | ')+' |'
const out=['# 踏上旅途 · 对战手册','',
 '大厅的「饮月试炼」是一回合教学。普通对战和首领挑战从换牌开始。点击英雄旁的命途图标查看回响，长按场上随从查看状态。','',
 '灼烧（燃烧）在受影响角色所属方的回合结束时，先按当前层数造成伤害，再减少 1 层。若没有新增或净化，3 层灼烧会依次造成 3、2、1 点伤害。卡芙卡或桂乃芬立即引爆时保留层数。','',
 '## 推荐预组','',line(['命途','预组','打法','回响']),'| --- | --- | --- | --- |']
for(const d of DB.decks)out.push(line([d.path,d.name,d.desc,DB.powers[d.path]]))
out.push('','## 首领行动预告','','首领会正常出牌和攻击。下表是额外行动，在首领回合抽牌前结算，第九回合回到第一步。召唤仍受七格场地上限限制。','',
 line(['首领','所用预组','第 3 回合','第 5 回合','第 7 回合']),'| --- | --- | --- | --- | --- |')
for(const b of DB.encounters)out.push(line([b.name,DB.decks[b.deck].name,...b.script.map(s=>s[0])]))
out.push('','- **末日兽**　尽早处理引擎，避免它持续叠盾。末日兽随从的部件保护只拦截直接攻击，法术仍可指向本体。',
 '- **寒潮之母**　在冻结前让高攻主力出手，或留一张净化给它。',
 '- **虫群围城**　幼蛰虫死后会孵出次蛰虫。第七回合前留好第二次清场。','',
 '## 牌表','',
 '按主命途分组，共 '+cards.length+' 张。编号沿用编辑器。攻防栏依次表示攻击和生命，预组列显示收录这张牌的预组命途。','')
for(const p of paths){
 const items=cards.filter(c=>c.path===p).sort((a,b)=>a.cost-b.cost||a.id-b.id)
 out.push('### '+p+' · '+items.length+' 张','',tips[p],'',line(['编号','牌名','费用','类型','攻防','效果','预组']),'| ---: | --- | ---: | --- | --- | --- | --- |')
 for(const c of items){
  const decks=DB.decks.filter(d=>d.cards.includes(c.id)).map(d=>d.path).join('、')
  out.push(line([c.id,c.name,c.cost,c.type,c.hp?c.atk+'/'+c.hp:'—',c.text,decks||'—']))
 }
 out.push('')
}
out.push('## 额外召唤物','','账账和神君由战斗引擎生成，不额外占用图鉴卡位。','')
for(const t of DB.tokens.filter(t=>[9001,9002].includes(t.id)))out.push('- **'+t.name+'**　'+t.atk+'/'+t.hp+'　'+t.text)
fs.writeFileSync(path.join(__dirname,'../design/journey.md'),out.join('\n')+'\n')
console.log('已生成设计手册，共 '+cards.length+' 张牌')
