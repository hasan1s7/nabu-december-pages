# Nabu Pages

[Open the reader](https://hasan1s7.github.io/nabu-december-pages/) or [try the sentence bridge](https://hasan1s7.github.io/nabu-december-pages/sentences/).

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

## Local map and aligned readings

Run `python -m http.server 8000 --bind 127.0.0.1` in this folder and open
`http://127.0.0.1:8000/#read=he-tea`. Choose **See the pieces**, then select
**al p’nei**. Switch the language picker to **العربية** and select **على**.
Open a fresh check to see earlier reading help in Evidence. From the same
page open **See the Arabic example** for overlapping alignments, or
**Vocabulary map** for the 3D catalog. The map uses fictional learner profiles.

The 31 passage guides are keyed by the original revision, anchor and text.
English meaning spans and romanized readings are authored. Other interface
and phrase-gloss packs are draft M2M100-418M outputs with targeted editorial
overrides. Phrase glosses can follow different orders or share source pieces.
The Hebrew example includes 14 explicit alignments. Isolated word equivalents
come from the existing sense catalog. Generated readings use pypinyin,
pykakasi, Hangul romanization and letter transliteration. Arabic and Hebrew
letter readings can omit short vowels. Latin-script sources have optional
draft IPA generated with eSpeak NG for readers using another script.

The learner-facing pages offer 14 interface languages. Technical messages and
the wording of scored checks retain English where localized assessments are
unavailable. The studio is a separate private application. None of the
language packs needs a translation service at runtime.

Run `node qa/check_alignments.mjs`, `node qa/check_start.mjs` and
`node qa/check_word_profiles.mjs` for the data checks. With Playwright
installed, run `python qa/check_aligned.py Aligned`, `python qa/check_reader.py`,
`python qa/check_word_switch.py` and
`python -m unittest discover -s qa -p check_session_edges.py`.
Point NABU_CHROMIUM (or check_reader's --chromium flag) at your Chromium
executable if using a system browser.

## Form and grammar lookup

In **Read**, choose **Look up grammar**. Try “What’s the second-person singular of concentrated in Spanish?” Open **te concentraste**, then **tú · preterite**, and choose **te fijaste**. **Back** retraces the examples. **Return to reader** restores the original selection. In the French passage, choose **See the pieces**, select **does not**, then open grammar to inspect both *ne* and *pas*.

A form links to other readings of its term and other terms using its pattern. Each example preserves its own source sentence and explicit translation links. **I used this in conversation** records a self-report for that reading. The map’s **My reader expressions** shows the browser reader’s lookups and reports. Recognition, recall and production keep their existing assessment rules.

Choose a passage in any of the 14 bundled languages from the reader entrance. All 31 passages have occurrence-linked grammar, and each language offers multiple patterns. Inside grammar lookup, **Browse examples in this language** follows the passage or language filter. Add another language in **Add a language pack** using [the Finnish JSON example](reading/example-finnish.json). Packs stay in the current browser tab across reloads. Exported reader activity retains the exact selected source spans even when the pack is unavailable elsewhere.

Each pack declares its language and gloss language, a stable ID, a revision, patterns, sources and readings. Each source’s pieces concatenate verbatim. The translation lists phrases in display order and points to zero or more source-piece indices. Source pieces with no direct translation can remain unreferenced. Each reading binds a term sense and pattern to one source and its selected piece indices. Update the revision when the authored content changes. Optional `queries` and `features` supply search aliases. A pack can add `questionFrames` containing `{language}`, `{feature}` and `{term}` in any order, and `languageNames` for localized names. Uncovered questions return an empty result.

Run `node --test qa/check_grammar.mjs` and `NABU_CHROMIUM=/path/to/chromium python qa/check_grammar_reader.py Grammar` to replay the grammar cases and browser walkthroughs.

## Media and source review pilot

Open **Media & source review** from the reader entrance. A learner can immediately save a timed external source and open the provider link. A saved reading passage also has an optional purpose, practice goal and discovery origin. The reader records onboarding recommendations automatically. The queue counts independent discovery separately from recommended or unknown discovery.

Patrick can combine voluntary reader exports in the same tab. Assign one consistent participant code per learner. A newer import under that code replaces the earlier snapshot. Source review uses distinct independent savers across segments, while lesson review uses distinct practice savers with the same written goal at the same segment. The adjustable threshold starts at three. A flag requests editorial review. Counts use currently saved segments and completed authored checks after saving. External media has no linked check. This local pilot has no shared account analytics or automatic catalog publication.

Run `node qa/check_source_review.mjs` and `NABU_CHROMIUM=/path/to/chromium python qa/check_source_review.py Review`.
