# Nabu Pages

[Open the reader](https://hasan1s7.github.io/nabu-december-pages/) or [try the sentence bridge](https://hasan1s7.github.io/nabu-december-pages/sentences/).

[Explore the 3D vocabulary map](https://nabu-vocabulary-map-1128.workspace-490678.chatgpt.site/index.html) or [follow Susan’s year](https://nabu-vocabulary-map-1128.workspace-490678.chatgpt.site/susan.html). The [runnable backend and frontend](integrations/pilot-map/) use the same pilot data and handler as the hosted replay.

The reader includes 31 passages in 14 languages. Select Water, Book, House, Sun or Bank to open an illustrated Mandarin passage, with the source word selected and the contextual clue recorded. Browse passages, saved items, practice and evidence are available below the pictures. The five original OpenMoji SVGs and their attribution are in [art](art/).

The sentence bridge replays the verified sentence-level decisions from backend revision `842b2be50854bd3777b07bf7fd55c945f1b74fd2`. Change Susan’s starting evidence or language direction. Help and return precede the fresh recognition check. Each answer leads to its recorded outcome and the original span. The fictional replay resumes within its tab. The public release contains synthetic fixture outputs only. The reader keeps its own browser-local evidence, saves and portable session exports.

## First steps

[Open the four-slide introduction](https://hasan1s7.github.io/nabu-december-pages/#start). New sessions see it on the home page. Returning learners can reopen it with **Find my first step** or **Change my first step**. Direct links to a passage or schedule still work on a first visit.

The reader uses self-reported motivation, target language, known languages, reading comfort and immediate goal to choose a source and action from the current catalog. Try travel, Mandarin, English, just starting, and understand a passage to open 水 with a clue. Try stories, Russian, comfortable reading, and understand a passage to open *Poor Folk*. Reading checks use the existing item and exact return. Speaking and writing are self-guided. Preferences travel with the local session export. Only the reader’s response pipeline can create assessment evidence.

Run `node qa/check_start.mjs` for the recommendation matrix and `python qa/check_reader.py --chromium /path/to/chromium` for the browser walkthrough.

## Water word profile and calendars

[Open the water profile](https://hasan1s7.github.io/nabu-december-pages/water/) to inspect recognition, recall and production. The pictured English word has fictional evidence. A separate link opens the Mandarin passage in the reader. The supplied original image is available at full size.

[Open Schedule](https://hasan1s7.github.io/nabu-december-pages/#schedule) for the current browser’s opted-in reviews and the team plan. Personal review times follow the practice queue. Changing the time appends an event to the portable session. Adding a review to Google opens an editable ten-minute event with a link back to its exact source revision. Subsequent edits to that calendar copy are independent.

The public team calendar contains the three suggested weeks from the Nov 30–Dec 20 founder plan. Entries are transparent, tentative, all-day blocks. The page reads `schedule/project.json`. Run `python schedule/build_feed.py` after changing the plan, retain stable event UIDs and refresh the release digests before publishing. Google Calendar subscribers receive the hosted feed on Google’s refresh schedule.

## Verify

Serve the release directory with a static web server. For example, run `python -m http.server 8000 --bind 127.0.0.1`. The public site uses the existing Pages publishing branch. The previous [Engine Lab](engine-lab/) remains accessible.

With Python Playwright and an installed Chromium executable, run:

```sh
python qa/check_reader.py --chromium /path/to/chromium
python qa/check_reader.py --chromium /path/to/chromium --url https://hasan1s7.github.io/nabu-december-pages/
```

The first command uses disposable browser storage and local static files. Pass `--previous-index previous-release.html` to exercise migration of a saved passage. The second command tests the published site. Both exercise the five picture routes, all 14 sentence directions, reload, exact return, and export/import. The viewport inspection page is in [qa](qa/viewport.html). Release metadata and public asset digests are in [release.json](release.json).

The session edge suite opens real tabs with isolated browser storage. It covers stale resets, live and interrupted checks, refused imports, source anchors, the keyboard-only introduction and all 31 passages. For Chromium run `NABU_CHROMIUM=/path/to/chromium python qa/check_session_edges.py`. With Playwright’s Firefox or WebKit installed, set `NABU_QA_BROWSER=firefox` or `NABU_QA_BROWSER=webkit`. Set `NABU_QA_BASE` to a hosted reader URL to exercise that deployment. The local suite starts a loopback server on a free port.

In Read, select text and choose **Look up selection**. The authored clue opens only for its exact occurrence. Other selections report that a clue is unavailable. A lookup records assistance for its source occurrence. Only a completed check can add response evidence.

## Word profiles

Choose **Vocabulary**, or open **Word profile** under a passage. The language selector keeps the same sense and selected skill. The adjacent switch returns to the preceding language. The directory covers 900 word senses, 126 phrases and expressions, and nine additional reader senses in Arabic, Chinese, English, French, German, Hebrew, Italian, Japanese, Korean, Portuguese, Russian, Spanish, Swahili and Turkish. The original Water illustration remains accessible from its profile.

Profiles read the current local reader session. Each independent recognition result must match the authored source, revision, exact occurrence, task and skill. Assisted responses, repeats and compound checks have their own history. Recall and production show “Not assessed” until suitable assessments exist. Hebrew and Swahili equivalents are authored drafts. The same-language neighbours use multilingual embedding similarity for 360 concepts and authored links where available elsewhere. Language switches create no learning events.

Run `node qa/check_word_profiles.mjs` and `NABU_CHROMIUM=/path/to/chromium python qa/check_word_switch.py`. The builder accepts the connected Nabu source directory as its argument.

## Media and source review pilot

Open **Media & source review** from the reader entrance. A learner can immediately save a timed external source and open the provider link. A saved reading passage also has an optional purpose, practice goal and discovery origin. The reader records onboarding recommendations automatically. The queue counts independent discovery separately from recommended or unknown discovery.

Patrick can combine voluntary reader exports in the same tab. Assign one consistent participant code per learner. A newer import under that code replaces the earlier snapshot. Source review uses distinct independent savers across segments, while lesson review uses distinct practice savers with the same written goal at the same segment. The adjustable threshold starts at three. A flag requests editorial review. Counts use currently saved segments and completed authored checks after saving. External media has no linked check. This local pilot has no shared account analytics or automatic catalog publication.

Run `node qa/check_source_review.mjs` and `NABU_CHROMIUM=/path/to/chromium python qa/check_source_review.py Review`.
