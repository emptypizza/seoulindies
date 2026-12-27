import {test, after} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp, readFile, readdir, rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import vm from 'node:vm'
import {build, catalog, oldSite, site} from './notion-pages.mjs'

const temp = await mkdtemp(join(tmpdir(), 'seoulindies-pages-'))
after(() => rm(temp, {recursive:true, force:true}))
const dir = join(temp, 'public')
await build(dir)
const load = path => readFile(join(dir, path.endsWith('/') ? path + 'index.html' : path), 'utf8')
const {posts, home, news, guide, notes, projects, events, directory} = catalog
const routes = {'/':home, '/study/':notes}
for (const [path, {page}] of Object.entries(posts)) routes[path] = page

// Run only our own generated script. No external downloads or browser sessions.
async function target(input, width = 1280) {
  const url = new URL(input, 'https://local.invalid')
  const page = await load(url.pathname)
  const [ , code] = page.match(/<script>([\s\S]+?)<\/script>/)
  const redirects = []
  const location = {hash:url.hash, search:url.search, replace:value => redirects.push(value)}
  const matchMedia = query => ({matches:query === '(max-width: 600px)' && width <= 600})
  vm.runInNewContext(code, {URLSearchParams, location, matchMedia}, {timeout:1000})
  assert.equal(redirects.length, 1)
  assert.equal(new URL(redirects[0]).origin + '/', site)
  return redirects[0]
}

test('14 legacy sitemap entries have canonical and manual links', async () => {
  assert.equal(Object.keys(routes).length, 14)
  const locs = [...(await load('sitemap.xml')).matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1])
  assert.deepEqual(locs.sort(), Object.keys(routes).map(p => oldSite + p.slice(1)).sort())
  for (const [path, page] of Object.entries(routes)) {
    const html = await load(path)
    assert.equal(await target(path), site + page)
    assert.ok(html.includes('rel="canonical" href="' + site + page + '"'))
    assert.ok(html.includes('<a href="' + site + page + '">'))
    assert.equal(await target(path+'?utm_source=discord#unmatched'), site+page)
  }
  assert.equal(await target('/index.html'), site + home)
  assert.equal(await target('/study/index.html'), site + notes)
  assert.equal(await target('/2026/10/10/plan-vs-goal-hackathon.html'), site+'10-25-443b336f2b7b81c580b6c1f15799342b')
})

test('19 unique trial deep links, their static HTML equivalents and issue contents', async () => {
  const blocks = new Set()
  for (const [path, post] of Object.entries(posts)) {
    if (!post.trials) continue
    const html = await load(path)
    assert.equal(await target(path+'#contents'), site+news)
    for (const [slug, {block}] of Object.entries(post.trials)) {
      const url = site + post.page + '?pvs=25#' + block
      assert.equal(await target(path+'#'+slug), url)
      assert.equal(await target(path+'?from=bookmark#'+slug+'-title'), url)
      assert.equal(await target('/#'+slug), url)
      assert.ok(html.includes('<li id="'+slug+'"><a href="'+url+'">'))
      blocks.add(block)
    }
  }
  assert.equal(blocks.size, 19)
})

test('home navigation, saved searches and category fallbacks', async () => {
  for (const [url,dest] of Object.entries({
    '/#spirit':guide, '/#ai-lab':guide, '/#projects':projects, '/#experiments':news,
    '/#news':news, '/#news-search':directory, '/#join':guide, '/?kind=event#news':events,
    '/?kind=essay#news':notes, '/?kind=news#news':news, '/?q=AI#news':directory,
    '/?kind=essay&q=알수없는검색어#news':directory,
    '/?q=TT원정대':projects, '/?q=공항터미널':projects,
    '/?kind=news&q=Godot#news':news,
    '/?q=섯지의모험#news':posts['/2026/10/27/five-things-starting-vibe.html'].page,
    '/?kind=event&q=AI+Slop#news':posts['/2026/10/10/plan-vs-goal-hackathon.html'].page,
    '/?q=2026.12.12':posts['/2026/12/12/ai-game-engine-news.html'].page,
    '/?q=SKYDIVE':'12-19-AI-8-443b336f2b7b81bd9f1ffdaae83f6263?pvs=25#443b336f2b7b800b951ec643c485d9fd',
    '/?q=카메라배경색':'12-19-AI-8-443b336f2b7b81bd9f1ffdaae83f6263?pvs=25#443b336f2b7b800b951ec643c485d9fd',
    '/?kind=news&q=점프#news':'12-19-AI-8-443b336f2b7b81bd9f1ffdaae83f6263?pvs=25#443b336f2b7b811faea8c19b4a8d068a',
    '/?kind=news&q=두+번째+대시#news':'12-12-AI-11-443b336f2b7b81de8034ed818933837e?pvs=25#443b336f2b7b81f5bea0d960463f9f77'
  })) assert.equal(await target(url), site + dest)
})

