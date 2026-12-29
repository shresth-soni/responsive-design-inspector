import { titles, describe, dims, ticket, verification, record, cropArea } from './core.mjs'
const $ = (id) => document.getElementById(id)
const tabId = Number(new URLSearchParams(location.search).get('tab'))
const target = { tabId }
const modal = $('dialog'),
  content = $('content')
let documentId,
  win,
  latest,
  historySizes = [],
  savedMode = false,
  locked = false,
  paused = '',
  lastDraw = '',
  lastScan = 0
let ignored = new Set(),
  saved = [],
  generation = 0
const el = (tag, text = '', cls = '') => {
  const n = document.createElement(tag)
  n.textContent = text
  n.className = cls
  return n
}
function icon(name) {
  const ns = 'http://www.w3.org/2000/svg',
    s = document.createElementNS(ns, 'svg'),
    use = document.createElementNS(ns, 'use')
  s.setAttribute('aria-hidden', 'true')
  use.setAttribute('href', 'icons.svg#' + name)
  s.append(use)
  return s
}
document.querySelectorAll('[data-icon]').forEach((n) => n.prepend(icon(n.dataset.icon)))
function button(text, glyph, fn, cls = '') {
  const n = el('button', text, cls)
  if (glyph) n.prepend(icon(glyph))
  n.onclick = async () => {
    if (n.disabled) return
    n.disabled = true
    try {
      await fn(n)
    } catch (e) {
      notice(e.message || 'Try again on the inspected page.')
    } finally {
      n.disabled = false
    }
  }
  return n
}
function notice(text) {
  const n = $(modal.open ? 'feedback' : 'status')
  n.textContent = text
  n.hidden = !text
}
function open(title, ...nodes) {
  generation++
  $('title').textContent = title
  content.replaceChildren(...nodes)
  $('feedback').hidden = true
  if (!modal.open) modal.showModal()
  modal.scrollTop = 0
}
$('close').onclick = () => modal.close()
modal.onclose = () => {
  generation++
  content.replaceChildren()
  lastScan = 0
}
$('info').onclick = () =>
  open(
    'Inspect a layout',
    el(
      'p',
      '1. On a regular website, open the menu or view you want to test. Resize that window or use Responsive mode in Chrome DevTools.',
    ),
    el(
      'p',
      '2. Pause at each size. Scroll to check visible content and controls. Use Locate to see a suspected element. Dismiss intentional designs with Ignore.',
    ),
    el(
      'p',
      '3. Copy a report or save a check. To verify later, open the same page, start the inspector and choose Saved. Restore the original state and size.',
    ),
    el(
      'p',
      'Checks cover the main document. Frames, shadow trees and custom widgets can be missed. Review suggestions before reporting. Close this window to stop.',
      'note',
    ),
  )
