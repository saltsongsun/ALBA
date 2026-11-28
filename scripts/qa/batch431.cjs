// 묶음 431 (정기 개선 2026-11-29 02:36 KST)
// 기능 · 근무자 내 근무: 종료 시각이 지났는데 근무 중이고 담당자가 '🏁 근무 종료 확인'을 보냈으면
//   근무 종료 안내 상자에 '담당자가 근무 종료를 기다려요 · HH:MM' (이 공고 · 오늘 출근한 뒤에 온 것 · 가장 최근 것)
//   · 출근 전에 온 옛 안내 · 다른 회사 공고 안내는 안 셈 · 안내가 없으면 줄 없음
// 기능 · 관리자 홈 오늘 행사 카드: '✓ HH:MM 근무 종료 버튼 보냄 · 읽음 n/m' (받은 사람 중 읽은 사람 · 다 읽으면 초록)
// 디자인 · 두 줄 모두 0.25초 톡 (움직임 줄이기면 없음) · 360px 옆으로 안 밀림
// node scripts/qa/batch431.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', C2 = '99999999-0000-4000-8000-000000043102'
const J2 = 'cccccccc-0000-4000-8000-000000043102'
const HEAD = '🏁 근무 종료 확인'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(11, 16)
const msg = (over) => rest('messages', 'POST', { id: crypto.randomUUID(), thread_user_id: W, sender_id: A, from_admin: true, company_id: C1, job_id: J, read_at: null, ...over })

