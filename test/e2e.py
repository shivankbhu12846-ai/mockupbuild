"""End-to-end test against the local server (shared mode) and file:// (offline mode)."""
import sys, os
from playwright.sync_api import sync_playwright
BASE = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:8888/'
SH = '/home/claude/vie-mock/shots/'
os.makedirs(SH, exist_ok=True)
errs = []
def watch(pg, tag):
    pg.on('pageerror', lambda e: errs.append(f'{tag} pageerror {e}'))
    pg.on('console', lambda m: m.type == 'error' and errs.append(f'{tag} console {m.text}'))
def go(pg, h, wait=250):
    pg.evaluate(f"location.hash='#/{h}'"); pg.wait_for_timeout(wait)
def make_jpg(path):
    from PIL import Image, ImageDraw
    im = Image.new('RGB', (1600, 1000), (70, 120, 170)); d = ImageDraw.Draw(im)
    for k in range(0, 1600, 120): d.rectangle([k, 700, k + 60, 720], fill=(240, 240, 240))
    d.ellipse([600, 250, 1000, 650], fill=(250, 200, 60)); im.save(path, quality=85)

with sync_playwright() as p:
    b = p.chromium.launch(executable_path='/usr/bin/google-chrome')
    A = b.new_context(viewport={'width': 1440, 'height': 900}); pa = A.new_page(); watch(pa, 'A')
    B = b.new_context(viewport={'width': 390, 'height': 844}, is_mobile=True, has_touch=True); pb = B.new_page(); watch(pb, 'B')

    # A: onboarding -> create profile
    pa.goto(BASE); pa.wait_for_selector('.ovl', timeout=5000)
    mode = pa.inner_text('#protomode'); print('mode:', mode)
    pa.screenshot(path=SH + 'a_onboarding.png')
    pa.fill('[data-form=profile] [name=name]', 'Clara Test'); pa.fill('[data-form=profile] [name=role]', 'Ramp Agent')
    pa.select_option('[data-form=profile] [name=bu]', 'gh')
    for v in ['bags', 'ergo']: pa.check(f'[data-form=profile] input[name=skills][value={v}]')
    for v in ['robot', 'apps', 'safety']: pa.check(f'[data-form=profile] input[name=interests][value={v}]')
    pa.click('[data-form=profile] button.grn'); pa.wait_for_timeout(600)
    print('A hash after profile:', pa.evaluate('location.hash'))
    go(pa, '', 500); pa.screenshot(path=SH + 'a_home.png', full_page=True)
    sug = pa.inner_text('aside')[:300].replace('\n', ' | '); print('A suggestions:', sug[:200])

    # A: problem box with photo
    jpg = '/tmp/apron.jpg'; make_jpg(jpg)
    go(pa, 'submit/problem')
    pa.fill('[name=problem]', 'Die Beleuchtung am Stand 34 ist nachts zu dunkel, wir sehen die Bodenmarkierungen kaum.')
    pa.set_input_files('input[data-pic]', jpg); pa.wait_for_timeout(1200)
    has_prev = pa.query_selector('#picfield img') is not None; print('A photo preview:', has_prev)
    pa.click('form[data-form=problem] button.org'); pa.wait_for_timeout(900)
    pid = pa.evaluate('location.hash').split('/')[-1]; print('A problem id:', pid)
    img_ok = pa.evaluate("(()=>{const i=document.querySelector('.banner img');return i?i.complete&&i.naturalWidth>0:false})()"); print('A banner photo loaded:', img_ok)
    pa.screenshot(path=SH + 'a_problem.png', full_page=True)

    # B (mobile): onboarding as demo profile Markus (u2)
    pb.goto(BASE); pb.wait_for_selector('.ovl', timeout=5000)
    pb.select_option('#demosel', 'u2'); pb.click('[data-act=usedemo]'); pb.wait_for_timeout(500)
    feed = pb.inner_text('.feed')[:400]; print('B sees A problem in feed:', 'Beleuchtung' in feed or 'Stand 34' in feed)
    pb.screenshot(path=SH + 'b_home_m.png', full_page=True)
    go(pb, 'idea/' + pid, 500)
    pb.fill('[data-form=solution] [name=t]', 'LED-Strahler am Mast montieren – ich kann mir das morgen ansehen.')
    pb.click('[data-form=solution] button'); pb.wait_for_timeout(800)
    pb.fill('[data-form=comment] [name=c]', 'Gute Beobachtung!'); pb.click('[data-form=comment] button'); pb.wait_for_timeout(800)
    pb.screenshot(path=SH + 'b_problem_m.png', full_page=True)

    # A: sees solution after poll, upvotes it, connects with Markus and messages him
    pa.wait_for_timeout(500); go(pa, 'idea/' + pid, 300); pa.evaluate('lastPoll=0'); pa.wait_for_timeout(2500)
    go(pa, 'idea/' + pid, 300)
    sol_txt = pa.inner_text('#sol'); print('A sees B solution:', 'LED-Strahler' in sol_txt)
    pa.click('#sol .sol [data-act=vote]'); pa.wait_for_timeout(700)
    print('A solution vote count:', pa.inner_text('#sol .sol [data-act=vote]').strip())
    go(pa, 'user/u2', 300)
    if pa.query_selector('[data-act=connect][data-on="1"]'):
        pa.click('[data-act=connect][data-on="1"]'); pa.wait_for_timeout(600)
    pa.screenshot(path=SH + 'a_profile_u2.png', full_page=True)
    go(pa, 'messages/u2', 400)
    pa.fill('[data-form=dm] input', 'Hallo Markus, danke für die Lösung! Hast du morgen um 10 Zeit?'); pa.press('[data-form=dm] input', 'Enter'); pa.wait_for_timeout(800)
    pa.screenshot(path=SH + 'a_messages.png')

    # B: unread badge, reply
    pb.evaluate('lastPoll=0'); pb.wait_for_timeout(2500); go(pb, '', 400)
    badge = pb.inner_text('#tabbar'); print('B unread badge present:', '1' in badge)
    go(pb, 'messages', 400); pb.screenshot(path=SH + 'b_msglist_m.png')
    pb.click('.citem'); pb.wait_for_timeout(500)
    pb.fill('[data-form=dm] input', 'Ja, passt! Treffen am Stand 34.'); pb.press('[data-form=dm] input', 'Enter'); pb.wait_for_timeout(800)
    pb.screenshot(path=SH + 'b_thread_m.png')
    pa.wait_for_timeout(4500)
    print('A got reply live:', 'Treffen am Stand 34' in pa.inner_text('#tmsgs'))

    # challenge entry by A with illustration choice
    go(pa, 'challenge', 400); pa.screenshot(path=SH + 'a_challenge.png', full_page=True)
    go(pa, 'submit/challenge', 300)
    pa.fill('[name=title]', 'Rückenschonende Rollbänder im Gepäckraum testen')
    pa.fill('[name=problem]', 'Im engen Gepäckraum heben wir alle Koffer gebückt, das belastet den Rücken stark.')
    pa.fill('[name=solution]', 'Ein ausfahrbares Rollband testen, das Koffer bis ans Ende transportiert.')
    pa.click('[data-act=pickill][data-v=luggage]'); pa.click('#ideaform button.block'); pa.wait_for_timeout(900)
    go(pa, 'challenge', 400)
    print('A entry on board:', 'Rollbänder' in pa.inner_text('.board'))

    # B profile + people + hub on mobile
    for r in ['users', 'user/u2', 'challenge', 'hub']:
        go(pb, r, 300); pb.screenshot(path=SH + f'b_{r.replace("/", "_")}_m.png', full_page=True)

    # overflow scan + English
    for pg, tag in [(pa, 'd'), (pb, 'm')]:
        for r in ['', 'channels', 'ideas', 'idea/' + pid, 'idea/i9', 'idea/c1', 'submit/problem', 'submit/idea', 'submit/challenge', 'submit/bv', 'challenge', 'users', 'user/u2', 'user/u6', 'messages', 'messages/u2', 'hub', 'channel/startups', 'channel/projects']:
            go(pg, r, 200)
            if pg.evaluate('document.documentElement.scrollWidth>window.innerWidth+1'): errs.append(f'hscroll {tag} {r}')
    pa.click('#langbtn'); go(pa, '', 300); pa.screenshot(path=SH + 'a_home_en.png')
    go(pa, 'challenge', 300); pa.screenshot(path=SH + 'a_challenge_en.png')
    A.close(); B.close()

    # offline mode (file://)
    C = b.new_context(viewport={'width': 1280, 'height': 860}); pc = C.new_page(); watch(pc, 'C')
    pc.goto('file:///home/claude/vie-mock/site/index.html'); pc.wait_for_selector('.ovl', timeout=5000)
    print('offline mode:', pc.inner_text('#protomode'))
    pc.select_option('#demosel', 'u0'); pc.click('[data-act=usedemo]'); pc.wait_for_timeout(300)
    go(pc, 'submit/problem'); pc.fill('[name=problem]', 'Testproblem im Offline-Modus mit genug Text drin.'); pc.click('form[data-form=problem] button.org'); pc.wait_for_timeout(400)
    pc.reload(); pc.wait_for_timeout(500); go(pc, 'ideas', 300)
    print('offline persisted:', 'Testproblem' in pc.inner_text('#app'))
    C.close(); b.close()
print('ERRORS', errs)
