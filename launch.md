# Launch copy

## Developer community post

**A free Chrome extension to recheck the exact width where a layout broke**

I built Responsive Design Inspector for the awkward gap between finding a responsive bug and checking the fix.

Try the sample checkout at 390, 430 and 768 pixels. At 430, the order total pushes the page sideways by 18 pixels, the delivery label gets clipped and a message covers the button. The inspector highlights the likely cause and gives you a report you can paste into a ticket. You can save the size and measurement and come back after the CSS change.

Everything runs locally. There is no signup. The code, test page and download are on [GitHub](https://github.com/shresth-soni/responsive-design-inspector).

I’d like feedback on intentional layouts that trigger warnings. A small public reproduction would help me improve the checks.

## Short post

A layout fits at 390 and 768 pixels. At 430 pixels the total spills off the page. I made a Chrome extension to catch that, copy the bug report and recheck the same size after a fix. Free, open source and local. [Try Responsive Design Inspector](https://github.com/shresth-soni/responsive-design-inspector).
