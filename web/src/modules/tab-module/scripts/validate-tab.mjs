import assert from 'node:assert/strict'
import { renderTab, TAB_PHRASE } from '../theory.ts'

assert.deepEqual(TAB_PHRASE.map((note) => note.name), ['C', 'D', 'G', 'A'])
const tab = renderTab(TAB_PHRASE)
assert.match(tab, /A\|-3--5------\|/)
assert.match(tab, /D\|-------5--7\|/)
console.log('TAB checks passed')
