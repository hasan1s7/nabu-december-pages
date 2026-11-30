"""Run Pages acceptance in a disposable Chromium profile using the staged static files or --url."""

import argparse
import json
import mimetypes
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check(chromium=None, url=None, previous=None):
    base = url.rstrip("/") + "/" if url else "https://nabu.test/"
    packs = json.loads((ROOT / "sentences/replay.json").read_text())
    errors = []
    with sync_playwright() as pw, TemporaryDirectory() as temp:
        browser = pw.chromium.launch(executable_path=chromium)
        ctx = browser.new_context(accept_downloads=True)
        if not url:
            allowed = {
                str(path.relative_to(ROOT)): path
                for root in [
                    ROOT,
                    ROOT / "art",
                    ROOT / "sentences",
                    ROOT / "engine-lab",
                ]
                for path in root.iterdir()
                if path.is_file()
                and path.suffix in {".html", ".svg", ".css", ".json", ".js"}
            }

            def asset(route):
                name = urlsplit(route.request.url).path.lstrip("/")
                if not name or name.endswith("/"):
                    name += "index.html"
                path = allowed.get(name)
                if not path:
                    route.fulfill(status=404, body="")
                    return
                route.fulfill(
                    content_type=mimetypes.guess_type(path)[0], body=path.read_bytes()
                )

            ctx.route(base + "**", asset)
        page = ctx.new_page()
        page.on("pageerror", lambda error: errors.append(str(error)))
        if previous and not url:
            page.route(
                base,
                lambda route: route.fulfill(
                    content_type="text/html", body=Path(previous).read_bytes()
                ),
            )
            page.goto(base)
            page.locator("#save").click()
            old_events = page.evaluate("NabuLocal.getEvents()")
            page.unroute(base)
            page.reload()
            expect(page.locator("#saved-badge")).to_have_text("1")
            new_events = page.evaluate("NabuLocal.getEvents()")
            assert new_events[: len(old_events)] == old_events
            print("PASS prior-release saved passage and event history restored")
        else:
            page.goto(base)
        expect(
            page.get_by_role("button", name="Open the water passage")
        ).to_be_visible()
        for name, term in [
            ("water", "水"),
            ("book", "书"),
            ("house", "房子"),
            ("sun", "太阳"),
            ("bank", "银行"),
        ]:
            page.locator('[data-picture="' + name + '"]').click()
            expect(page.locator("#selected-word")).to_have_text(term)
            expect(page.locator("#meaning-picture")).to_be_visible()
            assert page.locator("#meaning-picture").evaluate(
                "(i) => i.complete && i.naturalWidth > 0"
            )
            assert (
                page.evaluate("NabuLocal.getEvents().at(-1).event.type")
                == "help_opened"
            )
            assert page.evaluate("NabuLocal.getState().evidence.length") == 0
            page.locator("#try-check").click()
            expect(page.locator("#exercise-dialog")).to_be_visible()
            page.locator("#uncertain-answer").click()
            page.locator("#back-source").click()
            expect(page.locator("#selected-word")).to_be_focused()
            expect(page.locator("#selected-word")).to_have_text(term)
            print(
                "PASS illustration, contextual help, unscored check, exact return:",
                name,
            )
        page.locator("#save").click()
        with page.expect_download() as download:
            page.locator("#export-session").click()
        archive = Path(temp) / "session.json"
        download.value.save_as(archive)
        assert archive.stat().st_size > 0
        page.locator("#session-file").set_input_files(archive)
        page.locator("#confirm-import").click()
        expect(page.locator("#selected-word")).to_have_text("银行")
        assert page.evaluate("NabuLocal.getState().evidence.length") == 0
        print("PASS session export, import and preserved assistance history")
        saved_state = page.evaluate("NabuLocal.getEvents()")
        for width in [320, 390, 768, 1280]:
            page.set_viewport_size({"width": width, "height": 845})
            assert page.evaluate(
                "document.documentElement.scrollWidth <= innerWidth"
            ), width
            print("PASS reader layout at", width)
        page.get_by_role("link", name="Try the sentence bridge").click()
        for pack in packs:
            language = pack["sourceLanguage"]
            page.locator("#language").select_option(language)
            for case in ["neither", "both"]:
                page.locator("#scenario").select_option(case)
                expect(page.locator("#card h2")).to_have_text("No suggestion")
                expect(page.locator("#card")).to_contain_text(
                    pack["states"][case]["reason"]
                )
            page.locator("#scenario").select_option("teacher")
            page.locator('[data-action="help"]').click()
            page.locator('[data-action="return"]').click()
            expect(page.locator("#card mark")).to_be_focused()
            expect(page.locator("#card mark")).to_have_text(
                pack["source"]["span"]["text"]
            )
            page.locator('[data-action="check"]').click()
            if language == "zh-CN":
                page.reload()
            expect(page.locator("#card .sentence")).to_have_text(pack["fresh"]["text"])
            expect(page.locator("#settings")).to_be_hidden()
            answer = next(
                a
                for a, result in pack["responses"].items()
                if result["outcome"] == ("incorrect" if language == "he" else "correct")
            )
            page.get_by_role("button", name=answer, exact=True).click()
            expect(page.locator("#card h2")).to_have_text(
                pack["responses"][answer]["outcome"].capitalize() + " in this sentence"
            )
            expect(page.locator("#card")).to_contain_text("Hints during this check: 0")
            page.locator('[data-action="source"]').click()
            expect(page.locator("#card .sentence")).to_have_text(pack["source"]["text"])
            print(
                "PASS three synthetic states, fresh response and source return:",
                language,
            )
        page.get_by_role("link", name="Back to reader").click()
        assert page.evaluate("NabuLocal.getEvents()") == saved_state
        assert not errors, errors
        print("PASS sentence replay isolated from reader history; no JavaScript errors")
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--chromium")
    parser.add_argument("--url")
    parser.add_argument("--previous-index")
    args = parser.parse_args()
    check(args.chromium, args.url, args.previous_index)
