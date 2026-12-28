"""Exercise v1.10 locally using Chromium + Python Playwright.
Run: python tests/onboarding_browser.py (CHROMIUM=/path/to/chromium optional).
The GA4 test intercepts the production URL and Google tag; no real analytics traffic.
"""
import json
import os
from pathlib import Path
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
KEY = "star-reading-v1"
ONBOARD = "star-reading-onboarding-v1"
CONSENT = "star-reading-analytics-consent-v1"


class QuietHandler(SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def test():
    server = ThreadingHTTPServer(("127.0.0.1", 0), partial(QuietHandler, directory=ROOT))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f"http://127.0.0.1:{server.server_port}/"
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path=os.getenv("CHROMIUM", "/usr/bin/chromium"), args=["--no-sandbox"])
        def fresh(width=390, stored=None):
            ctx = browser.new_context(viewport={"width":width,"height":844}, service_workers="allow")
            if stored:
                ctx.add_init_script(f"for (const [k,v] of Object.entries({json.dumps(stored)})) if(localStorage.getItem(k)===null)localStorage.setItem(k,v)")
            page = ctx.new_page()
            errors=[]
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(url)
            return ctx,page,errors

        def safe_width(page):
            assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), "horizontal overflow"

        def begin(page):
            expect(page.locator("#view-onboarding")).to_be_visible()
            expect(page.locator("#main-nav")).to_be_hidden()
            page.locator("#ob-start").click()

        for width in [320,390,768,1280]:
            ctx,page,errors=fresh(width)
            expect(page.locator("#ob-start")).to_be_visible()
            safe_width(page)
            begin(page)
            page.locator('[data-ob-goal="english"]').click()
            safe_width(page)
            page.locator('[data-ob-sign="3"]').click()
            expect(page.locator(".ob-english")).to_have_text("My Sun is in Cancer.")
            safe_width(page)
            page.locator('[data-ob-answer="2"]').click()
            expect(page.locator("#ob-feedback")).to_contain_text("もう一度")
            assert page.evaluate(f"localStorage.getItem('{ONBOARD}')") is None
            page.locator('[data-ob-answer="3"]').click()
            expect(page.locator("#ob-heading")).to_contain_text("Congratulations!")
            safe_width(page)
            assert page.evaluate(f"JSON.parse(localStorage.getItem('{ONBOARD}')).status")=="complete"
            assert page.evaluate(f"localStorage.getItem('{KEY}')") is None
            page.locator("#ob-route").click()
            expect(page.locator("#view-lesson")).to_be_visible()
            expect(page.locator("#main-nav")).to_be_visible()
            page.reload()
            expect(page.locator("#view-home")).to_be_visible()
            expect(page.locator("#home-daily-tip")).to_be_visible()
            assert not errors, errors
            ctx.close()
        print("PASS: 320/390/768/1280 widths, wrong/correct answers, real lesson route, no false learning credits, reload")

        ctx,page,errors=fresh()
        page.locator("#ob-skip").click()
        expect(page.locator("#view-home")).to_be_visible()
        expect(page.locator("#home-daily-tip")).to_be_visible()
        page.reload()
        expect(page.locator("#view-home")).to_be_visible()
        page.locator('[data-view="more"]').click()
        page.locator('[data-more="onboarding"]').click()
        begin(page)
        page.locator("#ob-no-goal").click()
        page.locator("#ob-example").click()
        expect(page.locator(".ob-label").first).to_have_text("SAMPLE — 例題")
        page.locator('[data-ob-answer="3"]').click()
        page.locator("#ob-route").click()
        expect(page.locator("#view-challenge")).to_be_visible()
        assert page.evaluate(f"localStorage.getItem('{KEY}')") is None
        assert not errors,errors
        ctx.close()
        print("PASS: skip, replay, sample, challenge route")

        ctx,page,errors=fresh()
        begin(page)
        page.locator('[data-ob-goal="self"]').click()
        page.locator("#ob-date-toggle").click()
        page.locator("#ob-date").fill("1982-06-23")
        page.locator("#ob-calculate").click()
        expect(page.locator(".ob-english")).to_have_text("My Sun is in Cancer.")
        page.locator("#ob-back").click()
        page.locator("#ob-date-toggle").click()
        cusp=page.evaluate("""() => ['2026-03-19','2026-03-20','2026-03-21'].find(d=>StarOnboarding.dateCandidates(d)?.length===2)""")
        assert cusp, "expected a vernal ingress boundary"
        page.locator("#ob-date").fill(cusp)
        page.locator("#ob-calculate").click()
        expect(page.locator("#ob-date-message")).to_contain_text("境界日")
        page.locator("#ob-example").click()
        page.locator('[data-ob-answer="3"]').click()
        page.locator("#ob-route").click()
        expect(page.locator("#view-profile")).to_be_visible()
        assert page.evaluate(f"localStorage.getItem('{KEY}')") is None
        assert not errors,errors
        ctx.close()
        print("PASS: date-only Sun calculation, boundary handling, profile route, no birth data persistence")

        # Seed an existing account, including a legitimate profile and learning state.
        raw={"profiles":[{"id":"self","name":"Existing learner","relation":"self","birth":{"date":"1982-06-23","time":"16:14","timeUnknown":False,"placeName":"Matsudo","lat":35.787,"lon":139.9,"utcOffset":9}}],"xp":135,"completed":{"u1l1":True},"lineDate":None,"profileLang":"en","challenge":{"done":{"Sun":{"date":"2026-12-13","include":True}}}}
        ctx,page,errors=fresh(stored={KEY:json.dumps(raw)})
        expect(page.locator("#view-home")).to_be_visible()
        assert page.evaluate(f"JSON.parse(localStorage.getItem('{KEY}')).xp")==135
        saved_before=page.evaluate(f"localStorage.getItem('{KEY}')")
        page.locator('[data-view="more"]').click()
        page.locator('[data-more="onboarding"]').click()
        begin(page)
        page.locator('[data-ob-goal="professional"]').click()
        expect(page.locator("#ob-known")).to_contain_text("蟹座")
        page.locator("#ob-known").click()
        page.locator('[data-ob-answer="3"]').click()
        page.locator("#ob-route").click()
        expect(page.locator("#view-curriculum")).to_be_visible()
        assert page.evaluate(f"localStorage.getItem('{KEY}')")==saved_before
        assert not errors,errors
        ctx.close()
        print("PASS: existing users never forced into onboarding; profile/XP/history unchanged, fourth recommended route")

        # PWA cache populated, then offline reload with onboarding assets.
        ctx,page,errors=fresh()
        page.evaluate("navigator.serviceWorker.ready")
        page.wait_for_function("navigator.serviceWorker.controller !== null")
        cache=page.evaluate("async()=>{const names=await caches.keys();return Promise.all(names.map(async n=>[n,(await (await caches.open(n)).keys()).map(r=>r.url)]))}")
        assert any("v1.10" in name and any(x.endswith("js/onboarding.js") for x in keys) and any(x.endswith("css/onboarding.css") for x in keys) for name,keys in cache)
        ctx.set_offline(True)
        page.reload()
        begin(page)
        page.locator("#ob-no-goal").click()
        page.locator("#ob-example").click()
        page.locator('[data-ob-answer="3"]').click()
        expect(page.locator("#ob-heading")).to_contain_text("Congratulations!")
        assert not errors,errors
        ctx.close()
        print("PASS: offline PWA onboarding without network")

        # Simulate production origin and GA script with all network intercepted.
        prod="https://9renazusa.github.io/star-reading/"
        for consent in [None,"yes","no"]:
            ctx=browser.new_context(service_workers="block")
            if consent:
                ctx.add_init_script(f"localStorage.setItem('{CONSENT}', '{consent}')")
            requests=[]
            def intercept(route):
                req=route.request
                requests.append(req.url)
                if req.url.startswith(prod):
                    from urllib.parse import urlparse
                    rel=urlparse(req.url).path.removeprefix("/star-reading/") or "index.html"
                    target=ROOT/rel
                    if target.is_file(): route.fulfill(path=target)
                    else: route.fulfill(status=404,body="")
                elif req.url.startswith("https://www.googletagmanager.com/gtag/js"):
                    route.fulfill(content_type="text/javascript",body="// analytics mock")
                else:
                    route.abort()
            ctx.route("**/*",intercept)
            page=ctx.new_page()
            page.goto(prod+"?utm_source=threads&utm_medium=social&utm_campaign=english_learning")
            if consent=="yes":
                page.wait_for_function("window.dataLayer && Array.from(window.dataLayer).some(a=>a[0]==='event'&&a[1]==='onboarding_start')")
            elif consent is None:
                assert not any("googletagmanager" in x for x in requests)
                begin(page)
                page.locator("#sr-analytics-yes").click()
                page.wait_for_function("window.dataLayer && Array.from(window.dataLayer).some(a=>a[0]==='event'&&a[1]==='onboarding_step_view')")
            if consent is not None: begin(page)
            page.locator('[data-ob-goal="astrology"]').click()
            page.locator('[data-ob-sign="3"]').click()
            page.locator('[data-ob-answer="3"]').click()
            page.locator("#ob-route").click()
            if consent=="no":
                assert not any("googletagmanager" in x for x in requests)
                assert page.evaluate("window.dataLayer === undefined")
            else:
                events=page.evaluate("Array.from(window.dataLayer).filter(a=>a[0]==='event').map(a=>[a[1],a[2]])")
                names=[e[0] for e in events]
                assert "onboarding_complete" in names and "onboarding_route" in names
                if consent is None: assert "onboarding_start" not in names
                else: assert names.count("onboarding_start")==1,names
                for name,params in events:
                    if name.startswith("onboarding_"):
                        assert set(params)<={"send_to","sr_onboarding_step","sr_onboarding_mode","sr_onboarding_route"},params
                        assert params["sr_onboarding_mode"]=="first"
                assert any(e[0]=="page_view" and "utm_campaign=english_learning" in e[1]["page_location"] for e in events)
            ctx.close()
        print("PASS: pre-consent, allowed, denied, late consent; validated analytics event payload and UTM")
        browser.close()
    server.shutdown()


if __name__=="__main__":
    test()
