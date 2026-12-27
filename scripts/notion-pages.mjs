// Generate only the legacy address handoff. Notion is the publishing source.
import assert from 'node:assert/strict'
import {copyFile, mkdir, readFile, writeFile} from 'node:fs/promises'
import {dirname, join, resolve} from 'node:path'
import {fileURLToPath, pathToFileURL} from 'node:url'

const root = fileURLToPath(new URL('../', import.meta.url))
export const site = 'https://fair-scabiosa-e76.notion.site/'
export const oldSite = 'https://emptypizza.github.io/seoulindies/'
export const catalog = JSON.parse(await readFile(join(root, 'docs/notion-links.json'), 'utf8'))
const name = '서울에이전틱코딩스터디'
const {home, guide, projects, news, notes, events, directory, posts} = catalog
const topics = [
  ['처음 오시는 분께', guide, 'spirit join people cta ai-lab lab'],
  ['만들고 있는 게임들', projects, 'projects makers'],
  ['뉴스 특집과 실험 목차', news, 'news experiments trial trial-select'],
  ['개발 노트', notes, 'study notes workflow'],
  ['지난 모임과 해커톤', events, 'events archive'],
  ['글과 실험 찾기', directory, 'news-search search']
]
const shortcuts = Object.fromEntries(topics.flatMap(([, path, aliases]) =>
  aliases.split(' ').map(alias => [alias, path])))
const allTrials = []
const noticeDate = 'Sun, 27 Dec 2026 13:49:14 GMT'
const validPage = /^(?:[a-zA-Z0-9-]+-)?[0-9a-f]{32}$/
for (const page of [home, guide, projects, news, notes, events]) assert.match(page, validPage)
assert.match(directory, /^[0-9a-f]{32}\?v=[0-9a-f]{32}$/)
for (const [path, article] of Object.entries(posts)) {
  assert.match(path, /^\/\d{4}\/\d\d\/\d\d\/[a-z0-9-]+\.html$/)
  assert.match(article.page, validPage)
  assert.ok(['event', 'news', 'essay'].includes(article.group))
  for (const [slug, {title, block, topic, aliases, mobileBlock}] of Object.entries(article.trials ?? {})) {
    assert.match(slug, /^[a-z0-9-]+$/)
    assert.match(block, /^[0-9a-f]{32}$/)
    if (mobileBlock) assert.match(mobileBlock, /^[0-9a-f]{32}$/)
    const prefix = article.page + '?pvs=25#'
    allTrials.push({slug, title, topic, aliases, page:article.page, path:prefix + block,
      mobile:mobileBlock ? prefix + mobileBlock : null})
  }
}

// Neither search text nor the fragment is ever used as the target URL.
// Only the verified page paths embedded at build time are allowed.
export function chooseTarget(data, hash, search) {
  let anchor = hash.slice(1)
  try { anchor = decodeURIComponent(anchor) } catch { anchor = '' }
  anchor = anchor.replace(/-title$/, '')
  if (Object.hasOwn(data.anchors, anchor)) return data.anchors[anchor]
  if (!data.sections) return data.path
  const params = new URLSearchParams(search)
  const kind = params.get('kind')
  const q = (params.get('q') || '').slice(0, 100).normalize('NFKC').trim().toLowerCase()
  if (q.length >= 2) {
    const words = q.split(/\s+/)
    const matches = data.entries.filter(([title, , group]) => {
      if (kind && kind !== 'all' && group !== kind) return false
      const key = title.normalize('NFKC').toLowerCase().replace(/\s+/g, '')
      return words.every(word => key.includes(word))
    })
    if (matches.length === 1) return matches[0][1]
    if (matches.length > 1 && matches.every(item => item[2] === matches[0][2])) {
      return data.groups[matches[0][2]]
    }
  }
  if (q) return data.sections.search
  if (Object.hasOwn(data.groups, kind)) return data.groups[kind]
  if (Object.hasOwn(data.sections, anchor)) return data.sections[anchor]
  return data.path
}

