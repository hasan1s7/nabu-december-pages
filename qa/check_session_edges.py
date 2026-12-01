"""Browser regressions for local sessions. Set NABU_QA_BROWSER, optional NABU_CHROMIUM and NABU_QA_BASE."""
import functools
import json
import os
import threading
import unittest
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from playwright.sync_api import expect, sync_playwright

ROOT = Path(__file__).resolve().parents[1]
KEY = "nabu.push-pull.local.v2"


class QuietFiles(SimpleHTTPRequestHandler):
    def log_message(self, *_):
        pass


class SessionEdges(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.base = os.environ.get("NABU_QA_BASE")
        if not cls.base:
            server = ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(QuietFiles, directory=ROOT))
            threading.Thread(target=server.serve_forever, daemon=True).start()
            cls.addClassCleanup(server.server_close)
            cls.addClassCleanup(server.shutdown)
            cls.base = f"http://127.0.0.1:{server.server_port}/"
        cls.pw = sync_playwright().start()
        cls.addClassCleanup(cls.pw.stop)
        engine = os.environ.get("NABU_QA_BROWSER", "chromium")
        if engine not in {"chromium", "firefox", "webkit"}:
            raise ValueError(f"Unknown browser {engine}")
        executable = os.environ.get("NABU_CHROMIUM") if engine == "chromium" else None
        cls.browser = getattr(cls.pw, engine).launch(executable_path=executable)
        cls.addClassCleanup(cls.browser.close)

    def setUp(self):
        self.ctx = self.browser.new_context(timezone_id="America/New_York")
        self.addCleanup(self.ctx.close)
        self.errors = []
        self.ctx.on("weberror", lambda error: self.errors.append(str(error.error)))

    def tearDown(self):
        self.assertEqual(self.errors, [])

    def page(self, route=""):
        p = self.ctx.new_page()
        p.goto(self.base + route)
        p.wait_for_function("Boolean(window.NabuLocal)")
        return p

    def raw(self, p):
        return p.evaluate("key => localStorage.getItem(key)", KEY)

    def record(self, p):
        return p.evaluate("NabuLocal.exportRecord()")

    def upload(self, p, data):
        p.locator("#session-file").set_input_files({
            "name":"reader.json", "mimeType":"application/json", "buffer":json.dumps(data).encode()
        })

    def test_idle_second_tab_does_not_write(self):
        first = self.page("#read=picture-book")
        before = self.raw(first)
        other = self.page()
        self.assertEqual(before, self.raw(other))
        expect(first.locator("#storage-conflict")).to_be_hidden()
        first.locator("#save").click()
        expect(other.locator("#storage-conflict")).to_be_visible()

    def test_open_check_survives_second_tab(self):
        first = self.page("#read=picture-water")
        first.locator("#try-check").click()
        expect(first.locator("#exercise-dialog")).to_be_visible()
        before = self.raw(first)
        other = self.page()
        self.assertEqual(before, self.raw(other))
        expect(other.locator("#storage-conflict")).to_be_visible()
        other.locator("#conflict-reload").click()
        self.assertEqual(before, self.raw(other))
        first.locator("#choices input").first.check()
        first.locator("#submit-answer").click()
        first.locator("#back-source").click()
        expect(first.locator("#selected-word")).to_be_focused()
        other.locator("#conflict-reload").click()
        self.assertEqual(first.evaluate("NabuLocal.getState().evidence"), other.evaluate("NabuLocal.getState().evidence"))
        self.assertEqual(len(other.evaluate("NabuLocal.getState().evidence")), 1)

    def test_recover_after_the_original_tab_closes(self):
        first = self.page("#read=picture-house")
        first.locator("#try-check").click()
        expect(first.locator("#exercise-dialog")).to_be_visible()
        other = self.page()
        expect(other.locator("#storage-conflict")).to_be_visible()
        first.close()
        other.locator("#conflict-reload").click()
        expect(other.locator("#storage-conflict")).to_be_hidden()
        state = other.evaluate("NabuLocal.getState()")
        self.assertEqual(len(state["attempts"]), 1)
        attempt = next(iter(state["attempts"].values()))
        self.assertEqual((attempt["status"],attempt["responseState"]),("abandoned","missing"))
        self.assertEqual(attempt["source"],state["currentSource"])
        self.assertEqual(state["evidence"], [])

    def test_quota_failure_preserves_saved_bytes_and_portable_action(self):
        p = self.page("#read=picture-sun")
        before = self.raw(p)
        p.evaluate("""() => { Storage.prototype.setItem = () => {
          throw new DOMException('Out of space', 'QuotaExceededError');
        }}""")
        p.locator("#save").click()
        expect(p.locator("#saved-badge")).to_have_text("1")
        self.assertEqual(self.raw(p),before)
        self.assertEqual(self.record(p)["events"][-1]["event"]["type"],"save")
        expect(p.locator("#persistence")).to_contain_text("Export")

    def test_stale_reset_keeps_newer_saved_work(self):
        first = self.page("#read=picture-book")
        first.locator("#reset").click()
        other = self.page("#read=picture-water")
        other.locator("#save").click()
        before = self.raw(other)
        expect(first.locator("#storage-conflict")).to_be_attached()
        first.locator("#confirm-reset").click()
        self.assertEqual(before, self.raw(other))
        expect(first.locator("#reset-dialog")).to_be_hidden()
        expect(first.locator("#storage-conflict")).to_be_visible()

    def test_reloading_exact_return_does_not_duplicate_the_visit(self):
        p = self.page("#read=picture-water&rev=authored-2026-11-27-v1&anchor=occurrence-picture-water")
        before = self.record(p)["events"]
        p.reload()
        expect(p.locator("#selected-word")).to_be_focused()
        self.assertEqual(before, self.record(p)["events"])

    def test_import_from_schedule_survives_reload(self):
        p = self.page("#read=picture-sun")
        archive = self.record(p)
        p.get_by_role("button", name="Schedule", exact=True).click()
        self.upload(p, archive)
        p.locator("#confirm-import").click()
        expect(p.locator("#view-read")).to_be_visible()
        p.reload()
        expect(p.locator("#view-read")).to_be_visible()
        expect(p.locator("#selected-word")).to_have_text("太阳")
        self.assertEqual(self.record(p)["events"], archive["events"])

    def test_real_interruption_adds_one_missing_response(self):
        p = self.page("#read=he-tea")
        p.locator("#try-check").click()
        expect(p.locator("#exercise-dialog")).to_be_visible()
        p.reload()
        p.wait_for_function("Boolean(window.NabuLocal)")
        for _ in range(2):
            state = p.evaluate("NabuLocal.getState()")
            attempts = list(state["attempts"].values())
            self.assertEqual(len(attempts), 1)
            self.assertEqual((attempts[0]["status"], attempts[0]["responseState"]), ("abandoned", "missing"))
            self.assertEqual(state["evidence"], [])
            p.reload()
            p.wait_for_function("Boolean(window.NabuLocal)")

    def test_in_check_help_and_repeat_never_create_fresh_evidence(self):
        p = self.page("#read=he-tea")
        for use_help in (True, False):
            p.locator("#try-check").click()
            if use_help:
                p.locator("#need-hint").click()
            p.locator("#choices input").first.check()
            p.locator("#submit-answer").click()
            p.locator("#back-source").click()
            expect(p.locator("#selected-word")).to_be_focused()
            p.reload()
            p.wait_for_function("Boolean(window.NabuLocal)")
        state = p.evaluate("NabuLocal.getState()")
        self.assertEqual(state["evidence"], [])
        first, repeat = state["attempts"].values()
        self.assertEqual(first["assistance"], "assisted")
        self.assertTrue(repeat["repeated"])
        self.assertEqual(first["source"], repeat["source"])

    def test_cancelled_or_invalid_import_keeps_learner(self):
        p = self.page("#read=picture-water")
        p.locator("#save").click()
        saved = self.raw(p)
        archive = self.record(p)
        self.upload(p, archive)
        p.locator("#cancel-import").click()
        self.assertEqual(saved, self.raw(p))
        for change in [{"version":999}, {"preferences":{"goal":"read"}}, {"events":[None]}]:
            self.upload(p, {**archive, **change})
            expect(p.locator("#notice")).to_contain_text("Import refused")
            self.assertEqual(saved, self.raw(p))
            expect(p.locator("#import-dialog")).to_be_hidden()

    def test_keyboard_onboarding_and_cancelled_answers(self):
        p = self.page("#start")
        p.set_viewport_size({"width":320, "height":568})
        initial = self.record(p)
        def advance():
            p.locator("#intro-next").focus()
            p.keyboard.press("Enter")
        def check_slide(number):
            d = p.locator("#intro-deck")
            expect(d).to_have_attribute("data-slide", str(number))
            self.assertTrue(d.evaluate("e => e.scrollWidth <= e.clientWidth"))
            for image in ("#intro-front","#intro-back"):
                p.wait_for_function("sel => {const i=document.querySelector(sel);return i.complete && i.naturalWidth>0}", arg=image)
            self.assertTrue(p.evaluate("document.getElementById('intro-deck').contains(document.activeElement)"))
        check_slide(0)
        advance()
        expect(p.locator("input[name=motive]").first).to_be_focused()
        p.keyboard.press("Space")
        advance()
        check_slide(1)
        advance()
        expect(p.locator("#intro-target")).to_be_focused()
        p.keyboard.press("Home")
        p.keyboard.press("ArrowDown")
        p.locator("#intro-known").select_option("en")
        p.locator("#intro-add-language").select_option("ar")
        advance()
        check_slide(2)
        p.locator("input[name=level]").first.focus()
        p.keyboard.press("Space")
        advance()
        check_slide(3)
        p.locator("input[name=goal]").first.focus()
        p.keyboard.press("Space")
        advance()
        check_slide(4)
        self.assertEqual(self.record(p)["events"], initial["events"])
        p.keyboard.press("Escape")
        self.assertNotIn("preferences", self.record(p))
        p.locator("#intro-entry").click()
        expect(p.locator("input[name=motive]:checked")).to_have_count(0)

    def test_no_browser_storage_can_export_work(self):
        self.ctx.add_init_script("""for (const method of ['getItem','setItem']) {
          Storage.prototype[method] = () => { throw new DOMException('Unavailable','SecurityError') }
        }""")
        p = self.page("#read=picture-book")
        p.locator("#save").click()
        expect(p.locator("#persistence")).to_contain_text("only in this tab")
        with p.expect_download() as download:
            p.locator("#export-session").click()
        data = json.loads(download.value.path().read_bytes())
        self.assertEqual(data["events"][-1]["event"]["type"], "save")
        self.assertEqual(p.evaluate("NabuLocal.getState().evidence"), [])
        p.reload()
        p.wait_for_function("Boolean(window.NabuLocal)")
        expect(p.locator("#saved-badge")).to_have_text("0")
        self.upload(p, data)
        p.locator("#confirm-import").click()
        expect(p.locator("#saved-badge")).to_have_text("1")

    def test_explicit_recovery_without_web_locks(self):
        self.ctx.add_init_script("Object.defineProperty(navigator,'locks',{value:undefined})")
        p = self.page("#read=he-tea")
        p.locator("#try-check").click()
        expect(p.locator("#exercise-dialog")).to_be_visible()
        before = self.raw(p)
        p.reload()
        expect(p.locator("#conflict-reload")).to_have_text("Recover unfinished check")
        self.assertEqual(self.raw(p), before)
        p.locator("#conflict-reload").click()
        expect(p.locator("#storage-conflict")).to_be_hidden()
        state = p.evaluate("NabuLocal.getState()")
        self.assertEqual(next(iter(state["attempts"].values()))["responseState"],"missing")
        self.assertEqual(state["evidence"], [])

    def test_two_learners_restore_in_reverse_order(self):
        a = self.page("#read=he-tea")
        a.locator("#try-check").click()
        a.locator("#choices input").first.check()
        a.locator("#submit-answer").click()
        a.locator("#back-source").click()
        first = self.record(a)
        with self.browser.new_context() as independent:
            b = independent.new_page()
            b.goto(self.base+"#read=picture-water")
            b.locator("#selected-word").click()
            b.locator("#save").click()
            second = self.record(b)
            self.assertNotEqual(first["sessionId"],second["sessionId"])
            for saved, case, count in [(second,"picture-water",0),(first,"he-tea",1)]:
                self.upload(a,saved)
                a.locator("#confirm-import").click()
                a.reload()
                a.wait_for_function("Boolean(window.NabuLocal)")
                self.assertEqual(a.evaluate("NabuLocal.getSelection().caseId"),case)
                self.assertEqual(len(a.evaluate("NabuLocal.getState().evidence")),count)
                restored = self.record(a)
                self.assertEqual((restored["sessionId"],restored["events"]),(saved["sessionId"],saved["events"]))
            self.assertEqual(self.record(b)["events"],second["events"])

    def test_source_selection_matches_only_the_authored_occurrence(self):
        p = self.page("#read=picture-water")
        p.locator(".passage-library summary").click()
        look = p.locator("#look-up-selection")

        def select(element):
            element.evaluate("""el => { const r = document.createRange(); r.selectNodeContents(el);
                const s = getSelection(); s.removeAllRanges(); s.addRange(r); }""")

        count = 0
        languages = p.locator("#language-select option").evaluate_all("rows => rows.map(o => o.value)")
        for language in languages:
            p.locator("#language-select").select_option(language)
            ids = p.locator("#case-list [data-case-id]").evaluate_all("rows => rows.map(r => r.dataset.caseId)")
            for case in ids:
                with self.subTest(language=language, case=case):
                    p.locator(f'#case-list [data-case-id="{case}"]').click()
                    select(p.locator("#passage"))
                    look.click()
                    expect(p.locator("#selection-result")).to_contain_text("No authored clue")
                    expect(p.locator("#help-content")).to_be_hidden()
                    select(p.locator("#selected-word"))
                    look.click()
                    expect(p.locator("#help-content")).to_be_visible()
                    expect(p.locator("#selection-result")).to_be_hidden()
                    p.locator("#close-help").click()
                    expect(p.locator("#selected-word")).to_be_focused()
                    count += 1
        self.assertEqual(count, 31)
        self.assertEqual(len(languages), 14)
        self.assertEqual(len([e for e in self.record(p)["events"] if e["event"]["type"] == "help_opened"]), count)
        self.assertEqual(p.evaluate("NabuLocal.getState().evidence.length"), 0)

    def test_all_catalog_occurrences_and_fresh_results(self):
        p = self.page("#read=picture-water")
        p.locator(".passage-library summary").click()
        languages = p.locator("#language-select option").evaluate_all("opts=>opts.map(o=>o.value)")
        bindings = set()
        correct = 0
        for language in languages:
            p.locator("#language-select").select_option(language)
            ids = p.locator("#case-list [data-case-id]").evaluate_all("els=>els.map(e=>e.dataset.caseId)")
            self.assertTrue(ids, language)
            for case_id in ids:
                with self.subTest(language=language, case=case_id):
                    p.locator(f'#case-list [data-case-id="{case_id}"]').click()
                    source = p.evaluate("NabuLocal.getState().currentSource")
                    target = p.locator("#selected-word").inner_text()
                    p.locator("#selected-word").click()
                    expect(p.locator("#help-content")).to_be_visible()
                    p.locator("#try-check").click()
                    expect(p.locator("#exercise-dialog")).to_be_visible()
                    key = p.evaluate("""() => {const s=NabuLocal.getState();return s.items[s.attempts[s.activeAttemptId].itemKey].answerKey}""")
                    options = p.locator("#choices input").evaluate_all("els => els.map(e=>e.value)")
                    choose_correct = len(bindings)%2 == 0
                    response = key if choose_correct else next(value for value in options if value!=key)
                    p.locator("#choices input").nth(options.index(response)).check()
                    p.locator("#submit-answer").click()
                    p.locator("#back-source").click()
                    expect(p.locator("#selected-word")).to_be_focused()
                    expect(p.locator("#selected-word")).to_have_text(target)
                    record = p.evaluate("NabuLocal.getState().evidence.at(-1)")
                    self.assertEqual(record["source"],source)
                    self.assertEqual(record["scope"],"one_exact_authored_item")
                    self.assertEqual(record["assistance"],"unaided")
                    self.assertEqual(record["result"],"correct" if choose_correct else "incorrect")
                    self.assertGreater(len(record["priorContextHelp"]),0)
                    self.assertEqual(record["proficiency"],"unknown")
                    binding = tuple(source[k] for k in ("language","sourceId","revision","anchor"))
                    self.assertNotIn(binding, bindings)
                    bindings.add(binding)
                    correct += choose_correct
        self.assertEqual(len(bindings),31)
        self.assertEqual(len(languages),14)
        self.assertEqual(len(p.evaluate("NabuLocal.getState().evidence")),31)
        print(f"Verified {len(bindings)} exact occurrences across {len(languages)} languages ({correct} correct, {len(bindings)-correct} incorrect).", flush=True)

    def test_wrong_occurrence_is_refused(self):
        p = self.page("#read=picture-water")
        before = self.raw(p)
        p.goto(self.base + "#read=picture-book&anchor=occurrence-picture-water")
        expect(p.locator("#notice")).to_contain_text("unavailable")
        expect(p.locator("#selected-word")).to_have_text("水")
        self.assertEqual(before, self.raw(p))


if __name__ == "__main__":
    unittest.main(verbosity=2)
