from pathlib import Path
from urllib.parse import urlsplit, unquote
from lxml import html
import json
base=Path('dist');errors=[];roots={};tree={}
for page in base.rglob('*.html'):
 r='/' if page.parent==base and page.name=='index.html' else ('/404.html' if page.name=='404.html' else '/'+page.parent.relative_to(base).as_posix()+'/')
 d=html.parse(str(page));tree[r]=d
 ids=d.xpath('//*[@id]/@id'); roots[r]=set(ids)
 if len(ids)!=len(set(ids)):errors.append((r,'duplicate IDs'))
 for n in d.xpath('//img'):
  src=n.get('src','')
  if src.startswith('/') and not (base/src.lstrip('/')).is_file():errors.append((r,'missing image',src))
  if src.startswith('http'):errors.append((r,'external image reference',src))
  if 'alt' not in n.attrib:errors.append((r,'missing alt',src))
 for key in d.xpath('//script/@src|//link[@rel="stylesheet" or @rel="icon"]/@href|//audio/@data-src|//video/@data-src'):
  if key.startswith('/assets/') and not (base/key.lstrip('/')).is_file():
   errors.append((r,'missing stylesheet, script, or media',key))
 if d.xpath('count(//h1)')!=1:errors.append((r,'wrong heading count'))
for r,d in tree.items():
 for href in d.xpath('//a[@href]/@href'):
  p=urlsplit(href)
  if p.scheme or p.netloc:continue
  path=unquote(p.path) if p.path else r
  if path.startswith('/assets/') and not p.fragment and (base/path.lstrip('/')).is_file():continue
  if path not in roots and path!='/' and path+'/' in roots:path+='/'
  if path not in roots:errors.append((r,'missing route',href))
  elif p.fragment and p.fragment not in roots[path]:errors.append((r,'missing anchor',href))
home=tree['/']
chapters=home.xpath('//*[@data-chapter]/@id')
if chapters:
 if chapters[:4]!=['wf-employer-work','wf-play','wf-games','wf-work']:
  errors.append(('/','unexpected editorial chapter order'))
 cases={'printscale-case':'printscale','perfecpress-case':'perfecpress',
        'spoolhouse-case':'spoolhouse','babs-case':'big-ass-biscuits'}
 controls=home.xpath('//*[@data-case-switch]//button/@data-case')
 panels=home.xpath('//*[@data-case-panel]')
 if controls!=list(cases) or [p.get('id') for p in panels]!=controls:
  errors.append(('/','case selector and panel order must match all four case studies'))
 for panel in panels:
  slug=cases.get(panel.get('id'))
  if f'/work/{slug}/' not in panel.xpath('.//a/@href'):
   errors.append(('/','missing case-study link',panel.get('id')))
 for slug in cases.values():
  route=f'/work/{slug}/'
  if route not in tree:continue
  destinations={f'/work/{other}/' for other in cases.values() if other!=slug}
  if not destinations.issubset(tree[route].xpath('//nav//a/@href')):
   errors.append((route,'missing related case-study link'))
print(json.dumps({'html_pages':len(tree),'errors':errors}))
raise SystemExit(bool(errors))
