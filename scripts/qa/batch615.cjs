// 묶음 615 (정기 개선 2026-12-21 16:35 KST)
// 기능 · 후기 남긴 뒤 '다음 후기도 남겨 볼까요? · n건' — 아직 후기를 안 쓴, 일을 마친 다른 공고 (여러 회사 · 최근 근무 순 · 3개 + '외 n건')
//   - 내 출퇴근 기록만 · 출근·퇴근 둘 다 찍힌 공고만 (퇴근 전 공고·이미 후기 쓴 공고·지금 공고는 뺌)
//   - 회사는 첫 글자 표시 + 부르는 이름 · 줄을 누르면 그 공고 후기 쓰기로
// 디자인 · 후기 칸 글자 수 줄 ('5자 이상 써 주세요' → 'n자만 더 써 주세요' 주황 → '✓ 남길 수 있어요' 초록 톡 0.25초 · 'n/500')
//   - 서버 규칙(5~500자)은 그대로 — 4자로 보내면 예전처럼 막힘
//   - 머리 회사 줄은 부르는 이름만 크게 (법인 표시는 1px 안쪽 · 글은 그대로 '테주식회사 테스트')
//   - 움직임 줄이기면 톡·올라옴 없음 · 360px 옆으로 안 밀림
// 회사별 자료 분리: 다른 근무자·관리자에겐 남의 '다음 후기' 없음 · 일 안 한 공고는 막힘 (그대로)
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch615.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6150000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const P1 = id('bbbbbbbb', 1), P2 = id('bbbbbbbb', 2)
const PS = [P1, P2]
const NAME = { [P1]: '후기쓴615', [P2]: '다른615' }
const [JA, JB, JC, JD, JE, JG, JH, JX] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('cccccccc', n))
const TITLE = { [JA]: '첫 행사615', [JB]: '어제 행사615', [JC]: '남의회사 행사615', [JD]: '이미 쓴 행사615', [JE]: '퇴근 전 행사615', [JG]: '나흘 전 행사615', [JH]: '닷새 전 행사615', [JX]: '다른 사람 행사615' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const wd = (d) => '일월화수목금토'[new Date(`${d}T12:00:00+09:00`).getUTCDay()]
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)