function routeData(article) {
  const data = {path:article.page, anchors:{}, mobile:{}}
  if (article.trials || article.page === home) {
    for (const item of allTrials) {
      if (article.page !== home && article.page !== item.page) continue
      data.anchors[item.slug] = item.path
      // In long issues the mobile reader may put a heading behind the toolbar.
      // Use the adjacent illustration or note when it keeps the task in view.
      if (item.mobile) data.mobile[item.path] = item.mobile
    }
    data.anchors.contents = news
  }
  if (article.page === home) {
    data.sections = shortcuts
    data.groups = {news, essay:notes, event:events, projects}
    data.entries = [
      ['메그러스 스토리 외전 TT원정대 공항 터미널 궤적 퍼즐', projects, 'projects'],
      ...Object.values(posts).map(post =>
        [post.title + ' ' + post.search, post.page, post.group]),
      ...allTrials.map(item => [[item.title, item.topic, item.aliases].join(' '), item.path, 'news'])
    ]
  }
  return data
}

const esc = s => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const anchor = (label, page) => `<a href="${site}${page}">${esc(label)} ↗</a>`
function markup(article, missing = false) {
  const data = routeData(article)
  const safe = JSON.stringify(data).replaceAll('<', '\\u003c')
  const script = missing ? '' : `<script>
  (() => {
    ${chooseTarget.toString()}
    const routes = ${safe}
    const target = chooseTarget(routes, location.hash, location.search)
    const narrow = typeof matchMedia === 'function' && matchMedia('(max-width: 600px)').matches
    const path = narrow && Object.hasOwn(routes.mobile, target) ? routes.mobile[target] : target
    location.replace('${site}' + path)
  })()
</script>`
  const trials = allTrials.filter(t => t.page === article.page)
  const title = missing ? '저장한 주소를 찾을 수 없습니다' : '공식 노션으로 이전했습니다'
  const label = article.page === home ? name : article.title + ' · ' + name
  return `<!doctype html>
<html lang="ko">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(label)} · 노션 이전 안내</title>
<meta name="robots" content="noindex, follow">
<meta name="referrer" content="no-referrer">
<meta name="theme-color" content="#081a30">
<link rel="canonical" href="${site}${article.page}">
<link rel="icon" href="/seoulindies/images/study-seal-48.png">
<link rel="alternate" type="application/rss+xml" href="${oldSite}feed.xml">
<meta property="og:title" content="${esc(label)}">
<meta property="og:description" content="서울에이전틱코딩스터디의 새 공식 노션에서 계속 읽어보세요.">
<meta property="og:image" content="${oldSite}images/seoul-indies-hero.jpg">
<meta property="og:url" content="${site}${article.page}">
${script}
<style>
*{box-sizing:border-box}
body{margin:0;background:#081a30;color:#f5f8fb;font:1rem/1.7 system-ui,sans-serif;word-break:keep-all;overflow-wrap:anywhere}
main{max-width:44rem;margin:auto;padding:clamp(2rem,8vh,6rem) clamp(1.3rem,5vw,3rem)}
header{display:flex;align-items:center;gap:.8rem;color:#fad67d;font-weight:700}
h1{font-size:clamp(1.6rem,4vw,2.2rem);line-height:1.35;letter-spacing:-.04em;margin:2rem 0 0}
p{color:#ccd9e6;margin:.7rem 0 1.4rem}
a{display:inline-block;color:#cdeaff;text-underline-offset:.23em;padding:.55rem 0}
a:focus-visible{outline:3px solid white;outline-offset:.25rem}
.cta a{background:#f5cd72;color:#0c2038;border-radius:.6rem;padding:.8rem 1.1rem;text-decoration:none;font-weight:700}
nav{margin-top:2rem;border-top:1px solid #3b4c60;padding-top:.6rem;display:flex;flex-wrap:wrap;column-gap:1.3rem}
h2{font-size:1.15rem;margin:2rem 0 .5rem}
ol{padding-left:1.5rem;margin:0}
li:target{background:#1b3954;border-radius:.4rem;outline:2px solid #f5cd72}
</style>
</head>
<body>
<main>
<header><img src="/seoulindies/images/study-seal-192.png" width="56" height="56" alt="">${name}</header>
<h1>${title}</h1>
<p>${missing ? '아래에서 원하는 메뉴를 선택해 주세요.' : '자동으로 이동하지 않으면 아래 링크를 눌러 주세요.'}</p>
<div class="cta">${anchor(article.title, article.page)}</div>
${trials.length ? `<h2>실험 바로가기</h2><ol>${trials.map(t => `<li id="${t.slug}">${anchor(t.title, t.path)}</li>`).join('')}</ol>` : ''}
<nav aria-label="스터디 공식 노션">${[['공식 홈', home], ...topics].filter(t => t[1] !== article.page).map(t => anchor(t[0], t[1])).join(' ')}</nav>
</main>
</body></html>\n`
}

