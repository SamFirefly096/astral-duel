'use strict'
const fs=require('node:fs')
const path=require('node:path')
require('../rules.js')
require('../model.js')
const cards=require('../cards.json').filter(c=>!c.deleted&&c.expansion==='踏上旅途')
const tips={
 毁灭:'刃能把本回合第一次受伤转为群攻和自疗。对方英雄即将被击破时，优先让饮月打出高额主击，再让轻伤害吃到易伤加成。',
 智识:'用权杖检索终结技并减费，留一个格子给神君。落雷会在回合结束时重新选取存活敌人，先清场可以让更多落雷命中英雄。',
 同谐:'先让主力攻击，再用「舞！舞！舞！」或布洛妮娅拉回行动机会。队友的追击每回合仅触发一次，安排好第一次攻击的目标。',
 存护:'三月七能同时净化和加盾。符玄存活时其他随从受到的伤害由她承担，群攻前尽量给符玄补盾。',
 巡猎:'为彦卿预留四格，冰剑会先出手。需要素裳再动时，选择她自身能够击杀的目标。追击补刀不会触发主攻者再动。',
 虚无:'先用银狼植入弱点或让桑博叠风化，再由卡芙卡引爆。引爆不会消耗层数，让后续自然结算仍有收益。',
 丰饶:'留意白花之刻的剩余次数。罗刹入场时英雄已经低于 15 点生命会立刻治疗一次。藿藿更适合在手里有低费牌时上场。',
 欢愉:'用开盖有奖补伤害，或用末日狂欢给敌方随从施加感电。回响本身有随机性，先规划保底动作。',
 记忆:'先用回响冻结关键目标。体验的富翁能在回响结算后立刻命中被冻结的随从。',
 中立:'用嘲讽保护主力，用追击放大攻击收益。衍生物只能通过效果或脚本登场，不能直接放进卡组。'
}
const playable=Object.keys(DB.powers)
const paths=[...new Set([...DB.decks.map(d=>d.path),...playable,'中立'])]
const fmt=v=>String(v).replaceAll('|','&#124;').replaceAll('\n','<br>')
const line=items=>'| '+items.map(fmt).join(' | ')+' |'
const out=['# 踏上旅途 · 对战手册','',
 '[设计原则与规划](principles.md) · [对战测试](playtest.md) · [六包版本树](expansion-tree.md)','',
 '在大厅选择「谜题试炼」，可从任意一关开始。每关均需在一个回合内获胜，可查看提示、重试或选择下一关。普通对战和首领挑战从换牌开始。点击英雄旁的命途图标查看回响，长按场上随从查看状态。','',
 '灼烧（燃烧）在受影响角色所属方的回合结束时，先按当前层数造成伤害，再减少 1 层。若没有新增或净化，3 层灼烧会依次造成 3、2、1 点伤害。卡芙卡或桂乃芬立即引爆时保留层数。','',
 '## 谜题试炼','',line(['关卡','命途','教学要点','局面提示']),'| --- | --- | --- | --- |']
for(const [i,t] of DB.trials.entries())out.push(line([(i+1)+' · '+t.name,t.path,t.topic,t.lesson]))
out.push('','## 关键词','','本表与游戏内的规则词表同步。入场和特殊召唤的讨论进度见[设计原则](principles.md)。','',line(['关键词','结算']),'| --- | --- |')
for(const [k,v] of Object.entries(DB.keywords))out.push(line([DB.keywordTitles[k]||k,v]))
out.push('','### 兼容词与其他动作','','下表保留旧卡用语。开发中扩展的文字稿仍需逐张接入引擎。','',line(['用语','含义']),'| --- | --- |')
for(const [k,v] of Object.entries({...DB.legacyKeywords,复起:'按长生处理。',双击:'随从在己方回合可以攻击两次。英雄可以发动两次回响，每次照常付费。',立即行动:'随从获得冲锋并恢复一次行动机会。英雄重置本回合的回响。'}))out.push(line([k,v]))
out.push('','## 祝福','','每条命途有三张传说祝福，每张占用一个场地格。按牌面底部的命途特性归类。中立祝福可由任意命途携带。','',line(['命途特性','构筑归属','祝福一','祝福二','祝福三']),'| --- | --- | --- | --- | --- |')
for(const path of [...playable,...Forge.extraPaths]){
 const group=cards.filter(c=>c.type==='祝福'&&c.traits===path)
 if(group.length!==3)throw Error(path+' 祝福数量错误')
 out.push(line([path,group[0].path,...group.map(c=>c.name.replace('回响构音：','')+'（'+c.cost+'费）')]))
}
out.push('','## 裂界形态','','将原型放入初始牌组，再用错位编码或完整复演转化手牌。转化只改变最左侧的一个合法目标，不能转为当前形态。新形态按自己的费用减2，找不到目标时抽1张。也可直接用裂界侵蚀或封存快照获取衍生物。','',
 '例如，自动机兵·灰熊可以在错误和完整形态间转化。虚卒·践踏者只有错误形态。转化不等于打出，仍要付费才能从手牌登场。','',
 '## 推荐预组','',line(['命途','预组','打法','回响']),'| --- | --- | --- | --- |')
for(const d of DB.decks)out.push(line([d.path,d.name,d.desc,DB.powers[d.path]]))
for(const p of playable.filter(p=>!DB.decks.some(d=>d.path===p)))out.push(line([p,'自组',tips[p],DB.powers[p]]))
out.push('','## 首领行动预告','','首领会正常出牌和攻击。下表是额外行动，在首领回合抽牌前结算，第九回合回到第一步。召唤仍受七格场地上限限制。','',
 line(['首领','所用预组','第 3 回合','第 5 回合','第 7 回合']),'| --- | --- | --- | --- | --- |')
for(const b of DB.encounters)out.push(line([b.name,DB.decks[b.deck].name,...b.script.map(s=>s[0])]))
out.push('','- **末日兽**　尽早处理引擎，避免它持续叠盾。末日兽随从的部件保护只拦截直接攻击，法术仍可指向本体。',
 '- **寒潮之母**　在冻结前让高攻主力出手，或留一张净化给它。',
 '- **虫群围城**　幼蛰虫死后会孵出次蛰虫。第七回合前留好第二次清场。','',
 '## 牌表','',
 '按主命途分组，共 '+cards.length+' 张。编号沿用编辑器。攻防栏依次表示攻击和生命，预组列显示收录这张牌的预组命途。','')
if(cards.some(c=>!paths.includes(c.path)))throw Error('存在未收录的主命途')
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
