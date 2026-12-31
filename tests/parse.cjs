const assert = require('node:assert/strict')
require('../rules.js')
require('../model.js')
Forge.install(require('../cards.json'))

;(async () => {
  const { buildParseSystemPrompt, extractJson, normalizeParseResult } = await import('../server/lib/parse.js')
  const minion = DB.source.find((card) => card.name === '杰帕德')
  const spell = DB.source.find((card) => card.id === 137)
  const context = (card) => ({ forge: Forge, tokens: DB.tokens, card })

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
  // More than six effects are truncated to the engine limit.
  {
    const result = normalizeParseResult(
      { target: '', effects: Array.from({ length: 7 }, () => ({ when: 'play', action: 'draw', n: 1 })) },
      context(minion),
    )
    assert.equal(result.effects.length, 6)
    assert(result.warnings.some((text) => text.includes('超过 6 条')))
  }
  // Markdown-fenced JSON from the model still parses.
  assert.deepEqual(extractJson('```json\n{"target":"","effects":[]}\n```'), { target: '', effects: [] })
  // The prompt advertises the current action list and summon tokens.
  const prompt = buildParseSystemPrompt({
    forge: Forge,
    tokens: DB.tokens,
    card: minion,
    allowed: Forge.allowed(minion),
  })
  assert(prompt.includes('strike') && prompt.includes('draw') && prompt.includes('hsr-t-1204-75c4b320'))
  assert(prompt.includes(minion.name))

  console.log('OK • AI parse normalization, whitelist, trigger aliases, and prompt catalog')
})().catch((error) => {
  console.error(error)
  process.exitCode = 1
})
