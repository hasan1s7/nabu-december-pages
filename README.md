# Nabu Pages

[Open the reader](https://hasan1s7.github.io/nabu-december-pages/) or [try the sentence bridge](https://hasan1s7.github.io/nabu-december-pages/sentences/).

The reader includes 31 passages in 14 languages. Select Water, Book, House, Sun or Bank to open an illustrated Mandarin passage, with the source word selected and the contextual clue recorded. Browse passages, saved items, practice and evidence are available below the pictures. The five original OpenMoji SVGs and their attribution are in [art](art/).

The sentence bridge replays the verified sentence-level decisions from backend revision `842b2be50854bd3777b07bf7fd55c945f1b74fd2`. Change Susan’s starting evidence or language direction. Help and return precede the fresh recognition check. Each answer leads to its recorded outcome and the original span. The fictional replay resumes within its tab. The public release contains synthetic fixture outputs only. The reader keeps its own browser-local evidence, saves and portable session exports.

## Verify

Serve the release directory with a static web server. For example, run `python -m http.server 8000 --bind 127.0.0.1`. The public site uses the existing Pages publishing branch. The previous [Engine Lab](engine-lab/) remains accessible.

With Python Playwright and an installed Chromium executable, run:

```sh
python qa/check_reader.py --chromium /path/to/chromium
python qa/check_reader.py --chromium /path/to/chromium --url https://hasan1s7.github.io/nabu-december-pages/
```

The first command uses disposable browser storage and local static files. Pass `--previous-index previous-release.html` to exercise migration of a saved passage. The second command tests the published site. Both exercise the five picture routes, all 14 sentence directions, reload, exact return, and export/import. The viewport inspection page is in [qa](qa/viewport.html). Release metadata and public asset digests are in [release.json](release.json).
