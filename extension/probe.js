// Injected into the top frame's isolated world. Never read form values or return text.
;(() => {
  if (globalThis.rdiProbe) return
  const root = () => document.scrollingElement || document.documentElement
  const round = Math.round
  const box = (el) => {
    const { x, y, width, height } = el.getBoundingClientRect()
    return [x, y, width, height].map(round)
  }
  const visible = (el) =>
    el.checkVisibility({ opacityProperty: true, visibilityProperty: true }) &&
    el.clientWidth + el.clientHeight + el.getBoundingClientRect().width > 0
  // Structural paths contain only HTML tags and sibling indices. No IDs or attributes.
  function path(el) {
    const steps = []
    for (; el && el !== document.documentElement; el = el.parentElement) {
      let tag = el.localName
      if (!/^[a-z][a-z0-9]*$/.test(tag)) tag = '*'
      let n = 1
      for (let s = el.previousElementSibling; s; s = s.previousElementSibling)
        if (tag === '*' || s.localName === tag) n++
      steps.push(tag + (tag === '*' ? ':nth-child(' : ':nth-of-type(') + n + ')')
    }
    return (
      'html' +
      steps
        .reverse()
        .map((s) => '>' + s)
        .join('')
    )
  }
  const find = (key) => key && document.querySelector(key)
  const control =
    'button,a[href],select,textarea,input:not([type=hidden]),[role=button],[role=link],[role=checkbox],[role=tab]'
  function covered(el, r) {
    if (
      !el.matches(control) ||
      el.matches(':disabled') ||
      r.width < 8 ||
      r.height < 8 ||
      r.left < 0 ||
      r.top < 0 ||
      r.bottom > innerHeight ||
      r.right > document.documentElement.clientWidth
    )
      return null
    let blocked = 0
    for (const [u, v] of [
      [0.5, 0.5],
      [0.24, 0.3],
      [0.76, 0.3],
      [0.24, 0.7],
      [0.76, 0.7],
    ]) {
      const top = document.elementFromPoint(r.left + u * r.width, r.top + v * r.height)
      if (!top || el.contains(top) || top.contains(el) || top.closest('label')?.control === el)
        continue
      blocked++
    }
    return blocked
  }
  function clipped(el, c) {
    if (
      el.matches('input,textarea,select,svg,canvas,video,img') ||
      el.clientWidth <= 2 ||
      el.clientHeight <= 2 ||
      c.clip !== 'auto' ||
      c.webkitLineClamp !== 'none' ||
      c.textOverflow === 'ellipsis'
    )
      return null
    const x = /hidden|clip/.test(c.overflowX) ? el.scrollWidth - el.clientWidth : 0
    const y = /hidden|clip/.test(c.overflowY) ? el.scrollHeight - el.clientHeight : 0
    return Math.max(x, y, 0)
  }
  function contained(el) {
    for (let a = el.parentElement; a && a !== document.body; a = a.parentElement) {
      const c = getComputedStyle(a)
      if (c.overflowX !== 'visible' || c.position === 'fixed') return true
    }
    return false
  }
  function describe(el) {
    if (!el) return ''
    const part = (e) => (e.localName.includes('-') ? 'component' : e.localName)
    return [el.parentElement, el].filter(Boolean).map(part).join(' › ')
  }
  const size = () => [
    innerWidth,
    innerHeight,
    scrollX,
    scrollY,
    devicePixelRatio,
    visualViewport?.scale,
    visualViewport?.offsetLeft,
    visualViewport?.offsetTop,
  ]
  const overflow = () => Math.max(0, root().scrollWidth - root().clientWidth)
  function scan() {
    const extra = overflow(),
      edge = document.documentElement.clientWidth
    let best,
      score = Infinity,
      limited = false
    const clips = [],
      blocks = [],
      nodes = document.body?.getElementsByTagName('*') || []
    const rtl = getComputedStyle(root()).direction === 'rtl'
    for (let i = 0; i < nodes.length; i++) {
      if (i >= 12000) {
        limited = true
        break
      }
      const el = nodes[i]
      if (!(el instanceof HTMLElement) || !el.getClientRects().length) continue
      const r = el.getBoundingClientRect()
      if (r.width <= 2 || r.height <= 2) continue
      const c = getComputedStyle(el)
      if (
        c.visibility !== 'visible' ||
        Number(c.opacity) === 0 ||
        (c.position === 'fixed' && r.bottom < 0)
      )
        continue
      const beyond = rtl ? -r.left - scrollX : r.right + scrollX - edge
      if (
        extra > 0 &&
        beyond > 0 &&
        c.position !== 'fixed' &&
        Math.abs(beyond - extra) < score &&
        !contained(el) &&
        visible(el)
      ) {
        best = el
        score = Math.abs(beyond - extra)
      }
      if (r.bottom <= 0 || r.top >= innerHeight || r.right <= 0 || r.left >= innerWidth) continue
      if (clips.length < 12) {
        const n = clipped(el, c)
        if (n > 1 && visible(el))
          clips.push({ kind: 'clip', value: n, key: path(el), label: describe(el) })
      }
      if (blocks.length < 12 && c.pointerEvents !== 'none') {
        const n = covered(el, r)
        if (n >= 3 && visible(el))
          blocks.push({ kind: 'cover', value: n, key: path(el), label: describe(el) })
      }
    }
    const items = extra
      ? [
          {
            kind: 'wide',
            value: extra,
            key: path(best || root()),
            label: best ? describe(best) : 'Page',
          },
        ]
      : []
    return {
      size: size(),
      items: items.concat(clips, blocks),
      limited: limited || clips.length === 12 || blocks.length === 12,
    }
  }
  let last = '',
    changed = performance.now(),
    mark
  globalThis.rdiProbe = ({ op, key, kind }) => {
    if (op === 'settle') {
      const k = JSON.stringify([...size(), root().scrollWidth, root().scrollHeight])
      if (last !== k) {
        last = k
        changed = performance.now()
      }
      return { size: size(), ready: performance.now() - changed >= 200 }
    }
    if (op === 'scan') return scan()
    const el = find(key)
    if (!el || !visible(el)) return null
    if (op === 'locate') {
      el.scrollIntoView({ block: 'center', inline: 'nearest', behavior: 'instant' })
      mark?.cancel()
      mark = el.animate([{ outline: '3px solid #fa4a29', outlineOffset: '-3px' }], {
        duration: 2300,
        fill: 'none',
      })
      return true
    }
    if (op === 'measure') {
      const r = el.getBoundingClientRect()
      const c = getComputedStyle(el)
      if (
        r.width < 1 ||
        r.height < 1 ||
        r.bottom <= 0 ||
        r.top >= innerHeight ||
        r.left >= innerWidth ||
        r.right <= 0
      )
        return null
      if (kind === 'cover' && c.pointerEvents === 'none') return null
      const value = kind === 'wide' ? overflow() : kind === 'clip' ? clipped(el, c) : covered(el, r)
      return { value, box: box(el), size: size(), label: describe(el) }
    }
  }
})()
