"""Run the vocabulary and language-switch walkthrough against local files or Pages."""
import unittest
from playwright.sync_api import expect
import check_session_edges as edges


class Words(unittest.TestCase):
    setUpClass = classmethod(edges.SessionEdges.setUpClass.__func__)
    setUp = edges.SessionEdges.setUp
    tearDown = edges.SessionEdges.tearDown
    page = edges.SessionEdges.page

    def test_switch_and_exact_evidence(self):
        p = self.page('#read=picture-water')
        p.locator('#try-check').click()
        p.locator('#choices input[value="meaning"]').check()
        p.locator('#submit-answer').click()
        p.locator('#back-source').click()
        p.locator('#word-profile').click()
        expect(p.locator('#v-name')).to_have_text('水')
        expect(p.locator('#v-score')).to_have_text('1 of 1')
        before = p.evaluate('NabuLocal.getEvents().length')
        circle = p.locator('[data-ring="recognition"]')
        transform = circle.evaluate('e=>e.getBoundingClientRect().x')
        p.locator('#v-language').select_option('ar')
        expect(p.locator('#v-language')).to_have_value('ar')
        expect(p.locator('#v-name')).to_have_attribute('lang','ar')
        expect(p.locator('#v-score')).to_have_text('Not assessed')
        self.assertAlmostEqual(transform,circle.evaluate('e=>e.getBoundingClientRect().x'))
        p.locator('#v-swap').focus()
        p.keyboard.press('Enter')
        expect(p.locator('#v-name')).to_have_text('水')
        expect(p.locator('#v-score')).to_have_text('1 of 1')
        p.locator('[data-v-skill="recall"]').click()
        expect(p.locator('#v-score')).to_have_text('Not assessed')
        p.locator('#v-language').select_option('fr')
        expect(p.locator('#v-dimension')).to_have_text('Recall')
        p.reload()
        expect(p.locator('#v-name')).to_have_text('eau')
        self.assertEqual(before,p.evaluate('NabuLocal.getEvents().length'))
        other=self.browser.new_context()
        try:
            q=other.new_page();q.goto(self.base+'#word=food.water&lang=zh-CN')
            expect(q.locator('#v-score')).to_have_text('Not assessed')
        finally: other.close()

    def test_rapid_changes_settle_on_requested_language(self):
        p=self.page('#word=food.water&lang=en')
        expect(p.locator('#v-name')).to_have_text('water')
        p.emulate_media(reduced_motion='no-preference')
        p.locator('#v-language').focus()
        p.locator('#v-language').select_option('fr')
        expect(p.locator('#v-name')).to_have_text('eau')
        p.locator('#v-language').select_option('he')
        expect(p.locator('#v-name')).to_have_text('מים')
        expect(p.locator('#v-map .v-old-label')).to_have_count(0)
        self.assertEqual(p.locator('#v-center').inner_text(),'מים')
        p.keyboard.press('Tab')
        expect(p.locator('#v-swap')).to_be_focused()
        p.keyboard.press('Enter')
        expect(p.locator('#v-name')).to_have_text('eau')

    def test_languages_directory_limits_and_motion(self):
        p=self.page('#word=food.tea&lang=sw')
        p.emulate_media(reduced_motion='reduce')
        p.set_viewport_size({'width':375,'height':780})
        labels=p.locator('#v-language option')
        expect(labels).to_have_count(14)
        for lang in labels.evaluate_all('os=>os.map(o=>o.value)'):
            p.locator('#v-language').select_option(lang)
            expect(p.locator('#v-name')).to_have_attribute('lang',lang)
            expect(p.locator('#v-meta')).not_to_contain_text('unavailable')
            self.assertFalse(p.evaluate("document.querySelector('#v-identity').getAnimations().length>0"))
        self.assertFalse(p.evaluate('document.documentElement.scrollWidth>innerWidth'))
        p.locator('#v-language').select_option('en')
        p.locator('#v-search').fill('bank')
        expect(p.locator('#v-list a[href*="city.bank"]')).to_be_visible()
        expect(p.locator('#v-list a[href*="passage.en-river-bank"]')).to_be_visible()
        p.locator('#v-list a[href*="city.bank"]').click()
        expect(p.locator('#v-meta')).to_contain_text('financial institution')
        p.locator('#v-language').select_option('he')
        expect(p.locator('#v-name')).to_have_text('בנק')
        expect(p.locator('#v-list a')).to_have_count(24)
        p.go_back()
        expect(p.locator('#v-name')).to_have_text('bank')


if __name__=='__main__':
    unittest.main(verbosity=2)
