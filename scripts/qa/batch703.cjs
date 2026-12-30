// 기능 · 지원하기 전에 '지원하면 보통 n시간 안에 알려 줘요' (공고 화면 지원 칸 · 그 회사 답 시간 중간값 하나만 · 3건 안 되면 없음)
//   첫 근무 시작까지 남은 시간이 보통 답 시간보다 짧으면 주황 줄 + '시작까지 n 남았어요 · 급하면 문의하기 ›' (지원은 막지 않음)
//   이미 지원한 사람(기존 '이 회사는 보통 … 안에 답해요' 그대로) · 기록 2건뿐인 회사 · 그 회사 관리자 · 비회원에게는 없음
// 디자인 · /me 이번 주 칸: 오늘 근무를 시작하고 아직 종료 전이면 오늘 칸 첫 점이 초록 + 퍼지는 링 (움직임 줄이기면 링 멈춤) · 읽어 주기 '지금 근무 중' · 종료하면 사라짐
// ✏️ 정기 개선 2026-12-30 22:35 새 파일
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x7030000 + n).toString(16).padStart(12, '0')}`
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const C2 = id('99999999', 1), C3 = id('99999999', 2)
const N = id('aaaaaaaa', 1)
const [P, L, X] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kst = (ms = 0) => new Date(Date.now() + 9 * 3600e3 + ms).toISOString()
const today = kst().slice(0, 10)
const kday = (n) => kst(n * 864e5).slice(0, 10)
;(async () => {
  const at = new Date(Date.now() - 20 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const coName = { [C2]: '둘째703', [C3]: '셋째703' }
  const clean = async () => {
    for (const u of [P, L, X]) { await rest(`applications?user_id=eq.${u}`, 'DELETE'); await rest(`attendance?user_id=eq.${u}`, 'DELETE') }
    for (const co of [C2, C3]) { for (const j of (await rest(`jobs?company_id=eq.${co}`)) ?? []) await rest(`jobs?id=eq.${j.id}`, 'DELETE'); await rest(`company_members?company_id=eq.${co}`, 'DELETE'); await rest(`companies?id=eq.${co}`, 'DELETE') }
    for (const u of [P, L, X, N]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  for (const [k, co] of [C2, C3].entries()) await rest('companies', 'POST', { ...c1, id: co, company_name: coName[co], verified: true, seal_image: null, business_no: null, join_code: `ZZZZ703${k}`, created_at: at })
  for (const [u, n] of [[P, '칠공삼'], [L, '칠공삼엘'], [X, '칠공삼엑스']]) await rest('users', 'POST', { ...uw, id: u, name: n, phone: null, nickname: null, photo_at: new Date().toISOString(), careers: [], created_at: '2026-09-01T00:00:00Z' })
  await rest('users', 'POST', { ...ua, id: N, name: '관리703', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: N, role: 'admin', created_at: at })
  const job = async (n, co, title, s, e, extra = {}) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: s, end_date: e, start_time: '10:00:00', end_time: '18:00:00', day_times: null, lat: null, lng: null, gps_required: false, pay_day: null, required_docs: [], applications: [], attendance: [], audience: 'worker', pay_type: 'hourly', hourly_wage: 10700, created_at: at, ...extra })
    return jid
  }
  const app = async (n, jid, u, status, created, decided = null) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    await rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: jid, company_id: full.company_id, user_id: u, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: decided, held_at: null, created_at: created, job: full, user: { id: u, name: 'x', phone: '0' } })
  }
  // 회사별 답 시간: 둘째 — 2시간씩 3건 → '2시간' · 셋째 — 2건뿐 → 없음
  for (const [k, co] of [[0, C2], [1, C2], [2, C2], [3, C3], [4, C3]]) {
    const jid = await job(100 + k, co, `지난703 ${k}`, kday(-5), kday(-5), { status: 'closed' })
    const made = Date.now() - (6 + k) * 864e5
    await app(100 + k, jid, X, k % 2 ? 'rejected' : 'approved', new Date(made).toISOString(), new Date(made + 120 * 60e3).toISOString())
  }
  const JOK = await job(1, C2, '보통703', kday(3), kday(3))
  // 곧 시작 (45분 뒤 · 자정 넘으면 다음 날) — 보통 답 시간(2시간)보다 짧음 → 주황 줄
  let off = 45 * 60e3
  if (kst(off).slice(11, 16) >= '23:50') off = 75 * 60e3
  const soon = kst(off)
  const JSOON = await job(2, C2, '곧시작703', soon.slice(0, 10), soon.slice(0, 10), { start_time: `${soon.slice(11, 16)}:00`, end_time: '23:59:00' })
  const JFEW = await job(3, C3, '기록적음703', kday(3), kday(3))
  const JAPP = await job(4, C2, '지원함703', kday(4), kday(4))
  await app(1, JAPP, P, 'applied', new Date(Date.now() - 30 * 60e3).toISOString())
  // L: 오늘 근무 중 (확정 + 20분 전 시작 · 종료 전)
  const startH = Math.max(0, Number(kst().slice(11, 13)) - 2)
  const JLIVE = await job(5, C2, '근무중703', today, today, { start_time: `${String(startH).padStart(2, '0')}:00:00`, end_time: '23:59:00' })
  await app(2, JLIVE, L, 'approved', at, at)
  const [jl] = await rest(`jobs?id=eq.${JLIVE}`)
  const TID = id('dddddddd', 1)
  await rest('attendance', 'POST', { id: TID, job_id: JLIVE, user_id: L, company_id: C2, work_date: today, clock_in: new Date(Date.now() - 20 * 60e3).toISOString(), clock_out: null, adj_in: null, adj_out: null, sched_start: null, sched_end: null, paid: false, paid_at: null, note: null, created_at: at, job: jl })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { rm } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(rm ? { reducedMotion: 'reduce' } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const reply = (p) => p.evaluate(() => {
    const e = document.querySelector('[data-apply-reply]')
    if (!e) return null
    const u = e.querySelector('[data-apply-reply-urgent]'), a = e.querySelector('[data-apply-reply-ask]')
    return { kind: e.getAttribute('data-apply-reply'), text: e.textContent.replace(/\s+/g, ' ').trim(), urgent: u ? u.textContent.replace(/\s+/g, ' ').trim() : null, href: a ? a.getAttribute('href') : null, anim: getComputedStyle(e).animationName }
  })
  const clip = async (p, sel, name, pad = 70) => {
    const el = p.locator(sel).first()
    await el.scrollIntoViewIfNeeded()
    await p.waitForTimeout(400)
    const bx = await el.boundingBox()
    if (SHOTS && bx) await p.screenshot({ path: `${SHOTS}/${name}`, clip: { x: 0, y: Math.max(0, bx.y - pad), width: 360, height: Math.min(740, bx.height + pad * 2) } })
  }
  try {
    // 1) 보통 답 시간 줄
    {
      const { ctx, p } = await mk(P)
      await p.goto(`${D}/jobs/${JOK}`, { waitUntil: 'networkidle' })
      const r = await reply(p)
      ok('지원 전 · 보통 답 시간 줄 보임', !!r && r.kind === 'ok', JSON.stringify(r))
      ok("문구 '지원하면 보통 2시간 안에 알려 줘요'", !!r && /지원하면 보통 2시간 안에 알려 줘요/.test(r.text), r?.text)
      ok('여유 있으면 주황 줄·문의 링크 없음', !!r && r.urgent == null && r.href == null)
      ok('톡 움직임 (pop)', !!r && /pop/.test(r.anim), r?.anim)
      const vis = await p.locator('[data-apply-reply]').isVisible()
      ok('지원 칸에서 보임', vis)
      ok('360px 옆으로 안 넘침 (보통)', await noSide(p))
      await clip(p, '[data-apply-reply]', '703-apply-ok.png')
      await ctx.close()
    }
    // 2) 곧 시작 → 주황 줄
    {
      const { ctx, p } = await mk(P)
      await p.goto(`${D}/jobs/${JSOON}`, { waitUntil: 'networkidle' })
      const r = await reply(p)
      ok('시작이 답 시간보다 빠르면 주황 줄', !!r && r.kind === 'urgent', JSON.stringify(r))
      ok("'시작까지 n 남았어요'", !!r && /시작까지 .+ 남았어요/.test(r.urgent ?? ''), r?.urgent)
      ok("'급하면 문의하기' → 이 공고 문의", !!r && r.href === `/me/chat?job=${JSOON}`, r?.href)
      ok('360px 옆으로 안 넘침 (주황)', await noSide(p))
      await clip(p, '[data-apply-reply]', '703-apply-urgent.png')
      await p.locator('[data-apply-reply-ask]').scrollIntoViewIfNeeded()
      await Promise.all([p.waitForURL(/\/me\/chat\?/, { timeout: 15000 }).catch(() => null), p.locator('[data-apply-reply-ask]').click()])
      ok('문의하기 누르면 문의 화면으로', /\/me\/chat\?job=/.test(p.url()), p.url().replace(D, ''))
      await ctx.close()
    }
    // 3) 기록 2건 회사 · 4) 이미 지원 · 5) 그 회사 관리자 · 6) 비회원 → 줄 없음
    {
      const { ctx, p } = await mk(P)
      await p.goto(`${D}/jobs/${JFEW}`, { waitUntil: 'networkidle' })
      ok('기록 2건뿐인 회사는 줄 없음', (await reply(p)) == null)
      await p.goto(`${D}/jobs/${JAPP}`, { waitUntil: 'networkidle' })
      ok('이미 지원한 공고는 새 줄 없음', (await reply(p)) == null)
      ok("이미 지원 · 기존 '보통 … 안에 답해요' 줄은 그대로", (await p.locator('[data-reply-time]').count()) > 0)
      await ctx.close()
    }
    {
      const { ctx, p } = await mk(N)
      await p.goto(`${D}/jobs/${JOK}`, { waitUntil: 'networkidle' })
      ok('그 회사 관리자에게는 줄 없음', (await reply(p)) == null, p.url().replace(D, ''))
      await ctx.close()
    }
    {
      const { ctx, p } = await mk(null)
      await p.goto(`${D}/jobs/${JOK}`, { waitUntil: 'networkidle' })
      ok('비회원에게는 줄 없음', (await reply(p)) == null)
      await ctx.close()
    }
    // 7) /me 이번 주 오늘 칸 — 근무 중 초록 점
    const live = (p) => p.evaluate(() => {
      const e = document.querySelector('[data-week-live]')
      const cells = [...document.querySelectorAll('ol a[aria-label]')]
      const todayLabel = cells[0]?.getAttribute('aria-label') ?? ''
      if (!e) return { has: false, todayLabel }
      const a = e.closest('a')
      const ring = e.firstElementChild
      return { has: true, label: a?.getAttribute('aria-label') ?? '', ring: ring ? getComputedStyle(ring).animationName : '', w: e.getBoundingClientRect().width, todayLabel }
    })
    {
      const { ctx, p } = await mk(L)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const r = await live(p)
      ok('근무 중 · 오늘 칸 초록 점', r.has, JSON.stringify(r))
      ok("읽어 주기 '지금 근무 중'", r.has && /지금 근무 중/.test(r.label), r.label)
      ok('퍼지는 링 움직임 (ping)', r.has && /ping/.test(r.ring), r.ring)
      ok('점 크기 그대로 (6px)', r.has && Math.abs(r.w - 6) < 1, String(r.w))
      ok('360px 옆으로 안 넘침 (/me)', await noSide(p))
      if (r.has) await clip(p, '[data-week-live]', '703-week-live.png', 60)
      await ctx.close()
    }
    {
      const { ctx, p } = await mk(L, { rm: true })
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const r = await live(p)
      ok('움직임 줄이기 · 초록 점은 보이고 링은 멈춤', r.has && r.ring === 'none', JSON.stringify(r))
      await ctx.close()
    }
    await rest(`attendance?id=eq.${TID}`, 'PATCH', { clock_out: new Date(Date.now() - 60e3).toISOString() })
    {
      const { ctx, p } = await mk(L)
      await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
      const r = await live(p)
      ok('종료하면 초록 점 사라짐', !r.has, JSON.stringify(r))
      ok("종료하면 '지금 근무 중' 없음", !/지금 근무 중/.test(r.todayLabel), r.todayLabel)
      await ctx.close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } finally {
    await b.close()
    await clean()
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
