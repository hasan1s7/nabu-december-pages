# Nabu Pages — reading workspace

This public preview contains the standalone Nabu push/pull workspace: reading, contextual help, optional saving, optional practice, an evidence record and return to the exact passage. Browser data stays on the current device unless deliberately exported.

## Current build

- Release: `nabu-pages-20261128-r1`
- Source review commit: `31d6e531d1266626729ad2ed801189cac6b9800e` in `hasan1s7/nabu-december`
- Build bytes and input hashes: [`release.json`](release.json)
- Publishing branch: `release/pages-push-pull-2026-11-28`, repository root
- Intended Pages URL: https://hasan1s7.github.io/nabu-december-pages/

The former engineering preview is preserved byte-for-byte at [`engine-lab/`](engine-lab/). Its original license and documentation remain beside it. Original root asset URLs are retained.

## Verification

Round one passed 139 component/registry tests, including four controller recovery cases. Production-registry coverage includes 12 languages and 24 fixed reading cases, with missing fixtures for a new registry entry rejected. These are software tests, not counts of learners. Dated release records are under [`releases/`](releases/).

The [`layout inspection page`](qa/viewport.html) displays the same app at fixed frame widths; it is not an installed-phone test.

## Scope

Twenty-three passages and all exercises/explanations are authored examples. One Russian passage is an attributed Poor Folk excerpt. Independent language review, real elapsed retention, native-client acceptance and production integration remain open. Journey levels describe activity; an encounter, save, assistance, skip or missing response does not establish mastery.

The public files contain no backend, account credentials, private packs, analytics or learner data. This is a browser-local preview, not the full server-backed Nabu application.
