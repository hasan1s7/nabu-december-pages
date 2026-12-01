"""Run Pages acceptance in a disposable Chromium profile using the staged static files or --url."""

import argparse
import json
import mimetypes
from pathlib import Path
from tempfile import TemporaryDirectory
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]


def check_water_and_schedule(page, base, temp):
    from datetime import datetime, timedelta, timezone
    from urllib.parse import parse_qs

    page.get_by_role("link", name="Water word profile").click()
    expect(page.get_by_role("heading", name="Water", exact=True)).to_be_visible()
    for skill, result in [("Recognize", "8 of 10"), ("Recall", "1 of 4"), ("Produce", "With help")]:
        page.get_by_role("button", name=skill, exact=True).click()
        expect(page.locator("#detail .stat")).to_have_text(result)
    expect(page.locator("#detail")).to_contain_text("Unaided production is not assessed")
    expect(page.get_by_role("link", name="View the original illustration")).to_have_attribute("href", "water-profile.jpg")
    print("PASS original Water diagram and three separate skill conditions")
    page.get_by_role("link", name="Schedule", exact=True).click()
    expect(page.locator("#view-schedule")).to_be_visible()
    expect(page.locator("#review-agenda")).to_contain_text("No reviews scheduled")
    expect(page.locator("#team-weeks li")).to_have_count(21)
    assert parse_qs(urlsplit(page.locator("#team-google").get_attribute("href")).query)["cid"][0].endswith("/schedule/team.ics")
    print("PASS distinct empty personal agenda and proposed 21-day team plan")
    page.goto(base+"#read=picture-water")
    expect(page.locator("#selected-word")).to_have_text("水")
    page.locator("#add-practice").click()
    page.get_by_role("button",name="Schedule",exact=True).click()
    expect(page.locator("#review-agenda")).to_contain_text("A glass of water")
    page.get_by_role("button",name="Change time").click()
    day=page.evaluate("new Date(Date.now()+3*86400000).toISOString().slice(0,10)")
    local=day+"T15:30"
    page.locator("#review-time").fill(local)
    page.get_by_role("button",name="Save time").click()
    expect(page.locator("#review-time-dialog")).not_to_be_visible()
    page.reload()
    expect(page.locator("#view-schedule")).to_be_visible()
    row=page.locator("#review-agenda [data-case-id='picture-water']")
    href=row.get_by_role("link",name="Add to Google Calendar").get_attribute("href")
    params=parse_qs(urlsplit(href).query)
    assert (urlsplit(href).netloc, params["action"])==("calendar.google.com",["TEMPLATE"])
    start=datetime.fromtimestamp(page.evaluate("value=>new Date(value).getTime()",local)/1000,timezone.utc)
    assert params["dates"]==[start.strftime("%Y%m%dT%H%M%SZ")+"/"+(start+timedelta(minutes=10)).strftime("%Y%m%dT%H%M%SZ")]
    event=page.evaluate("NabuLocal.getEvents().filter(x=>x.event.type==='practice_rescheduled').at(-1)")
    assert event["status"]=="applied" and event["event"]["dueAt"]==int(start.timestamp()*1000)
    assert set(params)=={"action","text","details","dates"}
    link=params["details"][0].removeprefix("Open the passage: ")
    assert parse_qs(urlsplit(link).fragment)["read"]==["picture-water"]
    print("PASS saved local review time, UTC Google Calendar draft and exact source link")
    with page.expect_download() as download:
        page.locator("#export-session").click()
    archive=Path(temp)/"rescheduled.json"
    download.value.save_as(archive)
    page.locator("#session-file").set_input_files(archive)
    page.locator("#confirm-import").click()
    assert page.evaluate("NabuLocal.getEvents().find(e=>e.event.type==='practice_rescheduled').event.dueAt")==int(start.timestamp()*1000)
    assert page.evaluate("NabuLocal.getState().evidence.length")==0
    page.goto(link)
    expect(page.locator("#selected-word")).to_be_focused()
    expect(page.locator("#selected-word")).to_have_text("水")
    page.goto(base+"#schedule")
    for width in [320,390,1280]:
        page.set_viewport_size({"width":width,"height":820})
        assert page.evaluate("document.documentElement.scrollWidth <= innerWidth"), width
    print("PASS exported schedule restored, calendar return resolved and narrow layout fits")


