// Every text the app shows must be translated in every language, with the same {placeholders}.
import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import de from './de.json'
import es from './es.json'
import fr from './fr.json'
import hi from './hi.json'
import italian from './it.json'
import te from './te.json'

const SRC = join(__dirname, '..')
const BS = String.fromCharCode(92)
const STR = `('(?:[^'${BS}${BS}]|${BS}${BS}.)*'|"(?:[^"${BS}${BS}]|${BS}${BS}.)*")`
const unquote = (literal) => literal.slice(1, -1).split(`${BS}'`).join("'").split(`${BS}"`).join('"')

function sourceFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return ['test', 'locales'].includes(name) ? [] : sourceFiles(path)
    return /\.jsx?$/.test(name) && !/\.test\.|TestPanel|main\.jsx|setupTests/.test(name) ? [path] : []
  })
}

function englishTexts() {
  const keys = new Set(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'default', 'granted', 'denied', 'unsupported', 'Hold…'])
  for (const file of sourceFiles(SRC)) {
    const src = readFileSync(file, 'utf8')
    for (const m of src.matchAll(new RegExp(`${BS}b(?:t|mark)${BS}(${BS}s*` + STR, 'g'))) keys.add(unquote(m[1]))
    for (const m of src.matchAll(new RegExp(`${BS}bplural${BS}([^,]+,${BS}s*` + STR + `,${BS}s*` + STR, 'g'))) {
      keys.add(unquote(m[1]))
      keys.add(unquote(m[2]))
    }
    if (file.endsWith('pip.js')) {
      const code = src.split('\n').filter((l) => !/^\s*(\/\/|\/\*)/.test(l)).join('\n')
      for (const m of code.matchAll(new RegExp(STR, 'g'))) {
        const text = unquote(m[1])
        if (/\s/.test(text) && !text.startsWith('./')) keys.add(text)
      }
    }
  }
  return [...keys]
}

const placeholders = (s) => (s.match(/\{\w+\}/g) || []).sort().join(',')
const keys = englishTexts()

describe.each([
  ['German', de],
  ['French', fr],
  ['Italian', italian],
  ['Spanish', es],
  ['Hindi', hi],
  ['Telugu', te],
])('%s', (_, dict) => {
  it('translates every text the app shows', () => {
    expect(keys.length).toBeGreaterThan(200)
    expect(keys.filter((k) => !(k in dict))).toEqual([])
  })

  it('keeps the same placeholders and has nothing left over', () => {
    expect(Object.entries(dict).filter(([k, v]) => placeholders(k) !== placeholders(v)).map(([k]) => k)).toEqual([])
    expect(Object.keys(dict).filter((k) => !keys.includes(k))).toEqual([])
  })
})
