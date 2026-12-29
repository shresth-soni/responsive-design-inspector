"""Lay out the actual product captures for the Chrome Web Store."""
import os
from pathlib import Path
from playwright.sync_api import sync_playwright
base=Path(__file__).resolve().parents[1]/'assets'
styles="""
*{box-sizing:border-box}body{margin:0;background:#eff4ff;color:#132342;font:23px/1.45 "Segoe UI";overflow:hidden}
main{position:relative;width:100vw;height:100vh;background:linear-gradient(115deg,#f5f8ff,#e0eaff)}
header{display:flex;align-items:center;gap:13px;font-size:23px;font-weight:650;letter-spacing:-.75px}
header img{width:48px}
article{position:absolute;left:70px;top:62px;width:615px}
h1{font-size:70px;letter-spacing:-3.6px;line-height:1.04;margin:45px 0 20px;font-weight:700}
p{margin:0;color:#455978;max-width:570px}
.ui{position:absolute;top:20px;right:82px;box-shadow:0 14px 45px #22408330;border-radius:18px;width:450px}
.sample{position:absolute;left:70px;bottom:66px;width:520px;height:300px;object-fit:cover;object-position:50% 53%;border-radius:14px;box-shadow:0 8px 28px #19346317}
.strip{position:absolute;right:0;top:0;width:42px;height:100%;background:repeating-linear-gradient(0deg,transparent 0 79px,#90aae3 79px 80px),repeating-linear-gradient(0deg,transparent 0 15px,#9cb5e7 15px 16px) right/14px 100% no-repeat}
.card{position:absolute;left:70px;bottom:70px;width:530px;padding:24px 30px;background:white;border-radius:18px;box-shadow:0 8px 28px #19346312}
.card div{display:flex;justify-content:space-between;align-items:center;padding:11px 0;font-size:21px}
.card div+div{border-top:1px solid #e4eafa}
b{font-weight:600;color:#13795b}.error{color:#b03220}
"""
screens=[
 ('inspect','Catch the bug<br>between sizes.','Resize the page to find horizontal overflow, clipped content and covered controls.','findings','''<div class="card"><div>390 px <b>Fits</b></div><div>430 px <b class="error">18 px overflow</b></div><div>768 px <b>Fits</b></div></div>'''),
 ('share','Show exactly<br>what broke.','Copy the steps into a ticket. Add a highlighted crop after reviewing it for private details.','report','<img class="sample" src="checkout.png">'),
 ('verify','Recheck the<br>same layout.','Save a measurement on your device. Return to the original size and confirm the fix.','recheck','<img class="sample" src="fixed.png">')]
with sync_playwright() as p:
    b=p.chromium.launch(executable_path=os.getenv('TEST_CHROME',p.chromium.executable_path))
    page=b.new_page(viewport={'width':1280,'height':800})
    page.goto((base.parent/'tests/checkout.html').as_uri())
    def render(name,html):
        page.set_content('<!doctype html><base href="'+base.as_uri()+'/"><style>'+styles+'</style>'+html)
        page.evaluate("Promise.all([...document.images].map(i=>i.decode()))")
        page.screenshot(path=base/(name+'.png'))
    for name,title,copy,ui,extra in screens:
        render(name,f'<main><div class="strip"></div><article><header><img src="mark.svg"> Responsive Design Inspector</header><h1>{title}</h1><p>{copy}</p></article>{extra}<img class="ui" src="{ui}.png"></main>')
    page.set_viewport_size({'width':440,'height':280})
    render('promo','<main style="padding:29px 34px"><div class="strip"></div><img src="mark.svg" width="66"><h1 style="margin:14px 0;font-size:42px;letter-spacing:-1.9px">Responsive<br>Design Inspector</h1></main>')
    b.close()