def check_intro(page, base, temp):
    def fill(motive, target, known, level, goal):
        page.goto(base + "#start")
        expect(page.locator("#intro-deck")).to_be_visible()
        page.locator(f'[name=motive][value={motive}]').check()
        page.locator("#intro-next").click()
        page.locator("#intro-target").select_option(target)
        page.locator("#intro-known").select_option("en")
        for button in page.locator('[data-remove-known]').all():
            button.click()
        if "Arabic" in known or "العربية" in known:
            page.locator("#intro-add-language").select_option("ar")
        page.locator("#intro-next").click()
        page.locator(f'[name=level][value={level}]').check()
        page.locator("#intro-next").click()
        page.locator(f'[name=goal][value={goal}]').check()
        page.locator("#intro-next").click()

    page.goto(base + "#schedule")
    page.locator("#reset").click()
    page.locator("#confirm-reset").click()
    initial = page.evaluate("NabuLocal.getEvents()")
    fill("travel", "zh", "Arabic، English", "new", "read")
    expect(page.locator("#intro-next")).to_have_text("Open with a clue")
    assert page.evaluate("NabuLocal.getEvents()") == initial
    for width in [320, 390, 1100]:
        page.set_viewport_size({"width": width, "height": 740})
        assert page.locator("#intro-deck").evaluate("e=>e.scrollWidth<=e.clientWidth")
    page.locator("#intro-next").click()
    expect(page.locator("#help-content")).to_be_visible()
    expect(page.locator("#selected-word")).to_have_text("水")
    assert page.evaluate("NabuLocal.getState().evidence.length") == 0
    assert page.evaluate("NabuLocal.getEvents().at(-1).event.type") == "help_opened"
    prefs = page.evaluate("NabuLocal.exportRecord().preferences")
    assert prefs["known"] == ["en","ar"]
    page.reload()
    expect(page.locator("#intro-deck")).to_be_hidden()
    assert page.evaluate("NabuLocal.exportRecord().preferences") == prefs
    with page.expect_download() as dl:
        page.locator("#export-session").click()
    path = Path(temp) / "learner-start.json"
    dl.value.save_as(path)
    print("PASS beginner gets an exact illustrated passage, recorded help and zero assessment")
    fill("stories","ru","English","reader","read")
    expect(page.locator("#intro-title")).to_contain_text("Poor Folk")
    page.locator("#intro-back-button").click()
    expect(page.locator("input[name=goal]:checked")).to_have_value("read")
    page.locator("#intro-next").click()
    page.locator("#intro-next").click()
    expect(page.locator("#help-content")).to_be_hidden()
    assert page.evaluate("NabuLocal.getSelection().caseId") == "ru-poor-folk-books"
    print("PASS reader with a literature goal reaches Dostoevsky without opening a clue")
    for goal in ["speak","write"]:
        fill("people","he","العربية","new",goal)
        page.locator("#intro-next").click()
        expect(page.locator("#intro-tip")).to_contain_text("unscored")
        expect(page.locator("#passage")).to_have_attribute("dir","rtl")
        assert page.evaluate("NabuLocal.getState().evidence.length") == 0
    print("PASS spoken and written goals reach an unscored source activity in the selected language")
    fill("people","he","العربية","words","check")
    page.get_by_role("button",name="Read the original passage first").click()
    expect(page.locator("#selected-word")).to_be_focused()
    expect(page.locator("#exercise-dialog")).to_be_hidden()
    assert page.evaluate("NabuLocal.getState().evidence.length") == 0
    print("PASS learner can bypass an English-language check and open the original source")
    fill("people","he","English","words","check")
    expect(page.locator("#intro-next")).to_have_text("Start the reading check")
    page.locator("#intro-next").click()
    expect(page.locator("#exercise-dialog")).to_be_visible()
    assert page.evaluate("NabuLocal.getState().evidence.length") == 0
    page.locator("#answer-form input[type=radio]").first.check()
    page.locator("#submit-answer").click()
    page.locator("#back-source").click()
    expect(page.locator("#selected-word")).to_be_focused()
    assert page.evaluate("NabuLocal.getState().evidence.length") == 1
    fill("people","he","English","words","check")
    expect(page.locator("#intro-description")).to_contain_text("every available check")
    expect(page.locator("#intro-next")).to_have_text("Open the passage")
    page.keyboard.press("Escape")
    print("PASS only a submitted fresh response adds evidence and an exhausted check falls back to reading")
    page.locator("#session-file").set_input_files(path)
    page.locator("#confirm-import").click()
    page.reload()
    page.wait_for_function("Boolean(window.NabuLocal)")
    assert page.evaluate("NabuLocal.exportRecord().preferences") == prefs
    assert page.evaluate("NabuLocal.getSelection().caseId") == "picture-water"
    assert page.evaluate("NabuLocal.getState().evidence.length") == 0
    page.goto(base + "#start")
    expect(page.locator("input[name=motive]:checked")).to_have_value("travel")
    page.locator("#intro-next").click()
    expect(page.locator("#intro-known")).to_have_value("en")
    page.keyboard.press("Escape")
    print("PASS preferences reopen, survive export/import and remain isolated to the restored learner session")


def check(chromium=None, url=None, previous=None, browser_name="chromium"):
    base = url.rstrip("/") + "/" if url else "https://nabu.test/"
    packs = json.loads((ROOT / "sentences/replay.json").read_text())
    errors = []
    with sync_playwright() as pw, TemporaryDirectory() as temp:
        browser = getattr(pw, browser_name).launch(executable_path=chromium if browser_name == "chromium" else None)
        ctx = browser.new_context(accept_downloads=True, timezone_id="America/Detroit")
        if not url:
            allowed = {
                str(path.relative_to(ROOT)): path
                for root in [
                    ROOT,
                    ROOT / "art", ROOT / "reading", ROOT / "locale", ROOT / "vocabulary-map",
                    ROOT / "sentences",
                    ROOT / "engine-lab", ROOT / "schedule", ROOT / "water", ROOT / "welcome", ROOT / "vocabulary",
                ]
                for path in root.iterdir()
                if path.is_file()
                and path.suffix in {".html", ".svg", ".css", ".json", ".js", ".mjs", ".jpg", ".ics", ".bin"}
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
            page.wait_for_function("Boolean(window.NabuLocal)")
            if page.locator("#intro-deck").is_visible():
                page.locator("#intro-skip").click()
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
            expect(page.locator("#intro-deck")).to_be_visible()
            assert page.evaluate("NabuLocal.getEvents()") == []
            page.locator("#intro-skip").click()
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
        page.wait_for_function("Boolean(window.NabuLocal)")
        assert page.evaluate("NabuLocal.getEvents()") == saved_state
        assert not errors, errors
        print("PASS sentence replay isolated from reader history; no JavaScript errors")
        check_water_and_schedule(page,base,temp)
        check_intro(page, base, temp)
        assert not errors, errors
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--browser", choices=["chromium", "firefox", "webkit"], default="chromium")
    parser.add_argument("--chromium")
    parser.add_argument("--url")
    parser.add_argument("--previous-index")
    args = parser.parse_args()
    check(args.chromium, args.url, args.previous_index, args.browser)
