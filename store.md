# Responsive Design Inspector

English · Developer Tools

Find the width where a responsive layout breaks, copy a bug report and check the same size after a fix.

Open a website and click Responsive Design Inspector. A separate window shows the actual viewport dimensions while you resize the page or use Chrome DevTools in Responsive mode.

• Measure horizontal overflow and highlight a possible cause.
• Review visible content that may be clipped.
• Check whether another element covers a button or link.
• Copy an editable report with measurements and steps to reproduce the issue.
• Optionally preview and download a highlighted screenshot crop.
• Save individual checks locally, then reopen them after a browser restart to compare the results.

The inspector checks the main document on regular websites. Pause at the sizes you want to test and scroll to inspect more controls. Intentional designs can trigger warnings. Review the highlighted element before reporting or confirming a fix. Restricted pages, embedded frames and shadow trees are outside the scope of these checks.

The extension is free and open source. Layout analysis, screenshot cropping and saved checks stay on your device. No account, analytics or external processing service is required.

## Review steps

Open a regular HTML page and click the extension icon. Resize in Chrome Device Mode and pause briefly at a width. Look for live viewport readings. Scroll, locate a finding, copy an edited report, and preview the optional screenshot. Save one check, reopen it at the same size, then delete it. For a deterministic demo see tests/checkout.html and the README.

## Release verification

Tested the 1.0.0 ZIP in Chrome for Testing 149.0.7827.55 on Windows. The demo produced 18 px of horizontal overflow, a clipping warning and a covered button at 430 × 740. It cleared at 390 and 768 px. The inspector persisted a saved check through restart, refused to verify an unavailable target or mismatched size, and required confirmation for the corrected demo. Preview and PNG download worked. Tab and size changes prevented a stale capture.

Public smoke checks covered Example.com, Python.org and MDN CSS at 390, 768 and 1280 CSS px. These check operation on real sites and do not establish that every suggestion is a defect. A screen reader label on Python.org prompted a regression test for visually hidden content.
