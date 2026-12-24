// 묶음 632 (정기 개선 2026-12-24 04:35 UTC · 12/24 13:35 KST)
// 기능 · 역할 제안: 끝난 공고(마지막 날이 어제 이전)의 제안은 근무자 '내 근무' 카드 · 홈 인사 줄 '역할 제안 n건'에서 뺌
//   서버 '이 역할로 바꾸기'(takeRoleOffer)가 이미 막던 것과 같은 기준 — 예전엔 카드가 보여도 누르면 '이제 모집하지 않아요'만 나왔어요
//   답 기한 칩: 제안 14일 뒤와 그 공고 마지막 날 중 이른 날 ('M/D까지 답하기' · 공고 마지막 날이면 풀이 글도 그 말로)
//   관리자 지원자 탭 '답 기다림' 칩도 끝난 공고는 안 셈 (예전 그대로인지 확인)
// 자료 분리: 다른 근무자가 남의 제안으로 바꾸기·괜찮아요 위조 → 막힘 · 끝난 공고로 바꾸기 → 막힘 (지원서 그대로) · 다른 회사 대표는 지원자 탭 못 봄
// 확인용: 진짜 제안에 '괜찮아요' → 카드·인사 줄 숫자가 줄어듦
// 디자인: 360px 옆으로 안 밀림 · 움직임 줄이기면 칩 움직임 없음
// node scripts/qa/batch632.cjs <default 앱> <default 가짜> <shots>
// (도움 줄 4개는 다른 묶음과 같음)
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x6320000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const [P1, P2] = [1, 2].map((n) => id('bbbbbbbb', n))
// JS 설치(어제~모레 · 내 지원) · JO 운영(어제 하루 · 끝남 · 상태는 아직 모집 중) · JP 주차(오늘~내일) · JK 안내(내일~20일 뒤)
const [JS, JO, JP, JK] = [1, 2, 3, 4].map((n) => id('cccccccc', n))
const EVENT = '겨울 축제632'
const OFFER = '🔁 역할 제안'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kdateOf = (ms) => new Date(ms + 9 * 3600e3).toISOString().slice(0, 10)
const md = (d) => `${+d.slice(5, 7)}/${+d.slice(8, 10)}`
const role = (r) => [{ label: '역할', value: r }]
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString()

// 서버 함수 id (빌드 결과에서 파일·이름으로 찾음) · 화면 안에서 직접 부름 (보안 쿠키가 실리게)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => {
  const k = Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
  if (!k) throw new Error(`서버 함수 못 찾음: ${file}.${name}`)
  return k
}
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      const text = await r.text()
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text }
    },
    { id: idOf(file, name), args },
  )
const said = (r, msg) => r.text.includes(msg) || r.redirect.includes(msg)

