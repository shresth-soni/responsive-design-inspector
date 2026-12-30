# Why a checkout scrolls sideways at 430px but fits at 390px and 768px

The total fits at both phone and tablet presets. Drag the viewport between them and the price slides off the right edge. Here is a deliberately broken [checkout fixture](tests/checkout.html) you can use to reproduce the problem.

![The order summary under inspection at 430 CSS pixels](assets/inspect.png)

## Reproduce the failure

From the repository root, run `python -m http.server 8000 --bind 127.0.0.1 --directory tests`. Open [the local checkout](http://127.0.0.1:8000/checkout.html) in Chrome. In DevTools, switch the device toolbar to Responsive and set the viewport to **430 × 740** at 100% zoom.

The relevant rules reduce to this example.

```css
* { box-sizing: border-box; }
body { margin: 0; }
main { padding: 24px; }
@media (min-width: 410px) and (max-width: 460px) {
  #total { width: calc(100vw - 6px); }
}
```

At 430px, the inner width of the padded container is 382px. The row is 424px wide and starts at x = 24. Its right edge lands at 448px. That explains the **18px of page overflow** even though the row is narrower than the viewport.

## Measure before changing CSS

Run this in the DevTools console on the sample page.

```js
{
  const root = document.documentElement;
  const total = document.querySelector('#total');
  console.table({
    available: root.clientWidth,
    documentWidth: root.scrollWidth,
    totalRight: total.getBoundingClientRect().right,
    extra: root.scrollWidth - root.clientWidth
  });
}
```

Disable the width declaration on `#total` in the Styles panel. The block-level flex container now fills its parent automatically. Run the measurement again. Hiding overflow on the body would conceal the scroll while leaving the price outside the visible area.

| Width in CSS pixels | Expected extra width before | Expected extra width after |
| --- | ---: | ---: |
| 390, 409 | 0 | 0 |
| 410, 430, 460 | 18 | 0 |
| 461, 768 | 0 | 0 |

These expectations assume the viewport has no reserved scrollbar gutter. Measure the actual available width on your machine.

## Verify the other two failures separately

At 430px the delivery label is still clipped and a shipping notice covers the order button. A zero horizontal overflow measurement cannot catch either problem. In Elements, add the class `fixed` to the sample’s body to disable all three deliberate defects. Check that the delivery message is readable and the button is unobstructed.

![Comparing a saved check with the current measurement](assets/verify.png)

**A useful bug report** — “Checkout, 430 × 740, standard delivery. The total ends at x = 448 and requires 18px of sideways scrolling. Disabling the viewport-based width on #total removes the overflow. Recheck at 409, 410, 430, 460 and 461px.”

I built [Responsive Design Inspector](https://chromewebstore.google.com/detail/gcnjjphpcphcdcdhcpmkkibclhedknnm?utm_source=github&utm_medium=tutorial&utm_campaign=checkout) to save this measurement and revisit the same width. Its highlights are candidates to investigate. Confirm the cause by toggling the suspected rule. [Watch the walkthrough](https://youtu.be/0itnFPAWbt8).
