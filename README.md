# Responsive Design Inspector

[![Install from the Chrome Web Store](https://img.shields.io/badge/Chrome_Web_Store-Install_in_Chrome-116B54?style=for-the-badge&logo=googlechrome&logoColor=white)](https://chromewebstore.google.com/detail/gcnjjphpcphcdcdhcpmkkibclhedknnm?utm_source=github&utm_medium=readme&utm_campaign=inspector_launch)

Find a layout bug, show a teammate how to reproduce it and check the same size after a fix. A small, open source Manifest V3 extension for Chrome.

[Download the ZIP](https://github.com/shresth-soni/responsive-design-inspector/releases/latest) · [Privacy](PRIVACY.md) · [Report a problem](https://github.com/shresth-soni/responsive-design-inspector/issues) · [Buy me a coffee](https://buymeacoffee.com/shresth.soni)

![Testing an order summary at 430 pixels](assets/inspect.png)

## Install

[Open the Chrome Web Store listing](https://chromewebstore.google.com/detail/gcnjjphpcphcdcdhcpmkkibclhedknnm?utm_source=github&utm_medium=readme&utm_campaign=inspector_launch) in desktop Chrome and select **Add to Chrome**.

### Manual installation

Download the release ZIP, extract it into a permanent folder and open `chrome://extensions`. Enable Developer mode, select **Load unpacked** and choose the extracted directory containing manifest.json. From a source checkout choose the **extension** directory. Unpacked installations need manual updates.

## Try the full workflow

1. Open a regular website. Click Responsive Design Inspector in Chrome's extensions menu. A separate window keeps the inspector out of the measured layout.
2. Resize the website or use Chrome DevTools → Toggle device toolbar → Responsive. Pause at each width. Scroll to check other visible controls. Choose **Rescan** after changing the page.
3. Choose **Locate** to highlight a likely cause. Use the × button to ignore a finding at this size. Use **Restore ignored** to show it again.
4. Select **Report**, add the steps needed to reach the same state and copy the text. **Add screenshot** previews an optional highlighted crop. Check for sensitive details before downloading the PNG.
5. Choose **Save** and name the check. Later, open the same page, start the inspector, restore the page state and viewport, then select **Saved → Recheck**. Locate the element and confirm the match before marking the check verified. If the page structure changed, inspect it again.

## Reproducible demo

[Walk through the 18-pixel overflow](debug-mobile-overflow.md) with a minimal CSS example, a measurement and a regression check.

From the repo root, run `python -m http.server 8000 --bind 127.0.0.1 --directory tests` and open [the sample checkout](http://127.0.0.1:8000/checkout.html). The example deliberately breaks from 410 to 460 CSS pixels. At 430 × 740, look for an overflowing total, a clipped delivery label and a covered button. At 390 and 768 they should fit. To test a fix at the original size, add the class `fixed` to the body using DevTools.

![Copy a report and review a screenshot](assets/share.png)

## What the checks mean

- **Horizontal overflow** compares document scroll width with available width. The highlighted element is a candidate. An intentional horizontal layout can still be wider than its viewport.
- **Clipped content** checks visible boxes for hidden overflow. It skips common ellipsis, line clamp and visually hidden patterns.
- **Obstructed controls** samples five points on a fully visible control. Three or more blocked points prompt review. A modal, overlay or deliberate visual effect can explain the result.

This is a guided check of the top HTML document. It cannot certify accessibility, emulate a physical device or inspect restricted Chrome pages, iframe contents or shadow trees. A scan considers up to 12,000 elements and lists up to 12 clipping and 12 obstruction candidates. Complex layouts, animations, zoom and dynamic updates can affect results. Only measured sizes are covered. A structural path may point at a different element after an edit, so review the target before confirming.

![Compare the original and current measurements](assets/verify.png)

## Development

No runtime dependencies, build service or API key. Chrome grants temporary access when you invoke the extension. Local storage holds only the checks you save. See [privacy details](PRIVACY.md).

Run `node --test tests/core.test.mjs`, then `python tests/package.py`. Install Playwright for Python and set `TEST_CHROME` to a Chrome for Testing 149+ executable. Run `python tests/browser.py` for a fresh-profile ZIP test or append `--live` for public websites. Add `--screens` to regenerate inspector captures. The browser suite invokes the toolbar action through the Chrome testing protocol. It never uses your everyday profile.

MIT license. Interface icons from [Lucide](https://lucide.dev), used under the [included license](extension/LUCIDE-LICENSE.txt).
