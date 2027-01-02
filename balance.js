'use strict';
(() => {
 // Per point. Repeated effects use an explicit two-trigger estimate.
 const keyword={嘲讽:.4,突进:.6,冲锋:1.4,屏障:.9,隐匿:.7,汲取:.7,致命:.8,反击:.6,锁敌:-.5,过愈:.4,燃魂:.5,猎杀:.5}
 const weight={攻击:1,生命:1,伤害:.9,治疗:.4,护盾:.45,抽牌:1.4,推演:.2,自伤:-.55,削弱:.7,侵蚀:.65,追加:.6,减费:1,磨牌:.35,额外护盾:.24,额外抽牌:.7,追加攻击:.5,追加生命:.5}
 const action={draw:1.4,damage:.9,area:1.8,heal:.4,shield:.45,self:-.55,buff:4,burn:1.2,burnAll:2.4,scry:.2,mana:1.2,attackUp:1,rallySurvivor:.65,healthUp:1,strike:.9,splash:.9,sweep:2,shieldT:.45,healT:.4,buffT:2,weakenT:.45,burnT:1,erodeT:.6,iceT:1,shockT:1.6,windT:1.15,freezeT:1.4,summon:2.2,discard:.7,shieldAll:1.2,healAll:.8,buffAll:4,weakenAll:1}
 // These cards depend on both boards or on hidden information.
 const situational={annihilate:6,purgeCreated:4,melt:2,dissonance:3,ignite:2,swallow:7,scramble:2,betray:4,quake:1}
 const round=n=>Math.round(n*10)/10
 function evaluate(c,boost=false){
  const d=Forge.render(c),r=c.params,cost=c.cost+(boost?d.extra:0),budget=2*cost+1
  const body=d.atk+d.hp,keys=Forge.keywords(d.kw).reduce((n,k)=>n+(keyword[k]||0),0)
  const notes=[]
  let effects=0
  if(c.native){
   for(const [k,n] of Object.entries(r)){
    if(k==='伤害'&&c.id===50||k==='抽牌'&&c.id===53)continue
    const mult=(k==='伤害'&&[17,28,30,31,77,90].includes(c.id))?2:1
    effects+=(weight[k]||0)*n*mult
   }
   if('受伤伤害' in r)effects+=.45*(r.受伤伤害-r.伤害)
   if('破盾伤害' in r)effects+=.45*(r.破盾伤害-r.伤害)
   if(r.里程){
    const cycles=(c.id===50?8:4)/r.里程
    effects+=cycles*(c.id===50?3*(r.伤害*.9+r.燃烧*1.2):r.加冕攻击+r.抽牌*1.4)
    notes.push('加冕按 '+(c.id===50?8:4)+' 点累计伤害折算，注意连续触发')
   }
   if(d.type==='祝福'){
    effects*=r.次数||2
    effects-=(r.激活||0)*(r.次数||0)*.8
    notes.push('祝福按可用次数或两次触发估计')
   }
   if([32,39,66].includes(d.id))effects+=c.id===66?.8:1.6
   if(boost)effects+=(r.强化抽牌||0)*1.4+(r.强化伤害||0)*.9+(r.强化侵蚀||0)*.65
   if(/随机|若|选择一项|宇宙/.test(d.text))notes.push('随机、条件和分支需结合牌组复核')
   if([51,56,57,60,61,62,63,85].includes(c.id)||!Object.keys(r).length&&!keys)notes.push('特殊机制未完整计价')
  }
  for(const e of c.effects)effects+=effectValue(e)*(e.when==='crown'?4/r.里程:1)
  if(c.effects.some(e=>e.when==='crown'))notes.push('加冕按 8 点累计伤害估算')
  if(c.target==='ally'&&c.effects.some(e=>e.action==='strike'))notes.push('对友方造成的伤害也可用于触发反击')
  if(c.effects.some(e=>Object.hasOwn(Forge.journey,e.action))||c.aeonSkills||c.effects.some(e=>Object.hasOwn(Forge.passives,e.action)||Object.hasOwn(situational,e.action)))notes.push('特殊机制未完整计价')
  if(c.effects.some(e=>e.action==='custom'))notes.push('自定义效果需人工复核')
  if(c.effects.some(e=>!['play','death','crown'].includes(e.when)))notes.push('持续效果按两次触发估计')
  const value=round(body+keys+effects),delta=round(value-budget)
  const score=Math.max(0,Math.round(100-Math.abs(delta)/Math.max(3,budget)*100))
  const label=notes.includes('特殊机制未完整计价')||notes.includes('自定义效果需人工复核')?'需人工复核':Math.abs(delta)<=Math.max(1,budget*.2)?'接近预算':delta>0?'可能偏强':'可能偏弱'
  return {name:d.name,mode:boost?'强化':'基础',cost,budget,body,keys:round(keys),effects:round(effects),value,delta,score,label,notes}
 }
 function effectValue(e){if(e.action==='custom')return 0;if(Forge.passives[e.action])return 2*action[Forge.passives[e.action].action]*e.n;return situational[e.action]??(action[e.action]??0)*e.n*(['play','death'].includes(e.when)?1:2)}
 function suggest(c,boost=false){
  const r=evaluate(c,boost),tips=[]
  if(r.label==='需人工复核'||Math.abs(r.delta)<1)return {...r,tips}
  const strong=r.delta>0
  const room=strong?10-r.cost:r.cost
  const step=Math.min(room,Math.max(1,Math.round(Math.abs(r.delta)/2)))
  if(step>0)tips.push('费用 '+r.cost+' → '+(r.cost+(strong?step:-step))+'（'+(strong?'+':'-')+'预算 '+step*2+'）')
  const remain=Math.abs(r.delta)-step*2
  if(remain>0){
   const bodyLabel='攻击/生命'
   const bodyMax=Math.max(0,(c.atk||0)+(c.hp||0)-1)
   if(bodyMax>0)tips.push('或 '+bodyLabel+' 合计 '+(strong?'-':'+')+Math.min(bodyMax,Math.ceil(remain)))
  }
  const rows=(c.effects||[]).map((e,i)=>({e,i,value:effectValue(e)})).filter(x=>x.value>0).sort((a,b)=>b.value-a.value)
  if(rows.length){
   const {e,i}=rows[0]
   const label=(e.when==='play'&&c.type==='法术'?'施放':Forge.triggers[e.when])+'·'+Forge.actions[e.action].replaceAll('{n}',e.n)
   if(strong){
    if(e.n>1)tips.push('或效果 #'+(i+1)+'（'+label+'）：'+e.n+' → '+(e.n-1))
    else tips.push('或移除效果 #'+(i+1)+'（'+label+'）')
   }else{
    tips.push('或效果 #'+(i+1)+'（'+label+'）：'+e.n+' → '+(e.n+1))
   }
  }
  return {...r,tips}
 }
 function ideas(cards){return cards.map(c=>{const s=suggest(c);return {id:c.id,name:s.name,mode:s.mode,cost:s.cost,budget:s.budget,value:s.value,delta:s.delta,score:s.score,label:s.label,notes:s.notes,tips:s.tips}}).filter(r=>r.tips.length).sort((a,b)=>Math.abs(b.delta)-Math.abs(a.delta))}
 globalThis.estimateCard=evaluate
 globalThis.suggestCard=suggest
 globalThis.balanceSuggestions=ideas
})()
