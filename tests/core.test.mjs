import test from 'node:test'
import assert from 'node:assert/strict'
import { record, ticket, cropArea, verification } from '../extension/core.mjs'
const f = {
  kind: 'wide',
  key: 'html>body:nth-of-type(1)',
  label: 'main › section',
  w: 430,
  h: 932,
  value: 18,
  text: 'personal',
  url: 'secret',
  screenshot: 'image data',
}
const m = { label: f.label, box: [20, 50, 100, 60], size: [430, 932, 0, 0, 2, 1, 0, 0], value: 0 }
test('Save only the permitted fields', () =>
  assert.deepEqual(Object.keys(record(f, 'test')), [
    'name',
    'kind',
    'key',
    'label',
    'value',
    'w',
    'h',
  ]))
test('Report omits raw text, path and URL', () => {
  assert.doesNotMatch(ticket(f), /personal|secret|nth-of|image data/)
  assert.match(ticket(f), /430 × 932/)
})
test('A changed target, missing measurement or different viewport cannot verify', () => {
  for (const n of [
    null,
    { ...m, label: 'div' },
    { ...m, size: [431, 932] },
    { ...m, size: [430, 910] },
    { ...m, value: null },
  ])
    assert.equal(verification(f, n), 'unknown')
  assert.equal(verification(f, m), 'review')
  assert.equal(verification(f, { ...m, value: 18 }), 'present')
})
test('Three blocked points trigger review as a possible obstruction', () => {
  assert.equal(verification({ ...f, kind: 'cover' }, { ...m, value: 3 }), 'present')
  assert.equal(verification({ ...f, kind: 'cover' }, { ...m, value: 1 }), 'review')
})
test('Capture refuses inconsistent scale and offscreen target', () => {
  assert.equal(cropArea(m, 430, 932), null)
  assert.equal(cropArea({ ...m, box: [450, 0, 10, 10] }, 860, 1864), null)
  assert.equal(cropArea(m, 860, 1864).sy, 52)
})
