#!/usr/bin/env node
'use strict';
const fs=require('node:fs'),path=require('node:path');
const root=path.join(__dirname,'..');
require(path.join(root,'rules.js'));
require(path.join(root,'model.js'));
require(path.join(root,'balance.js'));
const args=process.argv.slice(2);
const write=args.includes('--write');
const filter=args.find(a=>!a.startsWith('--'))||'';
try{
 const cards=JSON.parse(fs.readFileSync(path.join(root,'cards.json'),'utf8').replace(/^\uFEFF/,''));
 DB.derivatives=cards.filter(c=>c&&c.kind==='衍生物');
 Forge.validate(cards);
 const chosen=cards.filter(c=>!c.deleted).filter(c=>!filter||c.key===filter||c.name.includes(filter)||String(c.id)===filter||c.path===filter||String(c.version)===filter);
 if(!chosen.length)throw Error('没有匹配的卡牌');
 const rows=balanceSuggestions(chosen);
 const strong=rows.filter(r=>r.delta>0).length,weak=rows.filter(r=>r.delta<0).length;
 console.log('共 '+chosen.length+' 张；偏强 '+strong+' 张，偏弱 '+weak+' 张，其余接近预算。');
 for(const r of rows.slice(0,30))console.log((r.delta>0?'+':'' )+r.delta+'  '+r.name+'（'+r.cost+' 费，'+r.label+'）: '+r.tips.join('；'));
 if(rows.length>30)console.log('… 其余 '+(rows.length-30)+' 张'+(write?'已包含在 balance-suggestions.md':'可用 --write 写入 balance-suggestions.md'));
 if(write){
  const lines=['# 卡牌平衡建议','','由 `tools/suggest.cjs` 按当前估值模型生成。2×战技点+1 为预算；持续效果按两次触发估算，随机、条件与分支仍需实战复核。','','当前选择 '+chosen.length+' 张；偏强 '+strong+' 张，偏弱 '+weak+' 张，其余 '+Math.max(0,chosen.length-rows.length)+' 张接近预算。','','| 名称 | 类型 | 命途 | 版本 | 费用 | 估值 | 差额 | 参考 | 建议 |','| --- | --- | --- | --- | ---: | ---: | ---: | --- | --- |'];
  for(const r of rows){
   const c=chosen.find(x=>x.id===r.id);
   lines.push('| '+r.name+' | '+({随从:'随从',法术:'法术',祝福:'祝福',衍生物:'衍生物'}[c.type]||c.type)+' | '+(c.path||'')+' | '+(c.version||'')+' | '+r.cost+' | '+r.value+' | '+(r.delta>0?'+':'')+r.delta+' | '+r.label+' | '+r.tips.join('；')+' |');
  }
  fs.writeFileSync(path.join(root,'balance-suggestions.md'),lines.join('\n')+'\n');
  console.log('已写入 balance-suggestions.md');
 }
}catch(e){console.error(e.message);process.exitCode=1}
