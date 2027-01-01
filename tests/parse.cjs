const assert = require('node:assert/strict')
require('../rules.js')
require('../model.js')
Forge.install(require('../cards.json'))

;(async () => {
  const { buildParseSystemPrompt, extractJson, normalizeParseResult } = await import('../server/lib/parse.js')
  const minion = DB.source.find((card) => card.name === '杰帕德')
  const spell = DB.source.find((card) => card.id === 137)
  const tokenList = [...DB.tokens, ...(DB.derivatives || [])]
  const context = (card) => ({ forge: Forge, tokens: tokenList, card })

  // Plain strike with a selected target.
  {
    const result = normalizeParseResult(
      { target: 'enemy', effects: [{ when: 'play', action: 'strike', n: 2, target: 'chosen' }] },
      context(minion),
    )
    assert.deepEqual(result.effects, [{ when: 'play', action: 'strike', n: 2, target: 'chosen' }])
    assert.equal(result.target, 'enemy')
  }

  // Chinese trigger/action aliases and a trigger with a fixed random target.
  {
    const result = normalizeParseResult(
      { target: '', effects: [{ when: '攻击后', action: 'strike', n: 1, target: '随机敌方角色' }] },
      context(minion),
    )
    assert.deepEqual(result.effects, [{ when: 'attack', action: 'strike', n: 1, target: 'randomEnemy' }])
    assert.equal(result.target, '')
  }

  // A spell with a persistent ability must target a friendly minion.
  {
    const result = normalizeParseResult(
      { target: '', effects: [{ when: 'start', action: 'mana', n: 1 }] },
      context(spell),
    )
    assert.equal(result.target, 'ally')
    assert.deepEqual(result.effects, [{ when: 'start', action: 'mana', n: 1 }])
  }

  // A selected target for minion-only actions is narrowed to a minion target.
  {
    const result = normalizeParseResult(
      { target: 'foe', effects: [{ when: 'play', action: 'buffT', n: 1, target: 'chosen' }] },
      context(minion),
    )
    assert.equal(result.target, 'enemy')
  }

  // A missing selected target is inferred the same way the engine would.
  {
    const result = normalizeParseResult(
      { target: '', effects: [{ when: 'play', action: 'strike', n: 1, target: 'chosen' }] },
      context(minion),
    )
    assert.equal(result.target, 'character')
  }

  // Unknown actions are discarded; a result with no valid rows is rejected.
  assert.throws(
    () => normalizeParseResult({ target: '', effects: [{ when: 'play', action: 'invented', n: 1 }] }, context(minion)),
    /未能通过校验/,
  )
  // Summon requires a real token from rules.js.
  {
    const result = normalizeParseResult(
      { target: '', effects: [{ when: 'play', action: 'summon', n: 1, token: 'hsr-t-1204-75c4b320' }] },
      context(minion),
    )
    assert.equal(result.effects[0].token, 'hsr-t-1204-75c4b320')
    assert.throws(
      () => normalizeParseResult({ target: '', effects: [{ when: 'play', action: 'summon', n: 1, token: 'missing' }] }, context(minion)),
      /未能通过校验/,
    )
  }
  // Summon also accepts a card classified as 衍生物, which is how 末日兽 summons 反物质引擎.
  {
    const result = normalizeParseResult(
      { target: '', effects: [{ when: 'play', action: 'summon', n: 1, token: 'hsr-e-8013141' }] },
      context(minion),
    )
    assert.equal(result.effects[0].token, 'hsr-e-8013141')
  }
  // More than six effects are truncated to the engine limit.
  {
    const result = normalizeParseResult(
      { target: '', effects: Array.from({ length: 7 }, () => ({ when: 'play', action: 'draw', n: 1 })) },
      context(minion),
    )
    assert.equal(result.effects.length, 6)
    assert(result.warnings.some((text) => text.includes('超过 6 条')))
  }
  // Custom paths preserve label/custom, validate against the DSL, and can infer a chosen target.
  {
    const example = {
      label: '若目标敌方随从的攻击力不低于3，则将其消灭',
      custom: [{ do: 'if', cond: { and: [{ exists: 'target' }, { gte: [{ stat: 'atk', of: 'target' }, 3] }] }, then: [{ do: 'destroy', to: 'target' }] }],
    }
    const result = normalizeParseResult(
      { target: 'enemy', effects: [{ when: 'play', action: 'custom', n: 1, target: 'chosen', ...example }] },
      context(minion),
    )
    assert.equal(result.target, 'enemy')
    assert.deepEqual(result.effects, [{ when: 'play', action: 'custom', n: 1, target: 'chosen', ...example }])
    const inferred = normalizeParseResult(
      { target: '', effects: [{ when: 'play', action: 'custom', n: 1, label: '造成己方手牌数的伤害', custom: [{ do: 'strike', to: 'target', n: { count: 'ownHand' } }] }] },
      context(minion),
    )
    assert.equal(inferred.effects[0].target, 'chosen')
    assert.equal(inferred.target, 'character')
    assert(inferred.warnings.some((text) => text.includes('target')))
  }
  // Invalid custom programs are dropped; the error reports why.
  assert.throws(
    () => normalizeParseResult(
      { target: '', effects: [{ when: 'play', action: 'custom', n: 1, label: '坏路径', custom: [{ do: 'annihilate' }] }] },
      context(minion),
    ),
    /未能通过校验.*自定义路径/,
  )
  // The custom DSL uses a sandboxed instruction whitelist, never arbitrary code.
  assert.doesNotThrow(() => Forge.validateCustomRow({
    label: '测试',
    custom: [{ do: 'if', cond: { gte: [{ count: 'allyMinions' }, 2] }, then: [{ do: 'draw', n: 1 }] }],
  }))
  assert.throws(
    () => Forge.validateCustomRow({ label: '测试', custom: [{ do: 'forEach', from: 'enemyMinions', as: 'u', body: [{ do: 'strike', to: 'nobody', n: 1 }] }] }),
    /自定义路径/,
  )

  // Markdown-fenced JSON from the model still parses.
  assert.deepEqual(extractJson('```json\n{"target":"","effects":[]}\n```'), { target: '', effects: [] })
  // A spell's play trigger is 施放, never 登场; the target alias also accepts 施放目标.
  {
    const result = normalizeParseResult(
      { target: 'enemy', effects: [{ when: 'play', action: 'custom', n: 1, target: '施放目标', label: '造成1点伤害', custom: [{ do: 'strike', to: 'target', n: 1 }] }] },
      context(minion),
    )
    assert.equal(result.effects[0].target, 'chosen')
  }
  // The prompt advertises the current action list and summon tokens.
  const prompt = buildParseSystemPrompt({
    forge: Forge,
    tokens: tokenList,
    card: minion,
    allowed: Forge.allowed(minion),
  })
  assert(prompt.includes('strike') && prompt.includes('draw') && prompt.includes('hsr-t-1204-75c4b320'))
  assert(prompt.includes('hsr-e-8013141') && prompt.includes('反物质引擎（2.4）'))
  assert(prompt.includes(minion.name))
  assert(prompt.includes('【自定义路径 custom】'))
  assert(!prompt.includes('- custom：'))
  const spellPrompt = buildParseSystemPrompt({
    forge: Forge,
    tokens: tokenList,
    card: spell,
    allowed: Forge.allowed(spell),
  })
  assert(spellPrompt.includes('play：施放（play）'))
  assert(!spellPrompt.includes('play：登场（play）'))
  assert(spellPrompt.includes('法术牌的 play 行在牌面、摘要和标签里一律写「施放」'))

  console.log('OK • AI parse normalization, whitelist, trigger aliases, and prompt catalog')
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
