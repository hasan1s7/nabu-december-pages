"""Build the public word index from Nabu's shipped sense records and vector table."""
import argparse
from hashlib import sha256
import json
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]


def build(source):
    def read(name):
        return json.loads((source / name).read_text(encoding='utf8'))

    words = read('data/wordgraph-source.json')
    phrases = read('data/phrasebank-source.json')
    graph = read('public/vocabulary-map/catalog-metadata.json')
    manifest = read('public/vocabulary-map/catalog-manifest.json')
    vector_path = source / 'public/vocabulary-map/catalog-vectors.f32.bin'
    assert sha256(vector_path.read_bytes()).hexdigest() == manifest['assets'][vector_path.name]['sha256']
    entries = words['concepts'] + phrases['concepts']
    rows = [[e['id'],e['sense'],e.get('kind','word'),e['category'],dict(e['terms'])] for e in entries]
    by_id = {r[0]:r for r in rows}
    assert len(rows) == len(by_id)
    drafts = json.loads((ROOT/'vocabulary/swahili-hebrew.json').read_text())
    assert {r[0] for r in drafts['entries']} == set(by_id)
    for ident, sw, he in drafts['entries']:
        by_id[ident][4].update(sw=sw, he=he)
    # Preserve the exact terms that already appear in the authored sentence packs.
    for pack in json.loads((ROOT/'sentences/replay.json').read_text()):
        lang = pack['sourceLanguage']
        if lang in ('he','sw'):
            assert by_id['food.tea'][4][lang] == pack['target']['form']
            assert by_id['food.coffee'][4][lang] == pack['knownForm']
    rows.extend(json.loads((ROOT/'vocabulary/reader-senses.json').read_text()))
    langs = {l['code']:l['name'] for l in graph['languages']}
    langs.update({'sw':'Swahili','he':'Hebrew'})
    assert len({r[0] for r in rows}) == len(rows) and all(set(r[4])==set(langs) for r in rows)
    vectors = np.fromfile(vector_path,dtype='<f4').reshape(len(graph['concepts']),len(graph['languages']),-1)
    centers = vectors.mean(axis=1)
    centers /= np.linalg.norm(centers,axis=1,keepdims=True)
    cosine = centers @ centers.T
    np.fill_diagonal(cosine,-np.inf)
    ids = [e['id'] for e in graph['concepts']]
    near = {ident:[ids[int(n)] for n in np.argsort(-cosine[i],kind='stable')[:4]] for i,ident in enumerate(ids)}
    bridges = {}
    for a,b,label in words['bridges']:
        bridges.setdefault(a,[]).append([b,label])
        bridges.setdefault(b,[]).append([a,label])
    return {'revision':graph['catalogId'], 'languages':langs, 'rows':rows, 'near':near, 'bridges':bridges,
            'categories':{**words['categories'],**phrases.get('categories',{})},
            'sources':{p:sha256((source/p).read_bytes()).hexdigest() for p in
            ['data/wordgraph-source.json','data/phrasebank-source.json','public/vocabulary-map/catalog-vectors.f32.bin']}}


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('source',type=Path)
    data = build(parser.parse_args().source)
    (ROOT/'vocabulary/catalog.json').write_text(json.dumps(data,ensure_ascii=False,separators=(',',':'))+'\n')
