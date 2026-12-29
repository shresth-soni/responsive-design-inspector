"""Exercise the packaged action in Chrome for Testing with a disposable profile."""
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
import os,sys,tempfile,zipfile
root=Path(__file__).resolve().parents[1]
archive=root/'responsive-design-inspector-1.0.0.zip'
demo=(root/'tests/checkout.html').read_text(encoding='utf8')
errors=[]
def launch():
    global browser,worker,cdp,ext_id
    browser=p.chromium.launch_persistent_context(str(tmp/'profile'),headless=True,
        executable_path=os.getenv('TEST_CHROME',p.chromium.executable_path),
        args=[f'--disable-extensions-except={ext}',f'--load-extension={ext}','--enable-unsafe-extension-debugging'],
        viewport={'width':430,'height':740})
    worker=(browser.service_workers or [browser.wait_for_event('serviceworker',timeout=8000)])[0]
    ext_id=worker.url.split('/')[2]
    cdp=browser.browser.new_browser_cdp_session()
    browser.on('weberror',lambda e: errors.append(str(e.error)) if e.page and e.page.url.startswith("chrome-extension:") else None)
    browser.on('console',lambda m:print(m.text[:170],flush=True) if m.type=='error' else None)
    print('Chrome',browser.browser.version,flush=True)

def start(url='https://checkout.example.org/test?secret=private'):
    global source,ui
    source=browser.new_page()
    if url.startswith('https://checkout.example.org'):
        source.route('https://checkout.example.org/**',lambda r:r.fulfill(content_type='text/html',body=demo))
    source.goto(url,wait_until='domcontentloaded',timeout=30000)
    source.bring_to_front()
    assert worker.evaluate("chrome.action.onClicked.hasListeners()")
    targets=cdp.send('Target.getTargets',{'filter':[{'type':'tab'}]})['targetInfos']
    tid=next(t['targetId'] for t in targets if t['url']==source.url)
    with browser.expect_page(timeout=8000) as page_event:
        cdp.send('Extensions.triggerAction',{'id':ext_id,'targetId':tid})
    ui=page_event.value
    ui.set_default_timeout(5000)
    ui.set_viewport_size({'width':450,'height':760})
    ui.wait_for_selector('#live')
    if url.startswith('https'):
        expect(ui.locator('#live')).to_have_text('Live',timeout=8500)
        print(source.url.split('?')[0],ui.locator('#list').inner_text()[:220],flush=True)
def shot(name):
    if '--screens' in sys.argv:
        ui.mouse.move(0,0)
        ui.screenshot(path=root/'assets'/f'{name}.png')
def btn(s):
    return ui.get_by_role('button',name=s,exact=True).first