function unavailable() {
  return new Error('Open the original page and click the extension again.')
}
async function active() {
  const t = await chrome.tabs.get(tabId).catch(() => null)
  if (!t) throw new Error('The inspected tab closed. Click the extension on another page.')
  if (!t.active || t.discarded) throw new Error('Return to the inspected tab to resume.')
  if (!/^https?:/.test(t.url || ''))
    throw new Error(
      'Open a regular website and click the extension there. Internal pages and the Web Store cannot be inspected.',
    )
  return t.windowId
}
async function probe(op, f = {}) {
  const [r] = await chrome.scripting.executeScript({
    target: documentId ? { tabId, documentIds: [documentId] } : target,
    func: (args) => globalThis.rdiProbe?.(args),
    args: [{ op, key: f.key || '', kind: f.kind || '' }],
  })
  if (!r || r.documentId !== documentId || r.result === undefined) throw unavailable()
  return r.result
}
async function setup() {
  const [r] = await chrome.scripting.executeScript({ target, files: ['probe.js'] })
  if (!r?.documentId) throw unavailable()
  if (r.documentId !== documentId) {
    ignored.clear()
    historySizes = []
    latest = null
    lastDraw = ''
    lastScan = 0
    documentId = r.documentId
  }
}
const fingerprint = (f) => [f.key, f.kind, f.w, f.h].join('|')
function displaySize([w, h]) {
  $('dimensions').replaceChildren(w + ' ', el('span', '×'), ' ' + h + ' ', el('small', 'px'))
  $('pointer').style.left = Math.min(100, w / 12.8) + '%'
}
function state(text, live = false) {
  $('live').textContent = text
  $('live').classList.toggle('active', live)
}
async function poll(force = false) {
  if (locked || modal.open) return
  locked = true
  try {
    win = await active()
    if (!documentId) await setup()
    let check
    try {
      check = await probe('settle')
    } catch {
      await setup()
      check = await probe('settle')
    }
    if (modal.open) return
    displaySize(check.size)
    paused = ''
    if (!check.ready) {
      state('Measuring')
      lastScan = 0
      if (latest) {
        latest = null
        render()
      }
      return
    }
    if (!force && Date.now() - lastScan < 2300) return
    const data = await probe('scan')
    if (modal.open) return
    if (JSON.stringify(data.size) !== JSON.stringify(check.size)) {
      lastScan = 0
      return
    }
    const [w, h] = data.size
    latest = data.items.map((f) => ({ ...f, w, h, doc: documentId }))
    lastScan = Date.now()
    const dim = dims({ w, h })
    historySizes = [dim, ...historySizes.filter((v) => v !== dim)].slice(0, 8)
    $('hint').textContent = data.limited
      ? 'Partial scan. Large pages and long finding lists are capped.'
      : 'Resize to test another width. Scroll to check more controls.'
    state('Live', true)
    render()
  } catch (e) {
    state('Paused')
    paused = /^(Open|Return|The inspected)/.test(e.message)
      ? e.message
      : 'Access unavailable. Click the extension on a regular website to reconnect.'
    latest = null
    lastScan = 0
    $('hint').textContent = paused
    render()
  } finally {
    locked = false
  }
}
function empty(title, note, symbol) {
  const n = el('div', '', 'empty')
  n.append(icon(symbol), el('h3', title), el('p', note))
  return n
}
function render(force = false) {
  const items = (latest || []).filter((f) => !ignored.has(fingerprint(f)))
  $('count').textContent = items.length
  $('total').textContent = saved.length
  $('history').hidden = savedMode || !historySizes.length
  $('find').setAttribute('aria-pressed', String(!savedMode))
  $('stored').setAttribute('aria-pressed', String(savedMode))
  const key = JSON.stringify([
    items,
    savedMode,
    saved,
    paused,
    !!latest,
    ignored.size,
    historySizes,
  ])
  if (!force && key === lastDraw) return
  lastDraw = key
  $('sizes').replaceChildren(...historySizes.map((v) => el('span', v)))
  const list = $('list')
  list.replaceChildren()
  if (savedMode) {
    if (!saved.length)
      list.append(
        empty(
          'No saved checks',
          'Choose Save for recheck on a finding to revisit it after a fix.',
          'bookmark',
        ),
      )
    for (const f of saved) list.append(row(f, true))
  } else {
    if (paused) list.append(empty('Inspection paused', paused, 'circle-help'))
    else if (!latest)
      list.append(
        empty('Checking the layout', 'Pause at the size you want to inspect.', 'scan-line'),
      )
    else if (!items.length)
      list.append(
        empty(
          'No visible issues flagged',
          'Scroll to check more of the page or try a different width.',
          'circle-check',
        ),
      )
    else items.forEach((f) => list.append(row(f, false)))
    if (ignored.size)
      list.append(
        button('Restore ignored (' + ignored.size + ')', null, () => {
          ignored.clear()
          render()
        }),
      )
  }
}
function row(f, stored) {
  const entry = el('section', '', 'entry'),
    item = el('div', '', 'item'),
    body = el('div'),
    title = el('div', '', 'line'),
    tools = el('div', '', 'tools')
  const badge = el('span', '', 'badge ' + (stored ? 'saved' : f.kind))
  badge.append(
    icon(stored ? 'bookmark' : { wide: 'move-horizontal', clip: 'crop', cover: 'layers' }[f.kind]),
  )
  title.append(
    el('h3', stored ? f.name : titles[f.kind]),
    el(
      'span',
      stored ? (f.fixed ? 'Verified' : 'Saved') : f.kind === 'wide' ? 'Measured' : 'Review',
      'tag ' + (stored ? 'good' : f.kind),
    ),
  )
  body.append(
    title,
    el('p', stored ? dims(f) + ' px · ' + describe(f) : describe(f) + ' · ' + f.label, 'detail'),
  )
  item.append(badge, body)
  entry.append(item, tools)
  if (stored) {
    tools.append(
      button('Recheck', 'scan-line', () => recheck(f), 'primary'),
      button('Delete', 'trash-2', () =>
        open(
          'Delete saved check?',
          el('p', f.name),
          button('Delete check', 'trash-2', () => change(f, true), 'danger'),
        ),
      ),
    )
  } else {
    const ignore = button(
      '',
      'x',
      () => {
        ignored.add(fingerprint(f))
        render()
      },
      'icon',
    )
    ignore.title = 'Ignore at this size'
    ignore.setAttribute('aria-label', ignore.title)
    tools.append(
      button('Locate', 'locate', async () => {
        await ensure(f)
        if (!(await probe('locate', f))) throw unavailable()
        notice('Highlighted on the inspected page.')
        lastScan = 0
      }),
      button('Report', 'copy', () => report(f), 'primary'),
      button('Save', 'bookmark', () => save(f)),
      ignore,
    )
    tools.children[2].title = 'Save for recheck'
  }
  return entry
}
async function ensure(f) {
  if ((await active()) !== win || (f.doc && f.doc !== documentId)) throw unavailable()
}
async function measure(f) {
  await ensure(f)
  return probe('measure', f)
}
async function change(f, remove = false) {
  if (remove) await chrome.storage.local.remove(f.id)
  else await chrome.storage.local.set({ [f.id]: f })
  modal.close()
  view(true)
}
function save(f) {
  const label = el('label', 'Check name'),
    name = el('input')
  name.value = titles[f.kind] + ' · ' + f.label
  name.maxLength = 72
  label.append(name)
  open(
    'Save for recheck',
    label,
    el('p', dims(f) + ' px · ' + describe(f)),
    el(
      'p',
      'Only the name, size, check, measurement and structural element path are saved on this device. Use a name without private details. Screenshots and URLs stay out.',
      'note',
    ),
    button(
      'Save for recheck',
      'bookmark',
      async () => {
        if (!name.value.trim()) return notice('Name this check first.')
        await change({ ...record(f, name.value), id: crypto.randomUUID(), created: Date.now() })
      },
      'primary',
    ),
  )
  name.select()
}
async function recheck(f) {
  const result = await measure(f).catch(() => null),
    verdict = verification(f, result)
  const note = el('p', 'Original · ' + dims(f) + ' px · ' + describe(f), 'note')
  const current = el(
    'p',
    result
      ? 'Current · ' +
          dims({ w: result.size[0], h: result.size[1] }) +
          ' px' +
          (result.value != null ? ' · ' + describe({ ...f, value: result.value }) : '')
      : 'No matching visible element.',
  )
  const retry = button('Check again', 'refresh-cw', () => recheck(f))
  if (verdict === 'unknown') {
    open(
      'Couldn’t verify',
      el('h3', f.name),
      note,
      current,
      el(
        'p',
        'Restore the same page, size and visible element. If the structure changed, inspect it again as a new check.',
      ),
      retry,
    )
    return
  }
  const locate = button('Locate', 'locate', () => probe('locate', f))
  const actions = el('div', '', 'tools')
  actions.append(locate, retry)
  open(
    verdict === 'review' ? 'Confirm the fix' : 'Still detected',
    el('h3', f.name),
    note,
    current,
    actions,
  )
  if (verdict === 'review') {
    const label = el('label', ' I checked the same element and page state.'),
      checkbox = el('input')
    checkbox.type = 'checkbox'
    label.prepend(checkbox)
    const submit = button(
      'Mark verified',
      'check',
      async () => {
        const next = await measure(f).catch(() => null)
        if (
          !checkbox.checked ||
          verification(f, next) !== 'review' ||
          JSON.stringify(next) !== JSON.stringify(result)
        )
          return recheck(f)
        await change({ ...f, fixed: Date.now() })
      },
      'primary',
    )
    submit.disabled = true
    checkbox.onchange = () => (submit.disabled = !checkbox.checked)
    content.append(label, submit)
  } else if (f.fixed)
    content.append(button('Reopen issue', null, () => change({ ...f, fixed: null })))
}
async function report(f) {
  const label = el('label', 'Report text'),
    area = el('textarea')
  area.value = ticket(f)
  label.append(area)
  const actions = el('div', '', 'tools')
  const copy = button(
    'Copy report',
    'copy',
    async () => {
      try {
        await navigator.clipboard.writeText(area.value)
        notice('Report copied. Add the image separately if needed.')
      } catch {
        area.select()
        notice('Press Ctrl+C or ⌘C to copy the selected report.')
      }
    },
    'primary',
  )
  const shot = button('Add screenshot', 'camera', async () => {
    const id = generation
    notice('Checking the visible area…')
    try {
      const canvas = await capture(f)
      if (id !== generation) {
        if (modal.open && shot.isConnected)
          notice('Tab changed. Return to the original page and try again.')
        return
      }
      const remove = button('Remove image', 'x', () => {
        canvas.remove()
        imageActions.remove()
        shot.hidden = false
        notice('')
      })
      const imageActions = el('div', '', 'tools')
      imageActions.append(
        button('Download PNG', 'download', () => {
          const a = el('a')
          a.href = canvas.toDataURL()
          a.download = 'layout-' + f.w + 'px.png'
          a.click()
        }),
        remove,
      )
      shot.hidden = true
      content.append(canvas, imageActions)
      notice('Review the highlighted crop for private details before sharing.')
    } catch {
      if (shot.isConnected)
        notice(
          'Couldn’t confirm this capture. Restore the same visible issue, avoid pinch zoom and retry. You can still copy the report.',
        )
    }
  })
  actions.append(copy, shot)
  open(
    'Report issue',
    label,
    el(
      'p',
      'Edit the steps to describe the page state. Optional capture uses the visible tab, crops locally and saves only when downloaded.',
      'note',
    ),
    actions,
  )
}
async function capture(f) {
  const before = await measure(f)
  if (!before || before.value !== f.value || verification(f, before) !== 'present' || !modal.open)
    throw unavailable()
  const url = await chrome.tabs.captureVisibleTab(win, { format: 'png' })
  const after = await measure(f)
  if (JSON.stringify(before) !== JSON.stringify(after)) throw unavailable()
  const img = new Image()
  img.src = url
  await img.decode()
  const crop = cropArea(before, img.naturalWidth, img.naturalHeight)
  if (!crop) throw unavailable()
  const { sx, sy, sw, sh, frame } = crop
  const canvas = el('canvas')
  canvas.width = sw
  canvas.height = sh
  const ctx = canvas.getContext('2d')
  ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh)
  ctx.strokeStyle = '#ff4527'
  ctx.lineWidth = 3
  ctx.strokeRect(...frame)
  return canvas
}
function view(stored) {
  savedMode = stored
  notice('')
  render(true)
}
$('find').onclick = () => view(false)
$('stored').onclick = () => view(true)
$('scan').onclick = () => {
  view(false)
  lastScan = 0
  poll(true)
}
async function readSaved() {
  saved = Object.values(await chrome.storage.local.get(null))
    .filter((f) => f.id)
    .sort((a, b) => b.created - a.created)
  render()
}
chrome.storage.local.onChanged.addListener(readSaved)
chrome.tabs.onActivated.addListener(({ windowId }) => {
  if (windowId === win) {
    generation++
    lastScan = 0
    poll()
  }
})
await readSaved()
await poll()
setInterval(() => poll(), 380)