test('narrow screens use verified anchors in the same issue, including saved searches', async () => {
  let total = 0
  for (const [path, post] of Object.entries(posts)) {
    for (const [slug, {block, mobileBlock}] of Object.entries(post.trials ?? {})) {
      const base = site + post.page + '?pvs=25#'
      assert.equal(await target(path+'#'+slug, 390), base+(mobileBlock || block))
      assert.equal(await target('/#'+slug, 360), base+(mobileBlock || block))
      assert.equal(await target(path+'#'+slug, 601), base+block)
      if (mobileBlock) total++
    }
  }
  assert.equal(total, 4)
  assert.equal(await target('/?kind=news&q=코덱스#news', 375),
    await target('/?kind=news&q=Codex#news', 375))
  assert.equal(await target('/?kind=news&q=Codex#news', 375),
    site+'12-12-AI-11-443b336f2b7b81de8034ed818933837e?pvs=25#443b336f2b7b81598490d6b3979b544f')
  assert.equal(await target('/?kind=news&q=15분+프로토타입#news', 375),
    site+'12-19-AI-8-443b336f2b7b81bd9f1ffdaae83f6263?pvs=25#443b336f2b7b8193913af7e6d054a502')
  assert.equal(await target('/?kind=news&q=저장+파일+호환성#news', 430),
    site+'12-12-AI-11-443b336f2b7b81de8034ed818933837e?pvs=25#443b336f2b7b81e3bfe1ed6470b771b1')
})

test('unrecognized and malformed inputs cannot add a destination or relay a query', async () => {
  for (const suffix of ['#__proto__','#constructor','#%XX','#//example.com','#toString','?kind=constructor','?next=https://example.com']) {
    assert.equal(await target('/'+suffix), site+home)
  }
  assert.equal(await target('/?q=secret-customer-query'), site+directory)
  assert.equal(await target('/2026/12/19/ai-game-engine-news.html#//example.com'), site+posts['/2026/12/19/ai-game-engine-news.html'].page)
})

test('final RSS has a single, stable migration item and no private material is published', async () => {
  const rss = await load('feed.xml')
  assert.equal(rss.match(/<item>/g)?.length,1)
  assert.ok(rss.includes('<guid isPermaLink="true">'+site+home+'</guid>'))
  assert.ok(rss.includes(oldSite+'feed.xml'))
  assert.doesNotMatch(await load('404.html'), /<script>/)
  assert.ok((await load('404.html')).includes('href="'+site+directory+'"'))
  const files = await readdir(dir,{recursive:true,withFileTypes:true})
  for(const file of files.filter(f => f.isFile())) {
    assert.match(file.name,/^(?:\.nojekyll|[-.a-z0-9]+\.(?:html|webmanifest|txt|xml|png|jpg))$/)
    if (/\.(html|webmanifest|xml|txt)$/.test(file.name)) {
      const data = await readFile(join(file.parentPath,file.name),'utf8')
      assert.doesNotMatch(data,/회원 라운지|운영실|운영자 전용|@gmail\.com|app\.notion\.com|www\.notion\.so|file:\/\/|localhost|\/Users\//)
    }
  }
  await assert.rejects(build(dir), {code:'EEXIST'})
})
