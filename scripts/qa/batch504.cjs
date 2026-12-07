// 묶음 504 (정기 개선 2026-12-07 08:35 KST)
// 디자인·인터랙션 · 근무자 '내 정보' 맨 위 '정보 채우기': 지난번에 이 휴대폰으로 본 뒤 새로 채운 항목만 알려 줌 (한 번만)
//   - 아직 다 안 채웠으면 제목 아래 '✓ 방금 채웠어요 · 얼굴 사진' 한 줄 (0.25초 톡) + 막대의 방금 찬 칸이 잠깐(1.2초) 초록
//   - 마지막 칸까지 채우면 사라지던 칸 자리에 '✓ 정보를 다 채웠어요' 작은 카드 — 다시 열면 없음
//   - 사람마다 따로 기억 (같은 휴대폰에서 다른 사람으로 로그인해도 남의 기록으로 알림이 뜨지 않음) · 움직임 줄이기면 톡·초록 없이 글만
// 자료 분리 점검 25 · 근무자 회사 공고 모음(/?co=회사): 확정·대기 수, 문의 안 읽은 답장, 공고 목록이 그 회사·그 사람 것만
//   (다른 회사 지원·답장이 섞이지 않음 · 다른 근무자의 확정이 내 줄에 안 나옴 · 중지된 회사 링크는 회사 카드 없음)
// node scripts/qa/batch504.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const APPLICANT = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5040000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2), J2 = id('cccccccc', 1), J3 = id('cccccccc', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const job = async (jid, co, coName, title, day) => {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName }, title, status: 'open', start_date: kday(day), end_date: kday(day), pay_day: null, applications: [], attendance: [], created_at: at })
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  // 둘째 회사 공고에 W가 지원(대기) · 중지된 셋째 회사 (공고 하나)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째오공사', verified: true, join_code: 'ZZZZ5041', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째중지오공사', verified: true, active: false, join_code: 'ZZZZ5042', created_at: at })
  const j2 = await job(J2, C2, '주식회사 둘째오공사', '둘째회사 행사504', 2)
  await job(J3, C3, '셋째중지오공사', '셋째회사 행사504', 3)
  await rest('applications', 'POST', { id: id('eeeeeeee', 1), job_id: J2, user_id: W, status: 'applied', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: null, created_at: at, job: j2, user: { id: W, name: '근무자', phone: '01033334444' } })
  // 둘째 회사 담당자가 W에게 보낸 답장 2개 (안 읽음) — 첫째 회사 '문의' 숫자(기본 자료의 안 읽은 답장 수)에 섞이면 안 됨
  for (const n of [1, 2]) await rest('messages', 'POST', { id: crypto.randomUUID(), thread_user_id: W, sender_id: null, from_admin: true, company_id: C2, job_id: J2, body: `둘째회사 답장504-${n}`, created_at: new Date(Date.now() - 600e3 + n * 1000).toISOString(), read_at: null })
  const c1Unread = ((await rest(`messages?thread_user_id=eq.${W}&company_id=eq.${C1}`)) ?? []).filter((m) => m.from_admin && !m.read_at).length

  const b = await chromium.launch()
  const errs = []
  const mkCtx = async ({ reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    return ctx
  }
  const as = async (ctx, uid) => {
    await ctx.clearCookies()
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
  }
  const page = async (ctx) => {
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }

  // ── 1. 정보 채우기: 방금 채운 항목 ──
  const ctx = await mkCtx()
  await as(ctx, W)
  const w = await page(ctx)
  const prof = async () => {
    await w.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
    await sleep(400)
  }
  await prof()
  const head = () => w.locator('section:has([data-profile-checks]) h2').innerText().then(one).catch(() => '')
  const startHead = await head()
  ok('처음 열면 기억만 하고 알림 없음', (await w.locator('[data-profile-fresh]').count()) === 0 && (await w.locator('[data-profile-done]').count()) === 0, startHead)
  // 사진을 올린 것처럼 (담당자 화면과 같은 칸)
  await rest(`users?id=eq.${W}`, 'PATCH', { photo_at: new Date().toISOString() })
  await prof()
  const fresh = one(await w.locator('[data-profile-fresh]').innerText().catch(() => ''))
  ok("다시 열면 '✓ 방금 채웠어요 · 얼굴 사진' 한 줄", fresh === '✓ 방금 채웠어요 · 얼굴 사진', fresh)
  ok('제목 숫자도 하나 늘어남', /정보 채우기 (\d)\/5/.test(await head()) && Number((await head()).match(/(\d)\/5/)[1]) === Number(startHead.match(/(\d)\/5/)?.[1] ?? 0) + 1, await head())
  const freshFill = w.locator('[data-profile-fill-fresh]')
  ok('막대: 방금 찬 칸 하나만 초록', (await freshFill.count()) === 1 && /emerald/.test(await freshFill.first().evaluate((el) => el.style.backgroundColor).catch(() => '')), await freshFill.first().evaluate((el) => el.style.backgroundColor).catch(() => 'none'))
  ok('막대: 방금 찬 칸이 맨 오른쪽 찬 칸', await w.evaluate(() => { const f = [...document.querySelectorAll('[data-profile-fill]')]; return f.length > 0 && f[f.length - 1].hasAttribute('data-profile-fill-fresh') }))
  const anim = await w.locator('[data-profile-fresh]').evaluate((el) => [getComputedStyle(el).animationName, getComputedStyle(el).animationDuration].join(' ')).catch(() => '')
  ok('한 줄은 0.25초 톡', /pop/.test(anim) && /0\.25s/.test(anim), anim)
  await sleep(1500)
  ok('1.2초 뒤 막대 색은 원래대로', (await freshFill.first().evaluate((el) => el.style.backgroundColor).catch(() => 'x')) === '')
  ok('360px 옆으로 안 밀림 (내 정보)', await noSide(w))
  ok('한 줄이 한 줄 높이 (360px)', await w.locator('[data-profile-fresh]').evaluate((el) => el.getBoundingClientRect().height <= 24).catch(() => false))
  if (SHOTS) await w.locator('section:has([data-profile-checks])').screenshot({ path: `${SHOTS}/504-profile-fresh.png` }).catch(() => {})
  await prof()
  ok('한 번만: 또 열면 알림 없음', (await w.locator('[data-profile-fresh]').count()) === 0)

  // 화면에서 저장: 계좌 + 비상연락처 → 저장 뒤 바로 그 두 항목
  await w.locator('#bank_name').selectOption({ index: 1 })
  await w.locator('#bank_account').fill('1234567890123')
  await w.locator('#emergency_phone').fill('01099998888')
  await w.locator('form:has(#bank_account) button[type="submit"]').first().click()
  await w.locator('[data-profile-fresh]').waitFor({ timeout: 15000 }).catch(() => {})
  const fresh2 = one(await w.locator('[data-profile-fresh]').innerText().catch(() => ''))
  ok("저장하자마자 '✓ 방금 채웠어요 · 급여 계좌 · 비상연락처'", fresh2 === '✓ 방금 채웠어요 · 급여 계좌 · 비상연락처', fresh2)
  ok('막대: 방금 찬 두 칸', (await w.locator('[data-profile-fill-fresh]').count()) === 2)

  // 마지막 칸 (행사 경력) → '정보를 다 채웠어요' 카드
  await rest(`users?id=eq.${W}`, 'PATCH', { careers: [{ event: '오공사 축제', period: '2025', role: '안내' }] })
  await prof()
  const done = w.locator('[data-profile-done]')
  ok("다 채우면 '✓ 정보를 다 채웠어요' 카드", one(await done.innerText().catch(() => '')) === '✓ 정보를 다 채웠어요 확정·급여가 빨라져요', one(await done.innerText().catch(() => '')))
  ok('채우기 칸은 예전처럼 사라짐', (await w.locator('[data-profile-checks]').count()) === 0)
  const danim = await done.evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('카드 0.25초 톡', /pop/.test(danim), danim)
  ok('360px 옆으로 안 밀림 (다 채움)', await noSide(w))
  if (SHOTS) await done.screenshot({ path: `${SHOTS}/504-profile-done.png` }).catch(() => {})
  await prof()
  ok('한 번만: 또 열면 카드 없음 (예전처럼 아무것도 없음)', (await done.count()) === 0 && (await w.locator('[data-profile-checks]').count()) === 0)
  // 같은 휴대폰에서 다른 사람: W의 기록으로 알림이 뜨지 않음 (사람마다 따로 기억)
  await as(ctx, APPLICANT)
  await prof()
  ok('같은 휴대폰 다른 사람: 처음이라 알림 없음', (await w.locator('[data-profile-fresh]').count()) === 0 && (await done.count()) === 0)
  const stored = await w.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('hw_profile_done:')).sort())
  ok('기억은 사람마다 따로 (항목 이름만)', stored.length === 2 && stored.every((k) => /^hw_profile_done:[0-9a-f-]{36}$/.test(k)), stored.join(','))
  const vals = await w.evaluate(() => Object.keys(localStorage).filter((k) => k.startsWith('hw_profile_done:')).map((k) => localStorage.getItem(k)))
  ok('저장한 값에 번호·계좌 없음', vals.every((v) => /^[a-z,]*$/.test(v ?? '')), vals.join(' | '))
  await ctx.close()

  // 움직임 줄이기: 글만 (톡·초록 없음)
  const rctx = await mkCtx({ reduce: true })
  await as(rctx, APPLICANT)
  const r = await page(rctx)
  await r.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
  await sleep(300)
  const [ua] = await rest(`users?id=eq.${APPLICANT}`)
  const keyToFill = !ua?.emergency_phone ? { emergency_phone: '01011112233' } : !ua?.address ? { address: '부산' } : { photo_at: new Date().toISOString() }
  await rest(`users?id=eq.${APPLICANT}`, 'PATCH', keyToFill)
  await r.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
  await sleep(400)
  const rf = r.locator('[data-profile-fresh]')
  ok('움직임 줄이기: 글은 그대로', (await rf.count()) === 1 && one(await rf.innerText().catch(() => '')).startsWith('✓ 방금 채웠어요 · '), one(await rf.innerText().catch(() => '')))
  ok('움직임 줄이기: 톡 없음 · 막대 초록 없음', (await rf.evaluate((el) => getComputedStyle(el).animationName).catch(() => '')) === 'none' && (await r.locator('[data-profile-fill-fresh]').count()) === 0)
  await rctx.close()

  // ── 2. 자료 분리 점검 25: 회사 공고 모음 ──
  const c = await mkCtx()
  await as(c, W)
  const p = await page(c)
  const coPage = async (co) => {
    await p.goto(`${D}/?co=${co}`, { waitUntil: 'networkidle' })
    await sleep(200)
    return {
      mine: one(await p.locator('[data-company-mine]').innerText().catch(() => '')),
      ask: await p.locator('[data-company-ask]').getAttribute('data-company-ask').catch(() => null),
      body: one(await p.locator('main').innerText().catch(() => '')),
    }
  }
  const s1 = await coPage(C1)
  ok("첫째 회사: '확정 1건' · 둘째 회사 대기는 안 섞임", /확정 1건/.test(s1.mine) && !/대기/.test(s1.mine), s1.mine)
  ok(`첫째 회사: 그 회사 안 읽은 답장만 (${c1Unread}) · 둘째 회사 2개는 안 섞임`, s1.ask === String(c1Unread), String(s1.ask))
  ok('첫째 회사: 둘째·셋째 회사 공고 안 보임', !s1.body.includes('둘째회사 행사504') && !s1.body.includes('셋째회사 행사504'))
  const s2 = await coPage(C2)
  ok("둘째 회사: '대기 1건' · 첫째 회사 확정은 안 섞임", /대기 1건/.test(s2.mine) && !/확정/.test(s2.mine), s2.mine)
  ok('둘째 회사: 그 회사 답장만 (2)', s2.ask === '2', String(s2.ask))
  ok('둘째 회사: 그 회사 공고만', s2.body.includes('둘째회사 행사504') && !s2.body.includes(base.title))
  ok('360px 옆으로 안 밀림 (회사 공고 모음)', await noSide(p))
  await coPage(C3)
  // (중지된 회사 링크는 예전처럼 전체 공고 목록으로 — 회사 이름·내 지원·문의 칸이 없음)
  ok('중지된 회사 링크: 회사 카드·내 지원·문의 없음', (await p.locator('[data-company-sub]').count()) === 0 && (await p.locator('[data-company-mine]').count()) === 0 && (await p.locator('[data-company-ask]').count()) === 0)
  // 다른 근무자: 자기 지원만 (W의 확정이 안 보임) · 지원 안 한 회사는 '내 지원' 줄 없음
  await as(c, APPLICANT)
  const a1 = await coPage(C1)
  // ✏️ 정기 개선 2026-12-07 17:35: 기본 공고(오늘 HH:MM까지)가 끝난 저녁에는 확정 안 된 지원이 '결과 1건'으로 바뀜 (정기 개선 12/3 22:36 규칙) → 그 시각 뒤에는 '결과 1건'을 기대
  //   (예전: 늘 /대기 1건/ — 저녁 8시에 돌리면 '내 지원 · 결과 1건'이라 실패)
  const jOver = Date.now() > Date.parse(`${kday(0)}T${(base.end_time ?? '23:59:00').slice(0, 8)}+09:00`)
  ok("다른 근무자 첫째 회사: 자기 '대기 1건'만 (남의 확정 없음)", (jOver ? /결과 1건/ : /대기 1건/).test(a1.mine) && !/확정/.test(a1.mine), a1.mine)
  const a2 = await coPage(C2)
  ok("다른 근무자 둘째 회사: '내 지원' 줄 없음 · 남의 답장 수 없음", a2.mine === '' && a2.ask === null, `${a2.mine}|${a2.ask}`)
  // 로그인 안 함: 가입·로그인만
  await as(c, null)
  await coPage(C2)
  ok('로그인 안 함: 내 지원·문의 없음, 간편 가입만', (await p.locator('[data-company-mine]').count()) === 0 && (await p.locator('[data-company-ask]').count()) === 0 && (await p.getByRole('link', { name: '간편 가입' }).count()) >= 1)
  await c.close()

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