def fixture():
    start()
    expect(ui.locator('.entry')).to_have_count(3)
    expect(ui.locator('#list')).to_contain_text('18 px of page overflow')
    source.screenshot(path=root/'assets'/'checkout.png') if '--screens' in sys.argv else None
    shot('findings')
    btn('Locate').click()
    expect(ui.locator('#status')).to_contain_text('Highlighted')
    btn('Report').click()
    assert '18 px' in ui.locator('textarea').input_value()
    assert 'private' not in ui.locator('textarea').input_value()
    ui.locator('textarea').fill(ui.locator('textarea').input_value().replace('Check main › div in the same page state.', 'Open the order summary and check the total.'))
    btn('Copy report').click()
    expect(ui.locator('#feedback')).to_contain_text('Report copied')
    btn('Add screenshot').click()
    expect(ui.locator('canvas')).to_be_visible()
    shot('report')
    with ui.expect_download() as d:
        btn('Download PNG').click()
    assert d.value.path().read_bytes().startswith(b'\x89PNG')
    btn('Remove image').click()
    source.set_viewport_size({'width':400,'height':740})
    btn('Add screenshot').click()
    expect(ui.locator('#feedback')).to_contain_text('confirm this capture')
    expect(ui.locator('canvas')).to_have_count(0)
    source.set_viewport_size({'width':430,'height':740})
    alt=browser.new_page()
    alt.bring_to_front()
    btn('Add screenshot').click()
    expect(ui.locator('#feedback')).to_contain_text('confirm this capture')
    expect(ui.locator('canvas')).to_have_count(0)
    alt.close()
    source.bring_to_front()
    btn('Close').click()
    btn('Ignore at this size').click()
    expect(ui.locator('.entry')).to_have_count(2)
    btn('Restore ignored (1)').click()
    btn('Save').click()
    ui.locator('#content input').fill('Checkout total')
    btn('Save for recheck').click()
    expect(ui.locator('#list')).to_contain_text('Checkout total')
    local=worker.evaluate('chrome.storage.local.get(null)')
    assert len(local)==1 and 'private' not in str(local) and 'checkout.example' not in str(local)
    btn('Recheck').click()
    expect(ui.locator('#title')).to_have_text('Still detected')
    btn('Close').click()
    ui.locator('#find').click()
    for width in [390,768]:
        source.set_viewport_size({'width':width,'height':740})
        expect(ui.locator('#dimensions')).to_contain_text(str(width))
        expect(ui.locator('#list')).to_contain_text('No visible issues')
    ui.locator('#stored').click()
    btn('Recheck').click()
    expect(ui.locator('#title')).to_have_text('Couldn’t verify')
    btn('Close').click()
    alternate=browser.new_page()
    alternate.bring_to_front()
    expect(ui.locator('#live')).to_have_text('Paused')
    alternate.close()
    source.bring_to_front()
    expect(ui.locator('#live')).to_have_text('Live')
    ui.close()
    browser.close()
    launch()
    start()
    ui.locator('#stored').click()
    expect(ui.locator('#list')).to_contain_text('Checkout total')
    source.evaluate("document.getElementById('total').hidden=true;document.getElementById('total').style.display='none'")
    btn('Recheck').click()
    expect(ui.locator('#title')).to_have_text('Couldn’t verify')
    btn('Close').click()
    source.reload()
    source.evaluate("document.body.classList.add('fixed')")
    if '--screens' in sys.argv:source.screenshot(path=root/'assets'/'fixed.png')
    ui.locator('#find').click()
    expect(ui.locator('#list')).to_contain_text('No visible issues')
    ui.locator('#stored').click()
    btn('Recheck').click()
    expect(ui.locator('#title')).to_have_text('Confirm the fix')
    expect(btn('Mark verified')).to_be_disabled()
    ui.locator('input[type=checkbox]').check()
    shot('recheck')
    btn('Mark verified').click()
    expect(ui.locator('#list')).to_contain_text('Verified')
    btn('Delete').click()
    btn('Delete check').click()
    expect(ui.locator('#list')).to_contain_text('No saved checks')
    assert not worker.evaluate('chrome.storage.local.get(null)')
    ui.locator('#find').click()
    source.evaluate("""document.body.innerHTML='<div style="width:100px;overflow:auto"><div style="width:700px">Carousel</div></div><div style="width:50px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">An intentionally short title</div><button><span>Proceed</span></button>'""")
    source.evaluate("""document.body.insertAdjacentHTML('beforeend','<label style="position:absolute;overflow:hidden;width:1px;height:1px;clip:rect(0,0,0,0)">Accessible label</label>')""")
    btn('Rescan').click()
    ui.wait_for_timeout(2900)
    expect(ui.locator('#list')).to_contain_text('No visible issues')
    ui.close()
    source.close()
    start('chrome://version/')
    expect(ui.locator('#live')).to_have_text('Paused')
    ui.close()
    print('Controlled checks passed',flush=True)

def live():
    for url in ('https://example.com/','https://www.python.org/','https://developer.mozilla.org/en-US/docs/Web/CSS'):
        start(url)
        for w in (390,768,1280):
            source.set_viewport_size({'width':w,'height':740})
            expect(ui.locator('#dimensions')).to_contain_text(str(w))
            expect(ui.locator('#live')).to_have_text('Live')
            actual=source.evaluate('document.scrollingElement.scrollWidth-document.scrollingElement.clientWidth')
            if actual>0:expect(ui.locator('#list')).to_contain_text(f'{actual} px of page overflow')
            print(w,actual,'overflow, findings',ui.locator('#count').inner_text(),flush=True)
        ui.close()
        source.close()

with tempfile.TemporaryDirectory(ignore_cleanup_errors=True) as temp,sync_playwright() as p:
    tmp=Path(temp)
    ext=tmp/'extension'
    with zipfile.ZipFile(archive) as z:z.extractall(ext)
    for f in (root/'extension').rglob('*'):
        if f.is_file():assert (ext/f.relative_to(root/'extension')).read_bytes()==f.read_bytes()
    launch()
    try:
        if '--only-live' not in sys.argv:fixture()
        if '--live' in sys.argv or '--only-live' in sys.argv:live()
        assert not errors,errors
    except Exception:
        print('Errors',errors)
        if 'ui' in globals() and not ui.is_closed():print(ui.locator('body').inner_text()[:850])
        raise
    finally:browser.close()