;(async () => {
  const at = new Date(Date.now() - 20 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [JS, JO, JP, JK]
  const apps = {}
  const msgIds = []

  // ── 준비: 보통 관리자 N (C1) · 다른 회사 대표 O (C3) · 지원자 2명
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사632', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자632', phone: '01063200001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표632', phone: '01063200002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [u, nm, ph] of [[P1, '지원자632가', '01063200010'], [P2, '지원자632나', '01063200011']])
    await rest('users', 'POST', { ...ub, id: u, name: nm, phone: ph, nickname: null, photo_at: '2026-10-01T00:00:00Z', bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const mkJob = (jid, o) =>
    rest('jobs', 'POST', {
      ...jb, id: jid, company_id: C1, company: { company_name: c1.company_name }, created_by: N, event_name: EVENT, title: `${EVENT} 스태프`,
      status: 'open', pay_type: 'hourly', daily_wage: null, hourly_wage: 11000, headcount: 5, hidden_fields: [], required_docs: [], auto_approve: false,
      applications: [], attendance: [], created_at: at, gps_required: false, audience: 'worker', ...o,
    })
  await mkJob(JS, { conditions: role('설치'), start_date: kday(-1), end_date: kday(2), start_time: '08:00:00', end_time: '12:00:00' })
  await mkJob(JO, { conditions: role('운영'), start_date: kday(-1), end_date: kday(-1), start_time: '12:00:00', end_time: '20:00:00', hourly_wage: 12000 })
  await mkJob(JP, { conditions: role('주차'), start_date: kday(0), end_date: kday(1), start_time: '07:00:00', end_time: '10:00:00' })
  await mkJob(JK, { conditions: role('안내'), start_date: kday(1), end_date: kday(20), start_time: '13:00:00', end_time: '18:00:00' })
  const full = {}
  for (const j of jobs) full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  let an = 0
  for (const uid of [P1, P2]) {
    const { attendance: _x, ratings: _y, ...ur } = (await rest(`users?id=eq.${uid}`))[0]
    const aid = id('eeeeeeee', ++an)
    apps[uid] = aid
    await rest('applications', 'POST', { id: aid, company_id: C1, job_id: JS, user_id: uid, status: 'applied', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: null, created_at: at, job: full[JS], user: ur })
  }
  let mn = 0
  const offerAt = { [JO]: ago(30), [JP]: ago(2), [JK]: ago(1) }
  for (const [job, r] of [[JO, '운영'], [JP, '주차'], [JK, '안내']]) {
    const mid = 6320000 + ++mn
    msgIds.push(mid)
    await rest('messages', 'POST', { id: mid, thread_user_id: P1, sender_id: N, from_admin: true, company_id: C1, job_id: job, body: `${OFFER}\n‘설치’ 대신 ‘${r}’ 역할은 어떠세요?`, read_at: null, created_at: offerAt[job] })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion, width = 360, height = 740 } = {}) => {
    const ctx = await b.newContext({ ...(width < 800 ? devices['Galaxy S9+'] : {}), viewport: { width, height }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = (p, name, sel) => (SHOTS ? (sel ? p.locator(sel).first().screenshot({ path: `${SHOTS}/${name}.png` }) : p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false })).catch(() => {}) : null)
  const list = (loc, a) => loc.evaluateAll((els, a) => els.map((e) => e.getAttribute(a)), a).catch(() => [])
  const appRow = async (aid) => (await rest(`applications?id=eq.${aid}`))?.[0]
  const helloRole = async (p) => one(await p.locator('[data-hello-part="role"]').innerText().catch(() => '')).replace(/^·\s*/, '')

  try {
    // ── 1. P1 '내 근무': 끝난 운영 제안은 카드 없음 · 주차·안내만
    const w1 = await mk(P1)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    await w1.locator('[data-role-offer-card]').waitFor({ timeout: 15000 }).catch(() => {})
    const items = (await list(w1.locator('[data-role-offer-item]'), 'data-role-offer-item')).sort().join(',')
    ok("P1 내 근무: 끝난 '운영' 제안은 안 보임 · '안내'·'주차'만", items === '안내,주차', items)

    // 주차: 공고가 내일 끝나 → 기한 = 공고 마지막 날 (14일보다 이름) · 2일 안이라 주황
    const ip = w1.locator('[data-role-offer-item="주차"]')
    const dP = one(await ip.locator('[data-role-diff-due]').first().innerText().catch(() => ''))
    ok(`주차: '${md(kday(1))}까지 답하기' (공고 마지막 날)`, dP === `${md(kday(1))}까지 답하기`, dP)
    ok('주차: 기한이 가까워 주황 칩', (await ip.locator('[data-role-diff-due="soon"]').count()) === 1)
    const tP = await ip.locator('[data-role-diff-due]').first().getAttribute('title').catch(() => '')
    ok("주차: 풀이 글 '이 공고가 끝나는 날이에요 · …'", (tP ?? '').startsWith('이 공고가 끝나는 날이에요'), tP)
    // 안내: 공고가 20일 뒤에 끝나 → 기한 = 제안 14일 뒤 (예전 그대로)
    const ik = w1.locator('[data-role-offer-item="안내"]')
    const dueK = md(kdateOf(Date.parse(offerAt[JK]) + 14 * 864e5))
    const dK = one(await ik.locator('[data-role-diff-due]').first().innerText().catch(() => ''))
    ok(`안내: '${dueK}까지 답하기' (제안 14일 뒤 · 예전 그대로)`, dK === `${dueK}까지 답하기` && (await ik.locator('[data-role-diff-due="ok"]').count()) === 1, dK)
    const tK = await ik.locator('[data-role-diff-due]').first().getAttribute('title').catch(() => '')
    ok("안내: 풀이 글 '이 날이 지나면 제안이 사라져요' (예전 그대로)", tK === '이 날이 지나면 제안이 사라져요', tK)
    ok('360px 옆으로 안 밀림 (내 근무)', await noSide(w1))
    const fit = await w1.locator('[data-role-offer-card]').evaluate((e) => { const r = e.getBoundingClientRect(); return [...e.querySelectorAll('[data-role-diff] > span')].every((c) => c.getBoundingClientRect().right <= r.right + 0.5) }).catch(() => false)
    ok('칩이 카드 밖으로 안 나감 (360px)', fit)
    await w1.locator('[data-role-offer-card]').scrollIntoViewIfNeeded().catch(() => {})
    await w1.waitForTimeout(350)
    await shot(w1, '632-1-offer-card', '[data-role-offer-card]')

    // ── 2. P1 홈 인사 줄: '역할 제안 2건' (끝난 운영 빼고)
    await w1.goto(`${D}/`, { waitUntil: 'networkidle' })
    const h1 = await helloRole(w1)
    ok("P1 홈: 인사 줄 '역할 제안 2건' (끝난 공고 제안은 안 셈)", h1 === '역할 제안 2건', h1)
    ok('360px 옆으로 안 밀림 (홈)', await noSide(w1))

    // ── 3. 끝난 공고로 바꾸기 → 서버가 막음 (지원서 그대로)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const t0 = await call(w1, 'roles', 'takeRoleOffer', [JO])
    ok("끝난 '운영' 공고로 바꾸기 → 막힘 ('이제 모집하지 않아요')", said(t0, '그 역할 공고는 이제 모집하지 않아요'), t0.redirect)
    ok('막힌 뒤 P1 지원서 그대로 (설치)', (await appRow(apps[P1]))?.job_id === JS)

    // ── 4. 자료 분리: P2가 P1에게 온 제안으로 바꾸기·괜찮아요 위조 → 막힘
    const w2 = await mk(P2)
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('P2 내 근무: 제안 카드 없음 (남에게 온 제안)', (await w2.locator('[data-role-offer-card]').count()) === 0)
    const f1 = await call(w2, 'roles', 'takeRoleOffer', [JP])
    ok('P2가 P1의 주차 제안으로 바꾸기 위조 → 막힘', said(f1, '답할 역할 제안이 없어요'), f1.redirect)
    const f2 = await call(w2, 'roles', 'passRoleOffer', [JK])
    ok('P2가 P1의 안내 제안에 괜찮아요 위조 → 막힘', said(f2, '답할 역할 제안이 없어요'), f2.redirect)
    ok('위조 뒤 P2 지원서 그대로 · P1 제안에 남의 답 없음', (await appRow(apps[P2]))?.job_id === JS && !((await rest('messages')) ?? []).some((m) => m.thread_user_id === P1 && !m.from_admin))
    await w2.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok('P2 홈: 역할 제안 줄 없음', (await w2.locator('[data-hello-part="role"]').count()) === 0)

    // ── 5. 관리자 지원자 탭: P1 '답 기다림' 칩에 끝난 운영 없음 · 다른 회사 대표는 못 봄
    const ad = await mk(N)
    await ad.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    const c1c = ad.locator(`#app-${apps[P1]}`)
    await c1c.waitFor({ timeout: 15000 }).catch(() => {})
    const waitRoles = (await list(c1c.locator('[data-role-sent-wait]'), 'data-role-sent-wait')).join(',').split(',').filter(Boolean).sort().join(',')
    ok("관리자: P1 '답 기다림'은 안내·주차만 (끝난 운영 없음)", waitRoles === '안내,주차', waitRoles)
    const ot = await mk(O)
    const res = await ot.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    ok('다른 회사 대표: 지원자 탭 안 보임 (칩 없음)', (await ot.locator('[data-role-sent]').count()) === 0 && (await ot.locator(`#app-${apps[P1]}`).count()) === 0, `${res?.status()}`)

    // ── 6. 확인용: P1이 안내 제안에 '괜찮아요' → 카드 주차만 · 인사 줄 1건
    const p0 = await call(w1, 'roles', 'passRoleOffer', [JK])
    ok("P1 진짜 제안에 '괜찮아요' → 됨", said(p0, '괜찮다고 알렸어요'), p0.redirect)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const items2 = (await list(w1.locator('[data-role-offer-item]'), 'data-role-offer-item')).join(',')
    ok("괜찮아요 뒤 카드: '주차'만", items2 === '주차', items2)
    await w1.goto(`${D}/`, { waitUntil: 'networkidle' })
    const h2 = await helloRole(w1)
    ok("괜찮아요 뒤 홈: '역할 제안 1건'", h2 === '역할 제안 1건', h2)

    // ── 7. 움직임 줄이기: 칩 움직임 없음
    const wr = await mk(P1, { reducedMotion: 'reduce' })
    await wr.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const an2 = await wr.locator('[data-role-diff-due]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')
    ok('움직임 줄이기: 기한 칩 움직임 없음', an2 === 'none', an2)

    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
    await b.close()
  } catch (e) {
    fails++
    console.log('FAIL  예외', e && e.message)
    await b.close().catch(() => {})
  } finally {
    // ── 정리 ──
    for (const m of await rest('messages').catch(() => []) ?? []) if ([P1, P2].includes(m.thread_user_id)) await rest(`messages?id=eq.${m.id}`, 'DELETE').catch(() => {})
    for (const x of msgIds) await rest(`messages?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [P1, P2]) await rest(`applications?id=eq.${apps[u]}`, 'DELETE').catch(() => {})
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O, P1, P2]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`audit_logs?company_id=eq.${C3}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
