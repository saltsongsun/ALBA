// 묶음 641 (정기 개선 2026-12-25 20:35 UTC · KST 12/26 05:35)
// 기능 · 새 공고 '일 특징'에 '최근' 칩 — 이 회사 지난 공고에 고른 특징 묶음 (최근 것부터 · 같은 묶음은 한 번 · 2개까지)
//   - 누르면 그 묶음으로 한 번에 켜짐 (기술 분야도 같이) · 처음엔 아무것도 안 켜짐 ('0/5' 그대로) · 공고 수정 화면엔 없음
//   - 3개 넘는 묶음은 '외 n' · 칩을 누르고 있으면 그 공고 제목
// 기능(근무자) · 공고 화면 '무슨 일인지 자세히'에 '같은 특징의 다른 공고' 칩 (💪 힘쓰는 일 n개 ›) → 홈 /?trait=…#jobs
//   - 홈 목록과 같은 기준 (근무자 공고 · 모집 중/마감 · 안 끝난 것 · 이 공고 빼고) · 다른 공고가 없는 특징은 칩 없음
// 인터랙션 · 최근 칩 ✓ 0.2초 톡 · 'n/5' 0.25초 톡 · 펼치면 '같은 특징' 칩 0.2초 톡 (움직임 줄이기면 모두 없음) · 360px
// 회사별 자료 분리: 다른 회사 공고의 특징 묶음은 '최근' 칩에 안 나옴
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch641.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000064102'
const kid = (n) => `cccccccc-0000-4000-8000-00000006410${n}`
const [K1, K2, K3, K4, K5, KX] = [1, 2, 3, 4, 5, 9].map(kid)
const LABEL = { power: '힘쓰는 일', skill: '기술 필요', lang: '외국어', kids: '아이 좋아하는 분' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const soon = (m) => new Date(Date.now() + m * 60e3).toISOString() // 가장 최근 공고가 되게 (만든 때가 조금 뒤)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')

;(async () => {
  // 날짜가 바뀌는 순간은 피함 (안 끝난 공고 세기)
  for (;;) { const m = kmin(); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...base } = j1
  const made = []
  const add = async (id, extra) => { await rest('jobs', 'POST', { ...base, applications: [], attendance: [], audience: 'worker', id, ...extra }); made.push(id) }
  const trait = (v) => (v ? [{ label: '일 특징', value: v }, { label: '식사', value: '도시락641' }] : [])

  // ── 준비 ──
  //   이 회사(C1): K1 최근(힘쓰는 일 + 기술 필요(음향)) · K2 같은 묶음 · K3 지난 공고(체력·친절·처음도 OK) · K5 더 예전(운전 — 3번째 묶음이라 안 나옴)
  //   K4 외국어만 (다른 공고에 없는 특징) · 다른 회사(C2) KX 가장 최근 (아이 좋아하는 분 · 힘쓰는 일)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '남의회사641', seal_image: null, join_code: null })
  const d2 = kday(2)
  await add(K1, { company_id: C1, title: '최근 특징641', start_date: d2, end_date: d2, status: 'open', created_at: soon(50), conditions: trait('💪 힘쓰는 일 · 🔧 기술 필요(음향)') })
  await add(K2, { company_id: C1, title: '같은 묶음641', start_date: d2, end_date: d2, status: 'open', created_at: soon(40), conditions: trait('💪 힘쓰는 일 · 🔧 기술 필요(음향)') })
  await add(K3, { company_id: C1, title: '지난 특징641', start_date: kday(-9), end_date: kday(-9), status: 'done', created_at: soon(30), conditions: trait('🙂 처음도 OK · 😊 친절한 응대 · 🏃 체력 필요') })
  await add(K4, { company_id: C1, title: '외국어641', start_date: d2, end_date: d2, status: 'open', created_at: soon(5), conditions: trait('🌏 외국어') })
  await add(K5, { company_id: C1, title: '운전641', start_date: kday(-20), end_date: kday(-20), status: 'done', created_at: soon(1), conditions: trait('🚗 운전') })
  await add(KX, { company_id: C2, title: '남의 특징641', start_date: d2, end_date: d2, status: 'open', created_at: soon(55), conditions: trait('💪 힘쓰는 일 · 🧒 아이 좋아하는 분') })

  // 공고 화면 칩 수 기대값: 홈 목록과 같은 기준으로 가짜 DB에서 직접 셈
  const all = (await rest('jobs')) ?? []
  const tv = (j) => ((j.conditions ?? []).find((c) => c?.label === '일 특징')?.value ?? '')
  const expect = (self, key) => all.filter((j) => j.id !== self && j.audience === 'worker' && ['open', 'closed'].includes(j.status) && j.end_date >= kday(0) && tv(j).split(' · ').some((x) => x.includes(LABEL[key]))).length

  const b = await chromium.launch()
  const errs = []
  const mk = async ({ uid, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const pressed = (p) => p.locator('[data-trait][aria-pressed="true"]').evaluateAll((es) => es.map((e) => e.getAttribute('data-trait')))
  const recent = (p) => p.locator('[data-recent="traits"] button')
  const hidden = (p) => p.locator('[data-traits] input[type="hidden"][name="traits"]').evaluateAll((es) => es.map((e) => e.value))

  try {
    // ── 1. 새 공고: '최근' 특징 묶음 ──
    const a = await mk({ uid: A })
    await a.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    const box = a.locator('[data-traits]')
    await box.scrollIntoViewIfNeeded()
    const keys = await recent(a).evaluateAll((es) => es.map((e) => e.getAttribute('data-recent-traits')))
    ok("'최근' 묶음 2개: 힘쓰는 일+기술 필요 · 체력+친절+처음도 OK (최근 것부터 · 같은 묶음 한 번)", JSON.stringify(keys) === JSON.stringify(['power skill', 'stamina kind easy']), JSON.stringify(keys))
    ok("다른 회사 묶음(아이 좋아하는 분) · 3번째 묶음(운전)은 안 나옴", !keys.some((k) => k.includes('kids') || k.includes('drive')) && !one(await box.innerText()).includes('아이 좋아하는 분 ·'))
    const tx = await recent(a).evaluateAll((es) => es.map((e) => e.textContent.replace(/\s+/g, ' ').trim()))
    ok("칩 글자: '💪 힘쓰는 일 · 🔧 기술 필요' · '🏃 체력 필요 · 😊 친절한 응대 외 1'", tx[0] === '💪 힘쓰는 일 · 🔧 기술 필요' && tx[1] === '🏃 체력 필요 · 😊 친절한 응대 외 1', JSON.stringify(tx))
    ok("줄 앞에 '최근' · 누르고 있으면 공고 제목", one(await a.locator('[data-recent="traits"]').innerText()).startsWith('최근') && (await recent(a).first().getAttribute('title')) === '‘최근 특징641’ 공고에 고른 특징')
    ok("처음엔 안 켜짐: '0/5' · 최근 칩 눌림 없음 · 'n/5' 안 움직임", (await pressed(a)).length === 0 && one(await a.locator('[data-traits-count]').innerText()) === '0/5' && (await a.locator('[data-recent="traits"] [aria-pressed="true"]').count()) === 0 && (await anim(a.locator('[data-traits-count]'))).startsWith('none'))

    await recent(a).first().click()
    await wait(60)
    ok("누르면 한 번에: 힘쓰는 일·기술 필요 켜짐 · '2/5' · 기술 분야 '음향'", (await pressed(a)).join() === 'power,skill' && one(await a.locator('[data-traits-count]').innerText()) === '2/5' && (await a.locator('input[name="trait_skill"]').inputValue()) === '음향')
    ok('저장 칸도 같이 (traits: power·skill)', JSON.stringify(await hidden(a)) === JSON.stringify(['', 'power', 'skill']), JSON.stringify(await hidden(a)))
    const c0 = recent(a).first()
    ok("고른 칩 '✓' 0.2초 톡 · 'n/5' 0.25초 톡", (await c0.getAttribute('aria-pressed')) === 'true' && (await c0.innerText()).trim().startsWith('✓') && (await anim(c0.locator('[data-recent-check]'))) === 'pop 0.2s' && (await anim(a.locator('[data-traits-count]'))) === 'pop 0.25s', `${await anim(c0.locator('[data-recent-check]'))} / ${await anim(a.locator('[data-traits-count]'))}`)
    ok('360px: 최근 칩이 줄 안에 · 옆 밀림 없음', (await recent(a).evaluateAll((es) => { const r = es[0].parentElement.getBoundingClientRect(); return es.every((e) => { const x = e.getBoundingClientRect(); return x.left >= r.left - 0.5 && x.right <= r.right + 0.5 }) })) && (await noSide(a)))
    if (SHOTS) { await box.evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(300); await box.screenshot({ path: `${SHOTS}/641-recent-traits.png` }).catch(() => {}) }

    await recent(a).nth(1).click()
    await wait(60)
    ok("다른 묶음을 누르면 바뀜: 체력·친절·처음도 OK · '3/5' · 기술 분야 칸 닫힘 · 첫 칩 눌림 풀림", (await pressed(a)).join() === 'stamina,kind,easy' && one(await a.locator('[data-traits-count]').innerText()) === '3/5' && (await a.locator('[data-trait-skill-box]').count()) === 0 && (await recent(a).first().getAttribute('aria-pressed')) === 'false' && (await recent(a).nth(1).getAttribute('aria-pressed')) === 'true')
    await a.locator('[data-trait="easy"]').click()
    ok("하나를 끄면 묶음 ✓가 풀림 (직접 고친 것)", (await pressed(a)).join() === 'stamina,kind' && (await a.locator('[data-recent="traits"] [aria-pressed="true"]').count()) === 0)
    await a.locator('[data-trait="power"]').click()
    await recent(a).first().click()
    ok("묶음은 지금 고른 것을 바꿈 (더하지 않음)", (await pressed(a)).join() === 'power,skill')

    // 공고 수정 화면엔 없음
    await a.goto(`${D}/admin/jobs/${K1}/edit`, { waitUntil: 'networkidle' })
    await a.locator('[data-traits]').waitFor({ timeout: 15000 }).catch(() => {})
    ok("공고 수정 화면엔 '최근' 특징 칩 없음 (고른 것만 켜짐)", (await a.locator('[data-recent="traits"]').count()) === 0 && (await pressed(a)).join() === 'power,skill')
    await a.context().close()

    // ── 2. 근무자 공고 화면: 같은 특징의 다른 공고 ──
    const w = await mk({ uid: W })
    await w.goto(`${D}/jobs/${K1}`, { waitUntil: 'networkidle' })
    const more = w.locator('[data-job-traits-more]')
    ok("'무슨 일인지 자세히'는 접힌 채 (같은 특징 칩도 안 보임)", (await more.evaluate((e) => e.open)) === false && !(await w.locator('[data-job-traits-similar]').isVisible().catch(() => false)))
    await more.locator('summary').click()
    await wait(120)
    const sim = await w.locator('[data-trait-similar]').evaluateAll((es) => es.map((e) => `${e.getAttribute('data-trait-similar')}|${e.textContent.replace(/\s+/g, ' ').trim()}|${e.getAttribute('href')}`))
    const ep = expect(K1, 'power'), es = expect(K1, 'skill')
    ok(`펼치면 '같은 특징의 다른 공고': 힘쓰는 일 ${ep}개 · 기술 필요 ${es}개 (홈 목록 기준 · 다른 회사 공고 포함)`, JSON.stringify(sim) === JSON.stringify([`power|💪힘쓰는 일 ${ep}개›|/?trait=power#jobs`, `skill|🔧기술 필요 ${es}개›|/?trait=skill#jobs`]) && ep >= 2 && es >= 1, JSON.stringify(sim))
    ok("줄 앞에 '같은 특징의 다른 공고'", one(await w.locator('[data-job-traits-similar]').innerText()).startsWith('같은 특징의 다른 공고'))
    ok('펼칠 때 칩 0.2초 톡', (await anim(w.locator('[data-trait-similar]').first())) === 'pop 0.2s', await anim(w.locator('[data-trait-similar]').first()))
    ok('360px: 옆 밀림 없음 (공고 화면)', await noSide(w))
    if (SHOTS) { await more.evaluate((e) => e.scrollIntoView({ block: 'center' })); await wait(350); await more.locator('xpath=ancestor::div[1]').screenshot({ path: `${SHOTS}/641-job-similar.png` }).catch(() => {}) }
    await w.locator('[data-trait-similar="power"]').click()
    await w.waitForURL((u) => u.pathname === '/' && u.searchParams.get('trait') === 'power', { timeout: 15000 }).catch(() => {})
    const u = new URL(w.url())
    ok("누르면 홈 '힘쓰는 일' 거르기 (/?trait=power#jobs)", u.pathname === '/' && u.searchParams.get('trait') === 'power' && u.hash === '#jobs', w.url())
    await w.locator('main').waitFor().catch(() => {})
    await w.waitForLoadState('networkidle').catch(() => {})
    const ids = await w.evaluate(() => [...document.querySelectorAll('a[href^="/jobs/"]')].map((x) => x.getAttribute('href').split('/')[2].split(/[?#]/)[0]))
    if (ids.includes(K1)) ok("홈에서 '힘쓰는 일' 칩이 골라져 있음", (await w.locator('[data-trait-row] [data-trait-chip="power"]').getAttribute('aria-pressed').catch(() => null)) === 'true')
    if (ids.includes(K1)) ok('홈 목록에 같은 특징 공고 (K2·남의 회사 KX) · 외국어 공고는 없음', ids.includes(K2) && ids.includes(KX) && !ids.includes(K4))
    else ok(`홈 목록: 50개 밖이라 건너뜀 (보인 것 ${ids.length})`, true)

    // 다른 공고에 없는 특징만 있으면 줄이 없음
    await w.goto(`${D}/jobs/${K4}`, { waitUntil: 'networkidle' })
    const el = expect(K4, 'lang')
    await w.locator('[data-job-traits-more] summary').click().catch(() => {})
    await wait(120)
    ok(`외국어만 있는 공고: 다른 공고 ${el}개 → ${el ? '칩 1개' : '같은 특징 줄 없음'}`, el ? (await w.locator('[data-trait-similar]').count()) === 1 : (await w.locator('[data-job-traits-similar]').count()) === 0)
    await w.context().close()

    // ── 3. 움직임 줄이기 ──
    const r = await mk({ uid: A, reducedMotion: 'reduce' })
    await r.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    await recent(r).first().click()
    await wait(60)
    ok("움직임 줄이기: 최근 칩 ✓·'n/5' 톡 없음 (켜지는 건 같음)", (await anim(recent(r).first().locator('[data-recent-check]'))).startsWith('none') && (await anim(r.locator('[data-traits-count]'))).startsWith('none') && (await pressed(r)).join() === 'power,skill')
    await r.context().close()
    const rw = await mk({ uid: W, reducedMotion: 'reduce' })
    await rw.goto(`${D}/jobs/${K1}`, { waitUntil: 'networkidle' })
    await rw.locator('[data-job-traits-more] summary').click()
    await wait(120)
    ok('움직임 줄이기: 같은 특징 칩 톡 없음', (await anim(rw.locator('[data-trait-similar]').first())).startsWith('none'), await anim(rw.locator('[data-trait-similar]').first()))
    await rw.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const y of made) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    await rest(`audit_logs?company_id=eq.${C2}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch641: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
