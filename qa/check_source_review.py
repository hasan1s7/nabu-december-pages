"""Exercise actual reader session exports, multi-participant aggregation and reload."""
import json
import unittest
from playwright.sync_api import expect
from check_session_edges import SessionEdges

class Review(unittest.TestCase):
    setUpClass = classmethod(SessionEdges.setUpClass.__func__)
    setUp = SessionEdges.setUp
    tearDown = SessionEdges.tearDown
    page = SessionEdges.page

    def test_reader_and_media_cohort(self):
        p=self.page('#read=fr-negation')
        p.locator('#save').click()
        p.locator('#save-reason [name=intent]').select_option('both')
        p.locator('#save-reason [name=origin]').select_option('independent')
        p.locator('#save-reason [name=sourceGoal]').fill('negation')
        p.locator('#save-reason button').click()
        p.locator('#try-check').click()
        p.locator('#choices input').first.check()
        p.locator('#submit-answer').click()
        p.locator('#back-source').click()
        p.locator('#open-source-review').click()
        expect(p.locator('#review-queue')).to_contain_text('1 of 1 savers completed a check')
        f=p.locator('#media-segment')
        for name,value in dict(url='https://youtu.be/abcdefghijk',title='Independent listening',language='ar',start='12',end='24',sourceGoal='alphabet').items():
            f.locator('[name='+name+']').fill(value)
        f.locator('[name=intent]').select_option('practice')
        f.locator('[name=origin]').select_option('independent')
        f.locator('button').click()
        expect(p.locator('#media-message a')).to_have_attribute('href','https://www.youtube.com/watch?v=abcdefghijk&t=12s')
        f.locator('button').click()
        p.reload()
        p.locator('#open-source-review').click()
        expect(p.locator('#review-queue article')).to_have_count(2)
        exported=p.evaluate('NabuLocal.exportRecord()')
        ctx=self.browser.new_context()
        self.addCleanup(ctx.close)
        q=ctx.new_page();q.goto(self.base+'#read=he-tea')
        q.locator('#open-source-review').click()
        q.get_by_text('Combine participant exports',exact=True).click()
        upload=q.locator('#review-import')
        upload.locator('[name=participant]').fill('P01')
        upload.locator('[name=file]').set_input_files(dict(name='session.json',mimeType='application/json',buffer=json.dumps(exported).encode()))
        upload.locator('button').click()
        expect(q.locator('#review-import-status')).to_have_text('Loaded P01.')
        upload.locator('button').click()
        expect(q.locator('#review-cohort')).to_contain_text('1 imported')
        q.locator('#review-threshold').fill('1')
        expect(q.locator('#review-queue article').first).to_contain_text('Review segment for a lesson')
        upload.locator('[name=participant]').fill('P02')
        upload.locator('button').click()
        expect(q.locator('#review-import-status')).to_contain_text('already associated')
if __name__=='__main__':
    unittest.main()
