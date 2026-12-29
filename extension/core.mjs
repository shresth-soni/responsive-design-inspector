export const titles = {
  wide: 'Horizontal overflow',
  clip: 'Clipped content',
  cover: 'Obstructed control',
}
export const expected = {
  wide: 'The page fits without scrolling sideways.',
  clip: 'The content stays readable within its container.',
  cover: 'The control is visible and usable.',
}
export const describe = ({ kind, value }) =>
  kind === 'wide'
    ? value + ' px of page overflow'
    : kind === 'clip'
      ? value + ' px may be clipped'
      : value + ' of 5 points covered'
export const dims = ({ w, h }) => w + ' × ' + h
export function ticket(f) {
  return [
    titles[f.kind] + ' at ' + dims(f) + ' CSS px',
    '',
    'Steps to reproduce',
    '1. Open the affected page at ' + dims(f) + ' CSS px.',
    '2. Check ' + f.label + ' in the same page state.',
    '',
    'Observed — ' + describe(f) + '.',
    'Expected — ' + expected[f.kind],
  ].join('\n')
}
export function verification(f, m) {
  if (!m || m.size[0] !== f.w || m.size[1] !== f.h || m.label !== f.label || m.value == null)
    return 'unknown'
  return m.value > (f.kind === 'cover' ? 2 : f.kind === 'clip' ? 1 : 0) ? 'present' : 'review'
}
export function record(f, name) {
  return {
    name: name.trim().slice(0, 72),
    kind: f.kind,
    key: f.key,
    label: f.label,
    value: f.value,
    w: f.w,
    h: f.h,
  }
}
export function cropArea(
  { box: [x, y, w, h], size: [width, height, , , dpr, zoom, left, top] },
  iw,
  ih,
) {
  if (
    zoom !== 1 ||
    left ||
    top ||
    Math.abs(iw - width * dpr) > 2 ||
    Math.abs(ih - height * dpr) > 2 ||
    x >= width ||
    y >= height ||
    x + w <= 0 ||
    y + h <= 0
  )
    return null
  const scale = iw / width
  const sx = Math.max(0, Math.floor((x - 24) * scale)),
    sy = Math.max(0, Math.floor((y - 24) * scale))
  const sw = Math.min(iw - sx, Math.ceil((w + 48) * scale), 1800),
    sh = Math.min(ih - sy, Math.ceil((h + 48) * scale), 1080)
  if (sw < 5 || sh < 5) return null
  const x1 = Math.max(2, x * scale - sx),
    y1 = Math.max(2, y * scale - sy)
  return {
    sx,
    sy,
    sw,
    sh,
    frame: [
      x1,
      y1,
      Math.min(sw - 2, (x + w) * scale - sx) - x1,
      Math.min(sh - 2, (y + h) * scale - sy) - y1,
    ],
  }
}
