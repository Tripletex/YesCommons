import { test } from 'node:test'
import assert from 'node:assert/strict'
import { TEXTS } from '../src/page/texts'

test('the page has every text in both Norwegian and English', () => {
  assert.deepEqual(Object.keys(TEXTS.en).sort(), Object.keys(TEXTS.no).sort())
})
