import unittest
from playwright.sync_api import expect
from check_session_edges import SessionEdges


class Aligned(unittest.TestCase):
    setUpClass = classmethod(SessionEdges.setUpClass.__func__)
    setUp = SessionEdges.setUp
    tearDown = SessionEdges.tearDown
    page = SessionEdges.page

    def test_hebrew_phrase_and_evidence(self):
        p=self.page('#read=he-tea')
        p.locator('#guide-toggle').click()
        guide=p.locator('#reading-guide')
        guide.get_by_role('button',name='al p’nei',exact=True).click()
        for label in ['על פני','al p’nei','over']:
            expect(guide.get_by_role('button',name=label,exact=True)).to_have_attribute('aria-pressed','true')
        p.locator('header [data-interface-language]').select_option('ar')
        guide.get_by_role('button',name='على',exact=True).click()
        expect(guide.get_by_role('button',name='על פני',exact=True)).to_have_attribute('aria-pressed','true')
        self.assertEqual(p.evaluate('NabuLocal.getState().evidence.length'),0)
        p.locator('#try-check').click()
        expect(guide).to_be_hidden()
        p.locator('#choices [value=tea]').check()
        p.locator('#submit-answer').click()
        p.locator('#back-source').click()
        a=p.evaluate('Object.values(NabuLocal.getState().attempts)[0]')
        self.assertEqual(a['priorContextHelp'][0]['kind'],'aligned_reading')
        self.assertEqual(a['helpBeforeResponse'],[])
        p.reload();expect(p.locator('html')).to_have_attribute('lang','ar')
        expect(p.locator('#selected-word')).to_have_text('תה')
        p.locator('#word-profile').click()
        expect(p.locator('#v-reading .meaning')).to_contain_text('شاي')
        for skill in ['recall','production']:
            p.locator('[data-v-skill='+skill+']').click()
            self.assertEqual(p.evaluate('NabuLocal.getState().evidence.length'),1)

    def test_reverse_script_and_same_script(self):
        p=self.page('#read=fr-negation')
        p.locator('header [data-interface-language]').select_option('ar')
        p.locator('#guide-toggle').click()
        line=p.locator('#reading-guide .reading')
        expect(line).to_be_visible()
        self.assertNotEqual(line.inner_text(),p.locator('#reading-guide .original').inner_text())
        line.locator('button').nth(1).click()
        expect(p.locator('#reading-guide .original button').nth(1)).to_have_attribute('aria-pressed','true')
        p.locator('header [data-interface-language]').select_option('es')
        expect(line).to_have_count(0)

    def test_discontinuous_french(self):
        p=self.page('#read=fr-negation');p.locator('#guide-toggle').click()
        g=p.locator('#reading-guide')
        g.get_by_role('button',name='does not',exact=True).click()
        self.assertEqual(g.locator('.original [aria-pressed=true]').all_text_contents(),['ne','pas'])
        g.get_by_role('button',name='drink',exact=True).click()
        self.assertEqual(g.locator('.original [aria-pressed=true]').all_text_contents(),['boit'])

    def test_levantine_and_chinese(self):
        p=self.page('#read=picture-water')
        p.locator('a[href="./reading/"]').click()
        p.get_by_role('button',name='I spoke',exact=True).click()
        self.assertEqual(p.locator('.original [aria-pressed=true]').all_text_contents(),['كلم','ت'])
        expect(p.locator('#pieces')).to_contain_text('could indicate')
        p.goto(self.base+'sentences/');p.locator('[data-action=help]').click()
        p.get_by_role('button',name='lǎoshī',exact=True).click()
        expect(p.get_by_role('button',name='老师。',exact=True)).to_have_attribute('aria-pressed','true')
        p.locator('[data-action=return]').click();p.locator('[data-action=check]').click()
        expect(p.locator('.guide-row')).to_have_count(0)

    def test_locales_keep_source_and_switch_meaning(self):
        p=self.page('#read=he-tea');p.locator('#guide-toggle').click()
        for code in 'ar zh fr ru es tr de ko ja it sw he pt en'.split():
            p.locator('header [data-interface-language]').select_option(code)
            expect(p.locator('html')).to_have_attribute('lang',code)
            expect(p.locator('#reading-guide .meaning')).to_have_attribute('lang',code)
            expect(p.locator('#selected-word')).to_have_text('תה')
        self.assertEqual(p.evaluate('NabuLocal.getState().evidence.length'),0)

    def test_graph_and_locale(self):
        p=self.page('#read=picture-water');p.locator('a[href="./vocabulary-map/"]').first.click()
        expect(p.locator('#catalogCount')).to_have_text('4,320',timeout=60000)
        p.locator('#viewScope').select_option('catalog');p.locator('#searchInput').fill('水')
        p.locator('#searchResults button').first.click()
        expect(p.locator('.selected-word .meaning')).to_be_visible()
        p.locator('[data-interface-language]').select_option('fr')
        expect(p.locator('html')).to_have_attribute('lang','fr')

if __name__=='__main__':
    unittest.main()
