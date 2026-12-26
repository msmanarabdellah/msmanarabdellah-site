import re, json, os, html

BASE = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = os.path.join(BASE, 'site')

def read(name):
    with open(os.path.join(SITE, name), encoding='utf-8') as f:
        return f.read()

def clean(s):
    return html.unescape(re.sub(r'<[^>]+>', '', s)).strip()

grades_meta = {
    '4': {'file': 'grade-4.html'},
    '5': {'file': 'grade-5.html'},
    '6': {'file': 'grade-6.html'},
}

grades = []
items = []
n = 0

for gid, m in grades_meta.items():
    doc = read(m['file'])
    title = clean(re.search(r'<h1>(.*?)</h1>', doc, re.S).group(1))
    term = clean(re.search(r'<p class="kicker"[^>]*>(.*?)</p>', doc, re.S).group(1))
    desc = re.search(r'<meta name="description" content="([^"]*)"', doc).group(1)
    og = re.search(r'<meta property="og:description" content="([^"]*)"', doc).group(1)
    sections = []
    for sm in re.finditer(r'<div class="subject"[^>]*>(.*?)</ul>\s*</div>', doc, re.S):
        block = sm.group(1)
        sname = clean(re.search(r'<h3>(.*?)</h3>', block, re.S).group(1))
        clabel = clean(re.search(r'<span class="count">(.*?)</span>', block, re.S).group(1))
        sections.append({'name': sname, 'countLabel': clabel})
        for im in re.finditer(r'<li class="item">(.*?)</li>', block, re.S):
            it = im.group(1)
            thumb = re.search(r'<img class="thumb" src="([^"]*)" alt="([^"]*)"', it)
            h4 = clean(re.search(r'<h4>(.*?)</h4>', it, re.S).group(1))
            meta = clean(re.search(r'<p class="meta">(.*?)</p>', it, re.S).group(1))
            note_m = re.search(r'<p class="note">(.*?)</p>', it, re.S)
            hrefs = re.findall(r'<a class="btn[^"]*" href="([^"]*)"', it)
            n += 1
            items.append({
                'id': 'i%03d' % n,
                'grade': gid,
                'section': sname,
                'title': h4,
                'meta': meta,
                'note': clean(note_m.group(1)) if note_m else '',
                'file': hrefs[0] if hrefs else '',
                'thumb': thumb.group(1) if thumb else '',
                'alt': thumb.group(2) if thumb else h4,
                'hidden': False,
            })
    grades.append({'id': gid, 'title': title, 'term': term, 'desc': desc, 'og': og, 'sections': sections})

data = {'grades': grades, 'items': items}
out = os.path.join(BASE, 'content', 'site.json')
with open(out, 'w', encoding='utf-8') as f:
    json.dump(data, f, ensure_ascii=False, indent=1)
print('items:', len(items))
for g in grades:
    print(g['id'], g['title'], [s['name'] for s in g['sections']])
print('wrote', out)