;(async () => {
  const kHM = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(11, 16)
  while (kHM() < '00:15') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0)
  // 오늘 00:00~00:01 근무 → 지금은 종료 시각이 지났는데 W는 근무 중 (출근은 10분 전으로)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: '00:01:00', status: 'open' })
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  const clockIn = new Date(Date.now() - 10 * 60e3).toISOString()
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { clock_in: clockIn, clock_out: null, adj_in: null, sched_start: null, sched_end: null })
  // 서명 대기 서류는 서명한 것으로 (근무 카드에 집중)
  await rest('signed_docs?status=eq.pending', 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const w = await mk(W)
  const box = () => w.locator('[data-end-over]').first()
  const asked = () => w.locator('[data-end-over] [data-out-asked]')

  // ── 1. 근무자: 안내가 없으면 줄 없음 ──
  await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
  ok('종료 시각 지남 상자가 보임 (준비)', (await box().count()) === 1, one(await box().innerText().catch(() => '')))
  ok("담당자 안내가 없으면 '기다려요' 줄 없음", (await asked().count()) === 0)

  // 출근 전에 온 옛 안내 (안 셈)
  await msg({ body: `${HEAD}\n옛 안내\n::b:clock-out::`, created_at: new Date(Date.now() - 60 * 60e3).toISOString() })
  // 다른 회사 공고로 온 안내 (안 셈 · 더 최근)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '남의회사431', seal_image: null, created_at: new Date().toISOString() })
  const [job] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _b, ...jl } = job
  await rest('jobs', 'POST', { ...jl, id: J2, company_id: C2, company: { company_name: '남의회사431' }, title: '남의행사431', created_at: new Date().toISOString() })
  await msg({ company_id: C2, job_id: J2, body: `${HEAD}\n남의 회사 안내\n::b:clock-out::`, created_at: new Date(Date.now() - 60e3).toISOString() })
  await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
  ok('출근 전 옛 안내 · 다른 회사 공고 안내는 안 셈 (줄 없음)', (await asked().count()) === 0)

  // 이 공고 · 출근 뒤에 온 안내 (5분 전)
  const at = new Date(Date.now() - 5 * 60e3).toISOString()
  await msg({ body: `${HEAD}\n이 공고 안내\n::b:clock-out::`, created_at: at })
  await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
  const t = one(await asked().innerText().catch(() => ''))
  ok(`'담당자가 근무 종료를 기다려요 · ${hm(at)}' (이 공고 · 출근 뒤 안내 시각)`, t === `담당자가 근무 종료를 기다려요 · ${hm(at)}`, t)
  const anim = await asked().evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('줄이 톡 나타남 (pop)', anim === 'pop', anim)
  ok('기존 안내 문구는 그대로', /끝났으면 근무 종료를 눌러 주세요/.test(await box().innerText()) && /넘은 시간은 확인 뒤 급여에 들어가요/.test(await box().innerText()))
  ok('내 근무 360px 옆으로 안 밀림', await noSide(w))
  if (SHOTS) await box().screenshot({ path: `${SHOTS}/431-worker-asked.png` }).catch(() => {})
  const rm = await mk(W, { reducedMotion: 'reduce' })
  await rm.goto(`${D}/me`, { waitUntil: 'networkidle' })
  const anim2 = await rm.locator('[data-end-over] [data-out-asked]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
  ok('움직임 줄이기: 애니메이션 없음', anim2 === 'none', anim2)

  // ── 2. 관리자 홈: 보낸 뒤 '읽음 n/m' ──
  // (위 테스트용 안내는 지움 — 관리자가 직접 보낸 것만 셈)
  for (const m of (await rest(`messages?thread_user_id=eq.${W}`)) ?? []) if ((m.body ?? '').startsWith(HEAD)) await rest(`messages?id=eq.${m.id}`, 'DELETE')
  const a = await mk(A)
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const row = a.locator(`#today-${J} [data-over-nudge]`)
  ok('보내기 전에는 읽음 줄 없음', (await row.locator('[data-over-read]').count()) === 0)
  const btn = row.locator('button')
  await btn.click()
  await btn.click()
  await a.waitForURL((u) => u.pathname === '/admin' && u.searchParams.get('from') === 'today', { timeout: 15000 }).catch(() => {})
  await a.waitForLoadState('networkidle').catch(() => {})
  const r0 = one(await a.locator(`#today-${J} [data-over-read]`).innerText().catch(() => ''))
  ok("보낸 뒤: '✓ HH:MM 근무 종료 버튼 보냄 · 읽음 0/1'", /^✓ \d{2}:\d{2} 근무 종료 버튼 보냄$/.test(one(await a.locator(`#today-${J} [data-over-nudged]`).innerText().catch(() => ''))) && r0 === '· 읽음 0/1', r0)
  // 근무자가 그 안내를 읽음 (근무자 화면에서도 기다려요 줄이 보임)
  await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
  ok("근무자 화면에도 방금 보낸 안내 시각 ('기다려요')", /^담당자가 근무 종료를 기다려요 · \d{2}:\d{2}$/.test(one(await asked().innerText().catch(() => ''))))
  const sent = ((await rest(`messages?thread_user_id=eq.${W}`)) ?? []).filter((m) => (m.body ?? '').startsWith(HEAD) && m.from_admin)
  ok('보낸 안내는 이 회사 · 이 공고 · W에게 1건', sent.length === 1 && sent[0].company_id === C1 && sent[0].job_id === J, JSON.stringify(sent.map((m) => [m.company_id, m.job_id])))
  for (const m of sent) await rest(`messages?id=eq.${m.id}`, 'PATCH', { read_at: new Date().toISOString() })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const readEl = a.locator(`#today-${J} [data-over-read]`)
  const r1 = one(await readEl.innerText().catch(() => ''))
  const green = await readEl.evaluate((el) => el.className.includes('text-emerald-700')).catch(() => false)
  ok("읽으면 '읽음 1/1' (초록)", r1 === '· 읽음 1/1' && green, r1)
  ok('카드 안 줄 한 줄 · 360px 옆으로 안 밀림', (await a.locator(`#today-${J} [data-over-nudge]`).evaluate((el) => el.getBoundingClientRect().height <= 48).catch(() => false)) && (await noSide(a)))
  if (SHOTS) await a.locator(`#today-${J} [data-over-end]`).screenshot({ path: `${SHOTS}/431-admin-read.png` }).catch(() => {})

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch431: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
