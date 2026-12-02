# Susan’s pilot graph

[Open the live replay](https://nabu-vocabulary-map-1128.workspace-490678.chatgpt.site/susan.html) or [open the full vocabulary map](https://nabu-vocabulary-map-1128.workspace-490678.chatgpt.site/index.html). The reader, Sentences and Water profile link to the same Nabu map service.

## Run locally

From this directory, with Node 22.13 or later:

```sh
node --test tests/pilot-map.test.mjs
node serve.mjs
```

Open http://127.0.0.1:8475/. The script binds to loopback. No install, account, API key or database is needed for the public fictional replay. The production route and this runner call the same server-side handler. The full multilingual catalog is available on the hosted map.

## What the replay checks

The read-only endpoint accepts one stage (start, help, check, week, month or year) and projects dated, single-target observations with Nabu’s learner-profile module. The labeled nodes and typed edges come from Patrick’s corrected Chinese Pilot 0.8. The response carries the pinned pilot digest, source revision, exact UTF-16 span and account/card/sense/language binding. Navigation uses a fictional visit order. Depth groups structural node types. Coordinates stay fixed across dates.

At the clue and save step, the teaching history changes. The fresh reading check on 谢谢你的帮助。 adds one contextual recognition observation. Other dimensions first acquire evidence on their own dated tasks. A user can rewind and inspect each response. The live replay accepts no personal account or writable progress input.
