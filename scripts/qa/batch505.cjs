// 묶음 505 (정기 개선 2026-12-07 11:35 KST)
// 기능 · 근무자 휴대폰: 지원·확정한 공고의 '급여 계좌를 등록해 주세요' → 내 정보(?from=공고) → 계좌 저장하면 화면 위에 '✓ 급여 계좌 등록 끝 · 공고로 →'
//   - 누르면 그 공고로 (?acct=1) → 계좌 안내가 있던 자리에 '✓ 급여 계좌 등록됨 · 급여는 이 계좌로 받아요' (0.25초 톡)
//   - 저장 전에는 안 뜸 · × 로 닫힘 · 360px 옆으로 안 밀림 · 움직임 줄이기면 내려옴·톡 없이 바로
// 자료 분리 점검 26 · ?from= 에 남의 공고·지원 안 한 공고·취소한 지원·이상한 값 → 아무것도 안 뜸 (공고 이름이 새지 않음)
//   ?acct=1 은 계좌가 있는 내 지원에만 (계좌 없는 다른 근무자는 그대로 '등록해 주세요')
// node scripts/qa/batch505.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const APPLICANT = '33333333-0000-4000-8000-000000000011'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5050000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), J2 = id('cccccccc', 1), J3 = id('cccccccc', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  // 저녁에 돌려도 같은 결과: 가짜 공고(오늘 9~18시)를 오늘 23:59까지로 (끝난 공고는 계좌 안내가 없어서)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { end_time: '23:59:00' })
  for (const a of (await rest(`applications?job_id=eq.${J}`)) ?? []) if (a.job) await rest(`applications?id=eq.${a.id}`, 'PATCH', { job: { ...a.job, end_time: '23:59:00' } })
  await rest(`users?id=eq.${W}`, 'PATCH', { bank_account_enc: null, bank_name: null })
  await rest(`users?id=eq.${APPLICANT}`, 'PATCH', { bank_account_enc: null, bank_name: null })
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${base.company_id}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const job = async (jid, co, coName, title, day) => {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName }, title, status: 'open', start_date: kday(day), end_date: kday(day), applications: [], attendance: [], created_at: at })
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const app = (n, jid, uid, status, j) => rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: jid, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: null, created_at: at, job: j, user: { id: uid } })
  // 다른 회사 공고: 다른 근무자만 지원 (W는 지원 안 함) · W가 지원했다가 취소한 공고
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 남의오공오', verified: true, join_code: 'ZZZZ5051', created_at: at })
  const j2 = await job(J2, C2, '주식회사 남의오공오', '남의회사 비밀행사505', 2)
  await app(1, J2, APPLICANT, 'approved', j2)
  const j3 = await job(J3, base.company_id, c1?.company_name ?? '', '취소한행사505', 3)
  await app(2, J3, W, 'cancelled', j3)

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
  const pill = (p) => p.locator('[data-profile-return="done"]')
  const done = (p) => p.locator('[data-account-done]')
  const nudge = (p) => p.locator('[data-account-nudge]')

  // ── 1. 공고 → 내 정보 → 저장 → '공고로 →' → 공고 '✓ 등록됨' ──
  const ctx = await mkCtx()
  await as(ctx, W)
  const w = await page(ctx)
  await w.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
  ok("공고 '급여 계좌를 등록해 주세요' → 내 정보 계좌 칸 (?from=이 공고)", (await nudge(w).getAttribute('href').catch(() => '')) === `/me/profile?from=${J}#bank_account`)
  ok('계좌 없을 땐 공고에 등록됨 줄 없음', (await done(w).count()) === 0)
  await nudge(w).click()
  await w.waitForURL(/\/me\/profile\?from=/, { timeout: 10000 }).catch(() => {})
  await w.waitForLoadState('networkidle').catch(() => {})
  await w.waitForFunction(() => document.activeElement?.id === 'bank_account', null, { timeout: 8000 }).catch(() => {})
  ok('누르면 계좌번호 칸에 커서 (예전 그대로)', (await w.evaluate(() => document.activeElement?.id)) === 'bank_account', w.url())
  ok('저장 전: 위에 등록 끝 줄 없음', (await pill(w).count()) === 0)

  await w.locator('#bank_name').selectOption({ index: 1 })
  await w.locator('#bank_account').fill('1234567890123')
  await w.locator('#emergency_phone').fill('01099998888')
  await w.locator('form:has(#bank_account) button[type="submit"]').first().click()
  await pill(w).waitFor({ timeout: 15000 }).catch(() => {})
  const t1 = one(await pill(w).innerText().catch(() => ''))
  ok("저장하면 위에 '✓ 급여 계좌 등록 끝 · 공고 이름 · 공고로 →'", t1.startsWith('✓') && t1.includes('급여 계좌 등록 끝') && t1.includes(base.title) && t1.includes('공고로 →'), t1)
  const anim = await pill(w).evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName}|${s.animationDuration}` }).catch(() => '')
  ok('0.25초 내려옴', /slide-down/.test(anim) && anim.endsWith('0.25s'), anim)
  const box = await pill(w).boundingBox()
  ok('머리글 아래 · 화면 안 (360px)', !!box && box.y >= 56 && box.x >= 0 && box.x + box.width <= 360 + 0.5, JSON.stringify(box))
  ok('한 줄짜리 높이 (두 줄 글자 · 버튼 하나 크기)', !!box && box.height <= 64, String(box?.height))
  ok('360px 옆으로 안 밀림 (내 정보)', await noSide(w))
  ok('공고로 가는 주소 = 이 공고 ?acct=1', (await w.locator('[data-profile-return-go]').getAttribute('href')) === `/jobs/${J}?acct=1`)
  await w.waitForTimeout(400)
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/505-profile-return.png` }).catch(() => {})

  // × 로 닫힘
  await w.locator('[data-profile-return-close]').click()
  ok('× 누르면 닫힘', (await pill(w).count()) === 0)

  // 다시 열면(아직 ?from) 다시 보임 → 눌러서 공고로
  await w.goto(`${D}/me/profile?from=${J}`, { waitUntil: 'networkidle' })
  ok('계좌가 있으면 열 때 바로 보임', (await pill(w).count()) === 1)
  await w.locator('[data-profile-return-go]').click()
  await w.waitForURL(new RegExp(`/jobs/${J}\\?acct=1`), { timeout: 10000 }).catch(() => {})
  await done(w).waitFor({ timeout: 10000 }).catch(() => {})
  const t2 = one(await done(w).innerText().catch(() => ''))
  ok("공고: '✓ 급여 계좌 등록됨 · 급여는 이 계좌로 받아요'", t2 === '✓ 급여 계좌 등록됨 · 급여는 이 계좌로 받아요', t2)
  ok('공고: 계좌 안내는 사라짐', (await nudge(w).count()) === 0)
  ok('공고 등록됨 줄 0.25초 톡', await done(w).evaluate((el) => { const s = getComputedStyle(el); return /pop/.test(s.animationName) && s.animationDuration === '0.25s' }).catch(() => false))
  ok('등록됨 줄 한 줄 (360px)', await done(w).evaluate((el) => el.getBoundingClientRect().height <= 48).catch(() => false))
  ok('360px 옆으로 안 밀림 (공고)', await noSide(w))
  ok('공고로 가면 위 등록 끝 줄은 없음', (await pill(w).count()) === 0)
  if (SHOTS) await done(w).evaluate((el) => el.scrollIntoView({ block: 'center' })).catch(() => {})
  await w.waitForTimeout(400)
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/505-job-account-done.png` }).catch(() => {})
  await w.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
  ok('?acct 없이 열면 등록됨 줄 없음 (예전 그대로)', (await done(w).count()) === 0 && (await nudge(w).count()) === 0)
  await w.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
  ok('?from 없이 내 정보: 등록 끝 줄 없음 (예전 그대로)', (await pill(w).count()) === 0)

  // ── 2. 자료 분리 점검 26: 남의 공고·지원 안 한 공고·취소한 지원·이상한 값 ──
  for (const [label, from] of [
    ['남의 회사 공고 (다른 근무자만 지원)', J2],
    ['취소한 지원', J3],
    ['없는 공고 번호', id('cccccccc', 99)],
    ['번호 모양이 아닌 값', "x' or 1=1"],
  ]) {
    await w.goto(`${D}/me/profile?from=${encodeURIComponent(from)}`, { waitUntil: 'networkidle' })
    const body = await w.locator('body').innerText().catch(() => '')
    ok(`?from=${label}: 등록 끝 줄 없음 · 공고 이름 안 보임`, (await pill(w).count()) === 0 && !body.includes('남의회사 비밀행사505') && !body.includes('취소한행사505'))
  }
  await w.goto(`${D}/jobs/${J2}?acct=1`, { waitUntil: 'networkidle' })
  ok('지원 안 한 공고 ?acct=1: 등록됨 줄 없음', (await done(w).count()) === 0)
  await w.goto(`${D}/jobs/${J3}?acct=1`, { waitUntil: 'networkidle' })
  ok('취소한 공고 ?acct=1: 등록됨 줄 없음', (await done(w).count()) === 0)

  // 다른 근무자 (계좌 없음): ?acct=1 이어도 그대로 '등록해 주세요' · 남(W)의 공고 번호 from → 없음
  await as(ctx, APPLICANT)
  await w.goto(`${D}/jobs/${J}?acct=1`, { waitUntil: 'networkidle' })
  ok('계좌 없는 다른 근무자 ?acct=1: 등록됨 줄 없음 · 안내 그대로', (await done(w).count()) === 0 && (await nudge(w).count()) === 1 && one(await nudge(w).innerText().catch(() => '')).includes('확정되면 바로 필요해요'))
  // (진짜 암호문 모양이어야 내 정보 화면이 열림 — 위에서 화면으로 저장한 W의 값을 그대로)
  const [wNow] = await rest(`users?id=eq.${W}`)
  await rest(`users?id=eq.${APPLICANT}`, 'PATCH', { bank_name: wNow.bank_name, bank_account_enc: wNow.bank_account_enc })
  await w.goto(`${D}/me/profile?from=${J3}`, { waitUntil: 'networkidle' })
  ok('다른 근무자: 남(W)이 취소한 공고 from → 없음', (await pill(w).count()) === 0)
  await w.goto(`${D}/me/profile?from=${J2}`, { waitUntil: 'networkidle' })
  ok('다른 근무자 자기 공고 from → 자기 공고 이름 (대조)', one(await pill(w).innerText().catch(() => '')).includes('남의회사 비밀행사505'))
  // 로그인 안 함
  await as(ctx, null)
  const r = await w.goto(`${D}/jobs/${J}?acct=1`, { waitUntil: 'networkidle' })
  ok('로그인 안 함 ?acct=1: 등록됨 줄 없음', (r?.status() ?? 0) < 500 && (await done(w).count()) === 0)
  await ctx.close()

  // ── 3. 움직임 줄이기: 내려옴·톡 없이 바로 ──
  const rctx = await mkCtx({ reduce: true })
  await as(rctx, W)
  const rp = await page(rctx)
  await rp.goto(`${D}/me/profile?from=${J}`, { waitUntil: 'networkidle' })
  ok('움직임 줄이기: 등록 끝 줄 내려옴 없음', await pill(rp).evaluate((el) => getComputedStyle(el).animationName === 'none').catch(() => false))
  await rp.goto(`${D}/jobs/${J}?acct=1`, { waitUntil: 'networkidle' })
  ok('움직임 줄이기: 등록됨 줄 톡 없음', await done(rp).evaluate((el) => getComputedStyle(el).animationName === 'none').catch(() => false))
  await rctx.close()

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => {
  console.error(e)
  process.exit(1)
})