const rss = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
<title>${name}</title><link>${site}${home}</link><language>ko-KR</language>
<description>공식 노션으로 이전했습니다. 기존 RSS 피드는 이 안내를 마지막으로 갱신을 마칩니다.</description>
<atom:link href="${oldSite}feed.xml" rel="self" type="application/rss+xml"/>
<lastBuildDate>${noticeDate}</lastBuildDate>
<item><title>${name}의 새 공식 홈페이지를 안내합니다</title>
<link>${site}${home}</link><guid isPermaLink="true">${site}${home}</guid><pubDate>${noticeDate}</pubDate>
<description>기존 글, 실험과 모임 안내를 공식 노션에서 보실 수 있습니다. 빠른 소식은 Discord에서, 선별한 특집은 노션에서 전합니다. 이 피드의 마지막 글입니다. ${site}${home}</description>
</item></channel></rss>\n`

export async function build(out) {
  // Always build into an empty directory, never on top of the archived site.
  await mkdir(dirname(out), {recursive:true})
  await mkdir(out)
  const write = async (name, content) => {
    const file = join(out, name)
    await mkdir(dirname(file), {recursive:true})
    await writeFile(file, content, {flag:'wx'})
  }
  await write('.nojekyll', '')
  await write('index.html', markup({page:home, title:'공식 홈 열기'}))
  await write('study/index.html', markup({page:notes, title:'세미나와 개발 노트'}))
  for (const [path, post] of Object.entries(posts)) await write(path.slice(1), markup(post))
  await write('404.html', markup({page:home, title:'공식 홈 열기'}, true))
  await write('feed.xml', rss)
  await write('robots.txt', 'User-agent: *\nAllow: /\n')
  const routes = ['', 'study/', ...Object.keys(posts).map(p => p.slice(1))]
  await write('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${routes.map(p => '<url><loc>'+oldSite+p+'</loc></url>').join('\n')}\n</urlset>\n`)
  await mkdir(join(out, 'images'))
  for (const file of ['study-seal-48.png', 'study-seal-192.png', 'study-seal.png', 'seoul-indies-hero.jpg']) {
    await copyFile(join(root, 'images', file), join(out, 'images', file))
  }
  const manifest = {name,short_name:'에이전틱스터디',lang:'ko',start_url:'/seoulindies/',scope:'/seoulindies/',display:'browser',
    icons:[192,512].map(size=>({src:'/seoulindies/images/study-seal'+(size === 192 ? '-192' : '')+'.png',sizes:size+'x'+size,type:'image/png'}))}
  await write('manifest.webmanifest', JSON.stringify(manifest,null,2)+'\n')
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (!process.argv[2]) throw Error('Provide a new output directory')
  await build(resolve(process.argv[2]))
}
