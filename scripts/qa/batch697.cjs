// ✏️ 정기 개선 2026-12-30 16:35 새 파일
// 기능(근무자 휴대폰 사용성) · 홈 '관심 공고 ♥'의 지금 목록에 없는 공고 소식 — 모집 중 · 모집 마감 · 취소됨 · 볼 수 없음 칩
//   공개된 상태·제목·날짜만 읽음 (임시 저장 공고는 없는 공고와 똑같이 '볼 수 없음' · 제목 안 보냄) · 담당자가 고친 제목은 홈 바로가기 글도 새로
//   꺼진 칩 줄 '눌러서 모아 보기 · 마감·취소 n개' · '마감·취소된 n개 빼기' 한 번에 · 빼면 5초 '되돌리기'
// 디자인 · 빼는 줄 0.2초 흐려지며 옆으로 · 소식 칩 0.2초 톡 · 되돌리기 줄 0.2초 톡 + 5초 줄어드는 막대 · 움직임 줄이기면 바로 빠지고 막대 없음 · 360px 옆으로 안 밀림
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').replace(/\s*·\s*/g, ' · ').trim()

const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))



const J = 'cccccccc-0000-4000-8000-000000000003' // 기본 공고 (모집 중 · 지역 칩으로 목록에서 빠짐)
const J4 = 'cccccccc-0000-4000-8000-000000006971' // 제주 공고 (목록에 남는 것)
const JC = 'cccccccc-0000-4000-8000-000000006972' // 모집 마감 공고
const JX = 'cccccccc-0000-4000-8000-000000006973' // 취소된 공고
const JD = 'cccccccc-0000-4000-8000-000000006974' // 임시 저장 공고 (제목이 새면 안 됨)
const JOBS = [J4, JC, JX, JD]
const GHOST = 'cccccccc-0000-4000-8000-000000006979' // 없는 공고
const KEY = 'hw-saved-jobs'
const INFO = 'hw-saved-info'
const kst = (d = 0) => new Date(Date.now() + 9 * 36e5 + d * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
const store = (p) => p.evaluate((k) => JSON.parse(localStorage.getItem(k) ?? '[]'), KEY)
const put = (p, list) => p.evaluate(([k, v]) => localStorage.setItem(k, JSON.stringify(v)), [KEY, list])

;(async () => {
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  ok('기본 공고: 모집 중 · 오늘 이후까지 · 제주 아님', j0.status === 'open' && j0.end_date >= kst() && !String(j0.address ?? '').startsWith('제주'), `${j0.status} ${j0.end_date}`)
  const mk = (id, title, status, d, extra = {}) => rest('jobs', 'POST', { ...base, id, title, status, start_date: kst(d), end_date: kst(d), available_dates: null, applications: [], created_at: new Date().toISOString(), ...extra })
  await mk(J4, '관심697 제주 공고', 'open', 2, { address: '제주 제주시 연동 1' })
  await mk(JC, '관심697 마감 공고', 'closed', 4)
  await mk(JX, '관심697 취소 공고', 'cancelled', 5)
  await mk(JD, '비밀697 임시 공고', 'draft', 6)

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, reduce = false) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: C1, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const home = async (p, q = '?area=제주') => {
    await p.goto(`${D}/${q}`, { waitUntil: 'networkidle' })
    await p.waitForSelector('[data-saved-filter]', { state: 'attached' })
    await sleep(300)
  }
  const row = (p, id) => p.locator(`[data-saved-missing] li:has(a[href="/jobs/${id}"])`)
  const news = (p, id) => row(p, id).locator('[data-saved-news]')
  const item = (id, t, d) => ({ id, t, d: kst(d), e: kst(d), c: C1, at: Date.now() })

  try {
    // ── 근무자: 소식 칩 ──
    const p = await page(W)
    await home(p, '')
    await put(p, [item(J, '관심697 예전 제목', 0), item(JC, '관심697 마감 공고', 4), item(JX, '관심697 취소 공고', 5)])
    await home(p)
    ok('지역 제주: 제주 공고만 목록에 · 기본 공고는 빠짐', (await p.locator(`[data-job-list] a[href="/jobs/${J4}"]`).count()) > 0 && (await p.locator(`[data-job-list] a[href="/jobs/${J}"]`).count()) === 0)
    await p.waitForSelector('[data-saved-gone]', { timeout: 10000 }).catch(() => {})
    ok('꺼진 칩 줄: "눌러서 모아 보기 · 마감·취소 2개"', one(await p.locator('[data-saved-hint]').textContent()) === one('눌러서 모아 보기 · 마감·취소 2개'), one(await p.locator('[data-saved-hint]').textContent()))
    ok('마감 수 0.25초 톡 (pop)', (await anim(p.locator('[data-saved-gone]'))) === 'pop')
    ok('꺼진 칩: 없는 공고 상자는 접혀 있음 (예전 그대로)', (await p.locator('[data-saved-missing]').count()) === 0)
    await p.locator('[data-saved-chip]').click()
    await p.waitForSelector('[data-saved-chip="on"]')
    await p.waitForFunction(() => document.querySelectorAll('[data-saved-news]').length === 3, null, { timeout: 10000 }).catch(() => {})
    ok('없는 관심 공고 3줄 · 소식 칩 3개', (await p.locator('[data-saved-missing] li').count()) === 3 && (await p.locator('[data-saved-news]').count()) === 3)
    ok('모집 중 공고 → "모집 중"', (await news(p, J).getAttribute('data-saved-news')) === 'open' && one(await news(p, J).textContent()) === '모집 중')
    ok('마감 공고 → "모집 마감"', (await news(p, JC).getAttribute('data-saved-news')) === 'closed' && one(await news(p, JC).textContent()) === '모집 마감')
    ok('취소 공고 → "취소됨"', (await news(p, JX).getAttribute('data-saved-news')) === 'cancelled' && one(await news(p, JX).textContent()) === '취소됨')
    ok('소식 칩 0.2초 톡 (pop)', (await anim(news(p, JC))) === 'pop')
    await p.waitForFunction(([k, id, t]) => JSON.parse(localStorage.getItem(k) ?? '[]').find((x) => x.id === id)?.t === t, [KEY, J, j0.title], { timeout: 5000 }).catch(() => {})
    const st0 = await store(p)
    ok('담당자가 고친 제목으로 바로가기 글도 새로', st0.find((x) => x.id === J)?.t === j0.title, st0.find((x) => x.id === J)?.t)
    ok('줄 제목도 새 제목', one(await row(p, J).locator('[data-saved-go]').textContent()).includes(one(j0.title)))
    ok('한 번에 빼기 "마감·취소된 2개 빼기"', one(await p.locator('[data-saved-clean]').textContent()) === one('마감·취소된 2개 빼기'))
    const gb = await news(p, JC).boundingBox()
    ok('소식 칩 화면 안 (360px)', gb && gb.x + gb.width <= 352, JSON.stringify(gb))
    ok('360px 옆으로 안 밀림 (소식)', await noSide(p))
    const mb = await p.locator('[data-saved-filter]').boundingBox()
    if (SHOTS && mb) await p.screenshot({ path: `${SHOTS}/697-news.png`, clip: { x: 0, y: Math.max(0, mb.y - 12), width: 360, height: Math.min(330, mb.height + 24) } })

    // ── 한 번에 빼기 → 되돌리기 ──
    await p.locator('[data-saved-clean]').click()
    const lv = await p.locator('[data-saved-leaving]').count()
    ok('빼는 줄 2개 흐려지며 빠짐 (data-saved-leaving)', lv === 2, String(lv))
    await p.waitForSelector('[data-saved-undo]')
    const undo = p.locator('[data-saved-undo]')
    ok('되돌리기 줄 "관심 공고 2개를 뺐어요 · 되돌리기"', one(await undo.textContent()) === '관심 공고 2개를 뺐어요되돌리기', one(await undo.textContent()))
    ok('되돌리기 줄 0.2초 톡 (pop) · 막대 5초', (await anim(undo)) === 'pop' && (await undo.locator('.flash-timer').evaluate((e) => getComputedStyle(e).animationDuration)) === '5s')
    const st1 = await store(p)
    ok('마감·취소만 빠지고 모집 중은 남음', st1.length === 1 && st1[0].id === J, st1.map((x) => x.id.slice(-4)).join(','))
    ok('남은 줄 1개 · 한 번에 빼기 없음', (await p.locator('[data-saved-missing] li').count()) === 1 && (await p.locator('[data-saved-clean]').count()) === 0)
    ok('360px 옆으로 안 밀림 (되돌리기)', await noSide(p))
    const ub = await p.locator('[data-saved-filter]').boundingBox()
    if (SHOTS && ub) await p.screenshot({ path: `${SHOTS}/697-undo.png`, clip: { x: 0, y: Math.max(0, ub.y - 12), width: 360, height: Math.min(330, ub.height + 24) } })
    await p.locator('[data-saved-restore]').click()
    await p.waitForSelector('[data-saved-undo]', { state: 'detached' })
    const st2 = await store(p)
    ok('되돌리기: 원래 순서 그대로 3개', st2.map((x) => x.id).join(',') === [J, JC, JX].join(','), st2.map((x) => x.id.slice(-4)).join(','))
    ok('되돌리면 소식 칩도 그대로 (다시 안 읽음)', (await p.locator('[data-saved-news]').count()) === 3)

    // ── ✕ 하나 빼기 → 5초 뒤 되돌리기 사라짐 ──
    await row(p, JC).locator('[data-saved-del]').click()
    ok('✕: 그 줄 흐려지며 빠짐', (await row(p, JC).getAttribute('data-saved-leaving')) === '')
    await p.waitForSelector('[data-saved-undo]')
    ok('되돌리기 줄 "‘관심697 마감 공고’ 뺐어요"', one(await p.locator('[data-saved-undo] span').first().textContent()) === '‘관심697 마감 공고’ 뺐어요', one(await p.locator('[data-saved-undo] span').first().textContent()))
    await sleep(5400)
    ok('5초 뒤 되돌리기 줄 사라짐 · 빠진 채로', (await p.locator('[data-saved-undo]').count()) === 0 && !(await store(p)).some((x) => x.id === JC))
    await p.locator('[data-saved-chip]').click()
    await p.waitForSelector('[data-saved-chip="off"]')
    ok('칩 끄면 "눌러서 모아 보기 · 취소 1개"', one(await p.locator('[data-saved-hint]').textContent()) === '눌러서 모아 보기 · 취소 1개', one(await p.locator('[data-saved-hint]').textContent()))
    await p.locator('[data-saved-chip]').click()
    await p.waitForSelector('[data-saved-chip="on"]')

    // ── 없는 공고 · 임시 저장 공고: '볼 수 없음' · 제목 안 새어 나감 ──
    await put(p, [item(J, j0.title, 0), item(GHOST, '관심697 없는 공고', 3), item(JD, '관심697 옛 제목', 6)])
    await home(p)
    await p.waitForFunction(() => document.querySelectorAll('[data-saved-news]').length === 3, null, { timeout: 10000 }).catch(() => {})
    ok('없는 공고 → "볼 수 없음"', (await news(p, GHOST).getAttribute('data-saved-news')) === 'gone' && one(await news(p, GHOST).textContent()) === '볼 수 없음')
    ok('임시 저장 공고 → "볼 수 없음"', (await news(p, JD).getAttribute('data-saved-news')) === 'gone')
    const cache = await p.evaluate((k) => JSON.parse(sessionStorage.getItem(k) ?? '{}'), INFO)
    ok('임시 저장 공고는 제목·날짜를 안 받음', cache[JD] && cache[JD].s === 'gone' && !cache[JD].t && !cache[JD].d, JSON.stringify(cache[JD] ?? null).slice(0, 80))
    ok('임시 저장 공고 제목은 화면·저장 어디에도 없음', !(await p.content()).includes('비밀697') && !JSON.stringify(await store(p)).includes('비밀697') && (await store(p)).find((x) => x.id === JD)?.t === '관심697 옛 제목')
    ok('한 번에 빼기 "마감된 2개 빼기"', one(await p.locator('[data-saved-clean]').textContent()) === '마감된 2개 빼기')
    ok('모집 중 공고는 이 탭에 기억한 소식 (10분)', cache[J]?.s === 'open' && typeof cache[J]?.at === 'number')
    ok('360px 옆으로 안 밀림 (볼 수 없음)', await noSide(p))

    // ── 칩 끄고 켜기: 꺼지면 한 마디만 · 켜면 소식 그대로 ──
    await p.locator('[data-saved-chip]').click()
    await p.waitForSelector('[data-saved-chip="off"]')
    ok('칩 끄면 "눌러서 모아 보기 · 마감 2개" · 상자 접힘', one(await p.locator('[data-saved-hint]').textContent()) === '눌러서 모아 보기 · 마감 2개' && (await p.locator('[data-saved-missing]').count()) === 0, one(await p.locator('[data-saved-hint]').textContent()))
    await p.locator('[data-saved-chip]').click()
    await p.waitForSelector('[data-saved-chip="on"]')
    ok('다시 켜면 소식 칩 3개 그대로 (다시 안 읽음)', (await p.locator('[data-saved-news]').count()) === 3)

    // ── 움직임 줄이기: 바로 빠짐 · 막대 없음 ──
    const r = await page(W, true)
    await home(r, '')
    await put(r, [item(J, j0.title, 0), item(JC, '관심697 마감 공고', 4)])
    await home(r)
    await r.locator('[data-saved-chip]').click()
    await r.waitForSelector('[data-saved-chip="on"]')
    await r.waitForFunction(() => document.querySelectorAll('[data-saved-news]').length === 2, null, { timeout: 10000 }).catch(() => {})
    ok('움직임 줄이기: 소식 칩 움직임 없음', (await anim(news(r, JC))) === 'none')
    await row(r, JC).locator('[data-saved-del]').click()
    const rs = await store(r)
    ok('움직임 줄이기: 누르면 바로 빠짐 (흐려지기 없음)', (await r.locator('[data-saved-leaving]').count()) === 0 && rs.length === 1 && rs[0].id === J)
    await r.waitForSelector('[data-saved-undo]')
    ok('움직임 줄이기: 되돌리기 줄 움직임·막대 없음', (await anim(r.locator('[data-saved-undo]'))) === 'none' && (await r.locator('[data-saved-undo] .flash-timer').evaluate((e) => getComputedStyle(e).display)) === 'none')
    await r.locator('[data-saved-restore]').click()
    ok('움직임 줄이기: 되돌리기 됨', (await store(r)).length === 2)

    // ── 마지막 하나를 빼도 5초 동안 되돌릴 수 있음 ──
    const g = await page(null)
    await home(g, '')
    await put(g, [item(JX, '관심697 취소 공고', 5)])
    await home(g)
    await g.locator('[data-saved-chip]').click()
    await g.waitForSelector('[data-saved-chip="on"]')
    await g.waitForSelector('[data-saved-news]')
    ok('손님: 취소 소식 · "취소된 1개 빼기"', one(await news(g, JX).textContent()) === '취소됨' && one(await g.locator('[data-saved-clean]').textContent()) === '취소된 1개 빼기')
    await g.locator('[data-saved-clean]').click()
    await g.waitForSelector('[data-saved-undo]')
    ok('다 빼도 되돌리기 줄은 남음 · 칩 줄 없음', (await g.locator('[data-saved-chip]').count()) === 0 && (await g.locator('[data-saved-missing]').count()) === 0)
    await g.locator('[data-saved-restore]').click()
    await g.waitForSelector('[data-saved-chip]')
    ok('되돌리면 칩·상자 다시', (await g.locator('[data-saved-missing] li').count()) === 1)
    ok('손님 360px', await noSide(g))

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const id of JOBS) await rest(`jobs?id=eq.${id}`, 'DELETE')
    const left = (await rest(`jobs?id=in.(${JOBS.join(',')})`)) ?? []
    ok('치우기: 남은 자료 없음', left.length === 0, String(left.length))
    console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
    process.exit(fails ? 1 : 0)
  }
})()