;(async () => {
  for (;;) { const m = kmin(); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const at = new Date(Date.now() - 6 * 864e5).toISOString()
  const DAY = { [JA]: kday(-2), [JB]: kday(-1), [JC]: kday(-3), [JD]: kday(-1), [JE]: kday(0), [JG]: kday(-4), [JH]: kday(-5), [JX]: kday(-1) }
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const apps = [], jobs = [], reviews = []

  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사615', verified: true, seal_image: null, join_code: null, created_at: at })
  for (const [n, uid] of PS.entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010615001${String(n).padStart(2, '0')}`, nickname: null, photo_at: null, bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })
  const coName = { [C1]: c1.company_name, [C3]: '남의회사615' }
  const coOf = { [JA]: C1, [JB]: C1, [JC]: C3, [JD]: C1, [JE]: C1, [JG]: C1, [JH]: C1, [JX]: C1 }
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300 }
  for (const jid of [JA, JB, JC, JD, JE, JG, JH, JX]) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: coOf[jid], company: { company_name: coName[coOf[jid]] }, title: TITLE[jid], created_by: A, status: jid === JE ? 'open' : 'closed', start_date: DAY[jid], end_date: DAY[jid], start_time: '10:00:00', end_time: '18:00:00' })
    jobs.push(jid)
  }
  const fullJob = {}
  for (const j of jobs) fullJob[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0, tn = 0
  const pairs = [[P1, JA], [P1, JB], [P1, JC], [P1, JD], [P1, JE], [P1, JG], [P1, JH], [P2, JX]]
  for (const [uid, job] of pairs) {
    const aid = id('eeeeeeee', ++an)
    await rest('applications', 'POST', { id: aid, company_id: coOf[job], job_id: job, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: fullJob[job], user: { id: uid, name: NAME[uid], phone: '0106150000', photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } })
    apps.push(aid)
    const d = DAY[job]
    const live = job === JE
    await rest('attendance', 'POST', {
      id: id('dddddddd', ++tn), company_id: coOf[job], job_id: job, user_id: uid, work_date: d, clock_in: live ? new Date(Date.now() - 60e3).toISOString() : kst(d, '10:00'), clock_out: live ? null : kst(d, '18:00'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
      confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      job: fullJob[job],
    })
  }
  // 이미 쓴 후기 (JD)
  await rest('company_reviews', 'POST', { company_id: C1, job_id: JD, author_id: P1, rating: 4, body: '이미 남긴 후기예요615', hidden_at: null, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const R = (jid) => `${D}/me/review/${jid}`
  const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
  const lenState = async (p) => ({
    v: await p.locator('[data-review-len]').getAttribute('data-review-len').catch(() => null),
    text: one(await p.locator('[data-review-len]').innerText().catch(() => '')),
  })
  const typeBody = async (p, t) => {
    const ta = p.locator('#review-body')
    await ta.fill('')
    await ta.pressSequentially(t, { delay: 20 })
  }
  const submit = async (p) => {
    await p.locator('[data-review-form] [role=radio]').nth(4).click()
    await p.locator('[data-review-form] button[type=submit]').click()
  }
  const savedBy = async (jid, uid) => { for (let i = 0; i < 40; i++) { const rv = (await rest(`company_reviews?job_id=eq.${jid}&author_id=eq.${uid}`)) ?? []; if (rv.length) return rv[0]; await wait(250) } return null }

  try {
    // ── 1. 자료 분리 · 그대로 확인 ──
    const q = await mk(P2)
    await q.goto(R(JA), { waitUntil: 'networkidle' }).catch(() => {})
    ok('다른 근무자(JA에서 일 안 함): 예전처럼 막힘 · 쓰기 칸·다음 후기 없음', (await q.locator('[data-review-blocked]').count()) === 1 && (await q.locator('[data-review-form]').count()) === 0 && (await q.locator('[data-review-next]').count()) === 0)
    await q.goto(R(JX), { waitUntil: 'networkidle' }).catch(() => {})
    await typeBody(q, '다른 사람 후기예요 좋아요')
    await submit(q)
    await q.locator('[data-review-form] [role=status]').waitFor({ timeout: 15000 }).catch(() => {})
    const qr = await savedBy(JX, P2)
    if (qr) reviews.push(qr.id)
    const qBody = one(await q.locator('body').innerText().catch(() => ''))
    ok("대조: P2는 자기 공고(JX) 후기를 남김 · 다른 공고가 없으니 '다음 후기' 없음 · P1 공고 이름 없음", !!qr && (await q.locator('[data-review-next]').count()) === 0 && !/첫 행사615|어제 행사615|남의회사 행사615|나흘 전|닷새 전/.test(qBody), JSON.stringify({ saved: !!qr }))
    await q.context().close()
    const x = await mk(A)
    await x.goto(R(JA), { waitUntil: 'networkidle' }).catch(() => {})
    const xBody = one(await x.locator('body').innerText().catch(() => ''))
    ok('관리자 계정: 예전 안내 그대로 · 쓰기 칸·다음 후기 없음', xBody.includes('회사 관리자·외주 업체 계정은 후기를 쓸 수 없어요') && (await x.locator('[data-review-next]').count()) === 0 && (await x.locator('[data-review-form]').count()) === 0)
    await x.context().close()

    // ── 2. 본인 · 머리 회사 줄 ──
    const p = await mk(P1)
    await p.goto(R(JA), { waitUntil: 'networkidle' })
    const co = p.locator('[data-review-company]')
    await co.waitFor({ timeout: 15000 }).catch(() => {})
    const coInfo = await co.evaluate((el) => ({
      text: (el.textContent ?? '').replace(/\s+/g, ' ').trim(),
      h: Math.round(el.getBoundingClientRect().height),
      core: el.querySelector('[data-company-label]')?.getAttribute('data-company-label') ?? null,
      legalW: Math.round(el.querySelector('[data-legal]')?.getBoundingClientRect().width ?? -1),
      mark: (el.querySelector('[data-company-mark]')?.textContent ?? '').trim(),
    })).catch(() => ({}))
    ok("머리 회사 줄: '테' 표시 + 부르는 이름 '테스트' (법인 표시 1px 안쪽 · 글은 그대로 · 한 줄)", coInfo.text === '테주식회사 테스트' && coInfo.core === '테스트' && coInfo.legalW <= 1 && coInfo.mark === '테' && coInfo.h <= 24, JSON.stringify(coInfo))
    const markAnim = await anim(co.locator('[data-company-mark]'))
    ok('회사 표시 톡 (pop 0.25s)', markAnim === 'pop 0.25s', markAnim)

    // ── 3. 글자 수 줄 ──
    const l0 = await lenState(p)
    ok("처음: '5자 이상 써 주세요 · 0/500' (흐리게)", l0.v === 'empty' && l0.text === '5자 이상 써 주세요 0/500', JSON.stringify(l0))
    await typeBody(p, '좋아')
    const l1 = await lenState(p)
    const shortColor = await p.locator('[data-review-len] > span').first().evaluate((e) => getComputedStyle(e).color).catch(() => '')
    ok("2자: '3자만 더 써 주세요' 주황 · '2/500'", l1.v === 'short' && l1.text === '3자만 더 써 주세요 2/500' && /rgb|oklch|lab/.test(shortColor), JSON.stringify({ ...l1, shortColor }))
    // 4자로 보내면 서버가 예전처럼 막음 (보여 주기만 바뀜)
    await typeBody(p, '좋아요!')
    await submit(p)
    const err = p.locator('[data-review-form] [role=status]')
    await err.waitFor({ timeout: 15000 }).catch(() => {})
    ok("4자로 보내면 예전처럼 '후기는 5~500자로 써 주세요.' · 저장 안 됨 · 다음 후기 없음", one(await err.innerText().catch(() => '')).includes('후기는 5~500자로 써 주세요') && (await rest(`company_reviews?job_id=eq.${JA}&author_id=eq.${P1}`)).length === 0 && (await p.locator('[data-review-next]').count()) === 0)
    await typeBody(p, '좋아요!!')
    const l2 = await lenState(p)
    const okAnim = await anim(p.locator('[data-review-len] > span').first())
    ok("5자: '✓ 남길 수 있어요' 초록 · 톡 0.25s · '5/500'", l2.v === 'ok' && l2.text === '✓ 남길 수 있어요 5/500' && okAnim === 'pop 0.25s', JSON.stringify({ ...l2, okAnim }))
    // 한마디 칩을 눌러도 수가 따라옴
    await p.locator('[data-review-chips] button').first().click()
    const chipLen = (await p.locator('#review-body').inputValue()).trim().length
    const l3 = await lenState(p)
    ok('한마디 칩을 누르면 글자 수도 따라 바뀜', l3.v === 'ok' && l3.text.endsWith(`${chipLen}/500`), JSON.stringify({ ...l3, chipLen }))
    const lenGeo = await p.locator('[data-review-len]').evaluate((e) => { const r = e.getBoundingClientRect(); return { l: r.left, r: r.right, h: Math.round(r.height) } }).catch(() => ({}))
    ok('360px: 글자 수 줄은 한 줄 · 화면 안 · 옆으로 안 밀림', lenGeo.l >= 0 && lenGeo.r <= 360 && lenGeo.h <= 20 && (await noSide(p)), JSON.stringify(lenGeo))
    ok("남기기 전에는 '다음 후기' 없음", (await p.locator('[data-review-next]').count()) === 0)

    // ── 4. 남기면 '다음 후기' ──
    await submit(p)
    const nx = p.locator('[data-review-next]')
    await nx.waitFor({ timeout: 15000 }).catch(() => {})
    const saved = await savedBy(JA, P1)
    if (saved) reviews.push(saved.id)
    const rows = await p.locator('[data-review-next-row]').evaluateAll((els) => els.map((e) => ({ href: e.getAttribute('href'), text: (e.textContent ?? '').replace(/\s+/g, ' ').trim(), co: e.querySelector('[data-company-label]')?.getAttribute('data-company-label') ?? null })))
    const head = one(await nx.locator('p').first().innerText().catch(() => ''))
    ok("저장됨 · '다음 후기도 남겨 볼까요? · 4건'", !!saved && head === '다음 후기도 남겨 볼까요? · 4건', JSON.stringify({ saved: !!saved, head }))
    ok('최근 근무 순 3개: 어제(JB) → 사흘 전 남의 회사(JC) → 나흘 전(JG)', rows.length === 3 && rows[0]?.href === `/me/review/${JB}` && rows[1]?.href === `/me/review/${JC}` && rows[2]?.href === `/me/review/${JG}`, JSON.stringify(rows.map((r) => r.href)))
    ok("줄 내용: 회사 부르는 이름 · 'M/D(요일) 근무' 한 줄 + 공고 이름 · '후기 쓰기 ›'", rows[0]?.co === '테스트' && rows[0]?.text === `테주식회사 테스트· ${md(DAY[JB])}(${wd(DAY[JB])}) 근무${TITLE[JB]}후기 쓰기 ›` && rows[1]?.co === '남의회사615' && rows[1]?.text.includes(TITLE[JC]), JSON.stringify(rows.slice(0, 2)))
    const all = one(await nx.innerText().catch(() => ''))
    ok('뺀 것: 지금 공고(JA) · 이미 쓴(JD) · 퇴근 전(JE) · 다른 사람(JX)', !all.includes(TITLE[JA]) && !all.includes(TITLE[JD]) && !all.includes(TITLE[JE]) && !all.includes(TITLE[JX]), all)
    const more = p.locator('[data-review-next-more]')
    ok("'외 1건 · 지난 근무에서 보기 ›' → /me/history#review-todo", one(await more.innerText().catch(() => '')) === '외 1건 · 지난 근무에서 보기 ›' && (await more.getAttribute('href').catch(() => '')) === '/me/history#review-todo' /* ✏️ 정기 개선 2026-12-21 20:35: '후기 남길 근무' 줄로 (예전: '/me/history') */)
    const rowAnim = await anim(p.locator('[data-review-next] li').nth(1))
    const delay = await p.locator('[data-review-next] li').nth(1).evaluate((e) => getComputedStyle(e).animationDelay).catch(() => '')
    ok('줄이 차례로 올라옴 (rise 0.25s · 둘째 줄 0.06s 늦게)', rowAnim === 'rise 0.25s' && delay === '0.06s', `${rowAnim} ${delay}`)
    const geo = await nx.evaluate((e) => {
      const r = e.getBoundingClientRect()
      const rs = [...e.querySelectorAll('[data-review-next-row]')].map((x) => x.getBoundingClientRect())
      const top = [...e.querySelectorAll('[data-review-next-row] > span > span:first-child')].map((x) => Math.round(x.getBoundingClientRect().height))
      return { l: r.left, r: r.right, rows: rs.every((x) => x.left >= 0 && x.right <= 360 && x.height <= 70), top }
    }).catch(() => ({}))
    ok('360px: 상자·줄이 화면 안 · 줄은 두 줄(회사·날 한 줄) · 옆으로 안 밀림', geo.l >= 0 && geo.r <= 360 && geo.rows && geo.top?.length === 3 && geo.top.every((h) => h <= 18) && (await noSide(p)), JSON.stringify(geo))
    if (SHOTS) {
      await nx.scrollIntoViewIfNeeded().catch(() => {})
      await p.waitForTimeout(400)
      await p.screenshot({ path: path.join(SHOTS, 'batch615-next.png') }).catch(() => {})
    }
    // 줄을 누르면 그 공고 후기 쓰기
    await p.locator('[data-review-next-row]').nth(1).click()
    await p.waitForURL(`**/me/review/${JC}`, { timeout: 15000 }).catch(() => {})
    await p.locator('[data-review-form]').waitFor({ timeout: 15000 }).catch(() => {})
    ok('남의 회사 줄을 누르면 그 공고 후기 쓰기 (회사 줄 남의회사615)', new URL(p.url()).pathname === `/me/review/${JC}` && (await p.locator('[data-review-form]').count()) === 1 && one(await p.locator('[data-review-company]').innerText().catch(() => '')).includes('남의회사615'))
    // JC 남기면 JA는 이미 써서 빠지고 JB·JG·JH만
    await typeBody(p, '안내가 자세했어요 615')
    await submit(p)
    await p.locator('[data-review-next]').waitFor({ timeout: 15000 }).catch(() => {})
    const s2 = await savedBy(JC, P1)
    if (s2) reviews.push(s2.id)
    const rows2 = await p.locator('[data-review-next-row]').evaluateAll((els) => els.map((e) => e.getAttribute('href')))
    ok("이어서: 방금 쓴 JA·JC는 빠지고 JB·JG·JH · '3건' · '외' 줄 없음", !!s2 && rows2.join() === [JB, JG, JH].map((j) => `/me/review/${j}`).join() && one(await p.locator('[data-review-next] p').first().innerText().catch(() => '')) === '다음 후기도 남겨 볼까요? · 3건' && (await p.locator('[data-review-next-more]').count()) === 0, JSON.stringify(rows2))
    if (SHOTS) await p.locator('[data-review-form]').screenshot({ path: path.join(SHOTS, 'batch615-form.png') }).catch(() => {})
    await p.context().close()

    // ── 5. 움직임 줄이기 ──
    const r = await mk(P1, { reducedMotion: 'reduce' })
    await r.goto(R(JB), { waitUntil: 'networkidle' })
    await typeBody(r, '담당자가 친절했어요')
    const rOk = await anim(r.locator('[data-review-len] > span').first())
    await submit(r)
    await r.locator('[data-review-next]').waitFor({ timeout: 15000 }).catch(() => {})
    const s3 = await savedBy(JB, P1)
    if (s3) reviews.push(s3.id)
    const rRow = await anim(r.locator('[data-review-next] li').first())
    const rMark = await anim(r.locator('[data-review-company] [data-company-mark]'))
    ok('움직임 줄이기: 글자 수 톡·줄 올라옴·회사 표시 톡 없음', /^none /.test(rOk) && /^none /.test(rRow) && /^none /.test(rMark), `${rOk} | ${rRow} | ${rMark}`)
    await r.context().close()

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close().catch(() => {})
    for (const y of ((await rest('company_reviews')) ?? []).filter((v) => PS.includes(v.author_id))) await rest(`company_reviews?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const jid of jobs) for (const y of ((await rest(`attendance?job_id=eq.${jid}`)) ?? [])) await rest(`attendance?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of apps) await rest(`applications?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const u of PS) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('rate_events')) ?? []).filter((v) => PS.some((u) => String(v.bucket ?? '').includes(u)))) await rest(`rate_events?id=eq.${y.id}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails === 0 ? 'ALL PASSED' : `${fails} FAILED`)
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
