"""Browser acceptance for the grammar explorer on the aligned reader branch."""
import json
import unittest
from pathlib import Path
from playwright.sync_api import expect
from check_session_edges import SessionEdges


class Grammar(unittest.TestCase):
    setUpClass = classmethod(SessionEdges.setUpClass.__func__)
    setUp = SessionEdges.setUp
    tearDown = SessionEdges.tearDown
    page = SessionEdges.page

    def test_read_lookup_and_return_in_every_language(self):
        p = self.page('#read=fr-negation')
        p.set_viewport_size({'width': 390, 'height': 820})
        languages = p.locator('#entry-language option').evaluate_all('opts=>opts.map(o=>o.value)')
        for lang in languages:
            with self.subTest(language=lang):
                p.locator('#entry-language').select_option(lang)
                selected = p.locator('#entry-passage').input_value()
                p.locator('#entry-open').click()
                expect(p.locator('#passage')).to_have_attribute('lang', lang)
                original = p.locator('#passage').text_content()
                p.locator('#selected-word').click()
                expect(p.locator('.reading-card #help-content')).to_be_visible()
                p.locator('#close-help').click()
                p.locator('#grammar-open').click()
                expect(p.locator('#grammar-content h3')).to_have_text('In this passage')
                p.locator('#grammar-example').click()
                expect(p.locator('#grammar-language')).to_have_value(lang)
                p.locator('#grammar-content li button').first.click()
                p.locator('#grammar-return').click()
                expect(p.locator('#selected-word')).to_be_focused()
                self.assertEqual(p.locator('#passage').text_content(), original)
                self.assertEqual(p.evaluate('NabuLocal.getSelection().caseId'), selected)
        self.assertEqual(p.evaluate('NabuLocal.getState().evidence'), [])

    def test_question_pattern_report_and_map(self):
        p = self.page('#read=es-letter')
        p.set_viewport_size({'width': 360, 'height': 800})
        p.locator('#grammar-open').click()
        p.locator('#grammar-query').fill('What’s the second-person singular of concentrated in Spanish?')
        out = p.locator('#grammar-content')
        self.assertEqual(out.locator('li button').all_text_contents(),
                         ['te concentraste', 'estás concentrado', 'estás concentrada', 'concentraste'])
        out.get_by_role('button', name='te concentraste', exact=True).click()
        expect(out.locator('.grammar-sentence')).to_have_text('Te concentraste en el texto.')
        out.get_by_role('button', name='I used this in conversation').click()
        expect(out.get_by_role('button', name='Conversation use recorded')).to_be_disabled()
        self.assertTrue(p.locator('#grammar-dialog').evaluate('el=>el.scrollWidth<=el.clientWidth'))
        out.get_by_role('button', name='tú · preterite').click()
        self.assertIn('te enfocaste', out.locator('li button').all_text_contents())
        out.get_by_role('button', name='te fijaste').click()
        expect(out.locator('.grammar-sentence')).to_have_text('Te fijaste en el detalle.')
        p.locator('#grammar-back').click()
        p.locator('#grammar-back').click()
        expect(out.locator('.grammar-sentence')).to_have_text('Te concentraste en el texto.')
        out.get_by_role('button', name='Forms of this term').click()
        out.get_by_role('button', name='te concentraste', exact=True).click()
        p.locator('#grammar-return').click()
        expect(p.locator('#selected-word')).to_be_focused()
        self.assertEqual(p.evaluate('NabuLocal.getSelection().caseId'), 'es-letter')
        p.reload()
        self.assertEqual(p.evaluate('NabuLocal.getState().evidence'), [])
        self.assertEqual(p.evaluate('NabuLocal.getState().helpEvents.map(h=>h.kind)'), ['grammar_context'])
        events = p.evaluate('NabuLocal.exportRecord().events')
        self.assertEqual(sum(e['event']['type'] == 'conversation_use' for e in events), 1)
        p.goto(self.base+'vocabulary-map/')
        p.locator('#readerExpressions summary').click()
        box = p.locator('#readerExpressions')
        expect(box).to_contain_text('1 self-report')
        box.get_by_role('link', name='te concentraste', exact=True).click()
        expect(out.locator('.grammar-sentence')).to_have_text('Te concentraste en el texto.')
        self.assertEqual(p.evaluate('NabuLocal.exportRecord().events'), events)

    def test_discontinuous_selection_return_and_fresh_check(self):
        p = self.page('#read=fr-negation')
        # Select the second half of the negative construction in the original.
        p.locator('#selected-word').evaluate("""el=>{
          const r=document.createRange(), t=el.firstChild;
          r.setStart(t,8);r.setEnd(t,11);getSelection().removeAllRanges();getSelection().addRange(r);
        }""")
        p.locator('#look-up-selection').click()
        out = p.locator('#grammar-content')
        out.get_by_role('button', name='ne … pas').click()
        self.assertEqual(out.locator('.grammar-sentence mark').all_text_contents(), ['ne','pas'])
        out.locator('.meaning').get_by_role('button', name='does not').click()
        self.assertEqual(out.locator('.original [aria-pressed=true]').all_text_contents(), ['ne','pas'])
        out.get_by_role('button', name='ne … pas', exact=True).click()
        p.locator('#grammar-return').click()
        p.wait_for_function("getSelection().toString() === 'pas'")
        self.assertEqual(p.evaluate('NabuLocal.getState().evidence'), [])
        p.locator('#try-check').click()
        expect(p.locator('#grammar-dialog')).to_be_hidden()
        p.locator('#choices input').first.check()
        p.locator('#submit-answer').click()
        p.locator('#back-source').click()
        attempt = p.evaluate('Object.values(NabuLocal.getState().attempts)[0]')
        self.assertEqual(attempt['helpBeforeResponse'], [])
        self.assertIn('grammar_pattern', [e['kind'] for e in attempt['priorContextHelp']])
        self.assertEqual(len(p.evaluate('NabuLocal.getState().evidence')), 1)

    def test_guide_to_grammar_uses_selected_translation_pieces(self):
        p = self.page('#read=fr-negation')
        p.locator('#guide-toggle').click()
        guide = p.locator('#reading-guide')
        negative = guide.get_by_role('button', name='does not')
        negative.click()
        p.locator('#grammar-open').click()
        expect(p.locator('#grammar-content li')).to_have_count(1)
        p.locator('#grammar-return').click()
        expect(negative).to_be_focused()
        guide.get_by_role('button', name='drink', exact=True).click()
        p.locator('#grammar-open').click()
        expect(p.locator('#grammar-content')).to_contain_text('No authored grammar reading for these exact pieces')
        expect(p.locator('#grammar-content li')).to_have_count(0)

    def test_classifier_and_imported_language(self):
        p = self.page('#read=zh-two-volumes')
        p.locator('#grammar-open').click()
        out = p.locator('#grammar-content')
        out.get_by_role('button', name='本', exact=True).click()
        expect(out).to_contain_text('no separately aligned expression')
        self.assertEqual(out.locator('.original').text_content(), '我买了两本书。')
        self.assertEqual(out.locator('.meaning [aria-pressed=true]').count(), 0)
        p.locator('#grammar-back').click()
        pack = Path(__file__).resolve().parents[1] / 'reading/example-finnish.json'
        p.locator('#grammar-file').set_input_files(pack)
        expect(p.locator('#grammar-status')).to_contain_text('loaded')
        out.get_by_role('button', name='talossa').click()
        out.locator('.meaning').get_by_role('button', name='in', exact=True).click()
        self.assertEqual(out.locator('.original [aria-pressed=true]').all_text_contents(), ['ssa'])
        out.locator('.meaning').get_by_role('button', name='the', exact=True).click()
        self.assertEqual(out.locator('.original [aria-pressed=true]').count(), 0)
        out.get_by_role('button', name='I used this in conversation').click()
        p.locator('#grammar-return').click()
        record = p.evaluate('NabuLocal.exportRecord()')
        fresh = self.browser.new_context()
        self.addCleanup(fresh.close)
        q = fresh.new_page()
        q.goto(self.base+'#read=picture-book')
        q.locator('#session-file').set_input_files({'name':'session.json','mimeType':'application/json','buffer':json.dumps(record).encode()})
        q.locator('#confirm-import').click()
        q.goto(self.base+'#grammar-history')
        history = q.locator('#grammar-content')
        expect(history).to_contain_text('Olen talossa.')
        self.assertEqual(q.evaluate('NabuLocal.getState().evidence'), [])
        p.reload()
        p.locator('#grammar-open').click()
        p.locator('#grammar-language').select_option('fi')
        out.get_by_role('button', name='talossa').click()
        expect(out.get_by_role('button',name='Conversation use recorded')).to_be_disabled()


if __name__ == '__main__':
    unittest.main()
