# Susan’s pilot graph

[Open the live replay](https://nabu-vocabulary-map-1128.workspace-490678.chatgpt.site/susan.html) or [open the full vocabulary map](https://nabu-vocabulary-map-1128.workspace-490678.chatgpt.site/index.html). The reader, Sentences and Water profile link to the same Nabu map service.

## Run locally

From this directory, with Node 24 or later:

```sh
node --test tests/pilot-map.test.mjs
node serve.mjs
```

Open http://127.0.0.1:8475/. The script binds to loopback. No install, account, API key or database is needed for the public fictional replay. The production route and this runner call the same server-side handler. The full multilingual catalog is available on the hosted map.

## What the replay checks

The read-only endpoint accepts one stage (start, help, check, week, month or year) and projects dated, single-target observations with Nabu’s learner-profile module. The labeled nodes and typed edges come from Patrick’s corrected Chinese Pilot 0.8. The response carries the pinned pilot digest, source revision, exact UTF-16 span and account/card/sense/language binding. Navigation uses a fictional visit order. Depth groups structural node types. Coordinates stay fixed across dates.

At the clue and save step, the teaching history changes. The fresh reading check on 谢谢你的帮助。 adds one contextual recognition observation. Other dimensions first acquire evidence on their own dated tasks. A user can rewind and inspect each response. The live replay accepts no personal account or writable progress input.

## Practice from content

[Open the live content planner](https://nabu-vocabulary-map-1128.workspace-490678.chatgpt.site/content). In the local runner, use `/content.html`. Run `node --test tests/*.test.mjs` on Node 24. The local runner uses SQLite in memory by default. Set `NABU_PRACTICE_DB` to a local database path to retain practice across server restarts. The hosted Worker uses D1. Signed-in learners use their verified, site-scoped ChatGPT identity. Guests use a browser-scoped HttpOnly cookie. Signing in starts or resumes a separate account map. Fictional starting profiles and their practice records have separate identities.

The bank binds an item to a source revision, selected sense, task and assessment direction. A source occurrence and a shared-root edge have different meanings. An assisted response records history. A subsequent fresh single-target item can contribute independently. Written production outside the small authored response key remains unscored. The three-day and 90-day examples estimate exercise workload under one or two passes, without a calibrated prediction of attainment.

Fourteen language examples share the same planner. Each has its own content, horizon and exact target spans. The all-language view reports independent attempts, correct answers, hints and assisted responses for the current learner. English meaning checks use English paraphrases. Personal progress and fictional starting profiles are separate.
