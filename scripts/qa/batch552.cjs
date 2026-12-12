// ✏️ 새 파일 · 묶음 552 (정기 개선 2026-12-13 01:35)
// 근무자 홈 '오늘 근무' 카드 — 담당자가 오늘 근무시간을 바꿔 내 답을 기다릴 때
// ① 근무 중 · 원래 종료 시각 지남: '변경 동의를 기다려요' + 주황 점 톡 + 시간 줄 '00:00 ~ 00:01 → HH:MM까지' + '답하기 →' (→ /me#shift-ask)
//    인사 줄 '오늘 근무시간 바뀜' · 예전엔 공고(바뀐) 시간이 보이고 '근무 종료를 아직 안 눌렀어요'였음
// ② 카드를 누르면 내 근무의 변경 카드로 가서 그 카드가 번쩍 (첫 버튼 '네, 계속할게요'가 아니라 카드 전체)
// ③ 담당자가 '근무 종료 버튼'을 따로 보냈으면 예전 안내 그대로 ('근무 종료를 아직 안 눌렀어요' · '종료 →')
// ④ 아직 원래 종료 전: '근무시간이 바뀌었어요' · ⑤ 출근 전 (기록 없음): 남은 시간 대신 변경 안내 · 시간이 같으면 화살표 없음
// ⑥ 오늘 동의한 변경: 공고 시간이 지났어도 동의한 시간으로 ('시간이 지났어요'라고 하지 않음)
// ⑦ 서명할 서류가 있으면 서명이 먼저 · ⑧ 근무를 마쳤으면 마침 카드 · ⑨ 움직임 줄이기면 점 톡 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch552.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003', A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5520000 + n).toString(16).padStart(12, '0')}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kMin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

;(async () => {
  // 자정 근처면 '90분 뒤'가 다음 날로 넘어감 → 잠깐 기다림
  while (kMin() < 5 || kMin() > 22 * 60 + 20) await new Promise((r) => setTimeout(r, 30000))
  const today = kday(0)
  const endNew = hm(kMin() + 40)
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  // 공고: 오늘 00:00~(40분 뒤) — 담당자가 끝나는 시간을 늦춘 모양 · 근무자 기록은 예전 시간 00:00~00:01로 묶여 있음 (근무 중)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: `${endNew}:00`, status: 'open' })
  const [job] = await rest(`jobs?id=eq.${J}`)
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: today, clock_in: ago(30), clock_out: null, adj_in: null, adj_out: null, sched_start: '00:00:00', sched_end: '00:01:00' })
  // 서명 안 한 서류는 서명으로 (이 테스트는 변경 안내를 봄 · ⑦에서 되돌림)
  const pendingDocs = ((await rest(`signed_docs?job_id=eq.${J}&user_id=eq.${W}`)) ?? []).filter((d) => d.status === 'pending')
  for (const d of pendingDocs) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'signed', signed_at: ago(60 * 24) })
  const SC = id('ffffffff', 1)
  const ask = { id: SC, job_id: J, company_id: C1, user_id: W, work_date: today, status: 'pending', start_time: '00:00:00', end_time: `${endNew}:00`, prev_start: '00:00:00', prev_end: '00:01:00', reason: '행사가 늦게 끝나요', requested_by: A, answered_at: null, answered_by: null, answer_ip: null, created_at: ago(10), job: { start_date: today, end_date: today, title: job.title } }
  await rest('shift_changes', 'POST', ask)
  // 다른 사람의 요청 (같은 공고) — 내 화면엔 안 보여야 함
  await rest('shift_changes', 'POST', { ...ask, id: id('ffffffff', 2), user_id: id('bbbbbbbb', 9), end_time: '23:50:00' })

  const b = await chromium.launch()
  const errs = []
  const mk = async (reduced) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduced ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(W), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const p = await mk(false)
  const hero = p.locator('[data-today-hero]').first()
  const home = async (pg = p) => { await pg.goto(`${D}/`); await pg.locator('[data-today-hero]').first().waitFor({ timeout: 20000 }).catch(() => {}) }
  const label = async () => one(await hero.locator('[data-today-label]').innerText().catch(() => ''))
  const time = async () => one(await hero.locator('[data-today-time]').innerText().catch(() => ''))
  const btnEl = () => hero.locator('> span[class*="bg-[#fff]"]').first() // 오른쪽 흰 버튼 (근무 중이면 그 뒤에 진행 막대가 있어 last()가 아님)
  const btn = async () => one(await btnEl().innerText().catch(() => ''))

  // ── ① 근무 중 · 원래 종료 시각 지남 + 답을 기다리는 변경
  await home()
  ok("① 카드: data-today-ask='over'", (await hero.getAttribute('data-today-ask').catch(() => null)) === 'over')
  ok("① 카드 글: '변경 동의를 기다려요' (예전 '근무 종료를 아직 안 눌렀어요' 아님)", (await label()) === '변경 동의를 기다려요', await label())
  const dot = hero.locator('[data-today-label] > span[aria-hidden]').first()
  ok('① 주황 점 톡 (0.25초)', await dot.evaluate((el) => getComputedStyle(el).animationName !== 'none' && getComputedStyle(el).animationDuration === '0.25s').catch(() => false))
  const t1 = await time()
  ok(`① 시간 줄: 내 시간 '00:00 ~ 00:01' + '→ ${endNew}까지' (공고 시간 ${endNew}이 먼저 보이지 않음)`, t1.startsWith('00:00 ~ 00:01') && t1.includes(`→ ${endNew}까지`), t1)
  ok('① 바뀌는 시간은 굵게', await hero.locator('[data-today-time-ask]').evaluate((el) => Number(getComputedStyle(el).fontWeight) >= 700).catch(() => false))
  ok("① 버튼 '답하기 →' (주황 글씨)", (await btn()) === '답하기 →' && (await btnEl().evaluate((el) => el.className.includes('text-amber-700')).catch(() => false)), await btn())
  ok('① 카드 → /me#shift-ask', (await hero.getAttribute('href')) === '/me#shift-ask')
  const hello = one(await p.locator('[data-hello-line]').innerText().catch(() => ''))
  ok("① 인사 줄 '오늘 근무시간 바뀜' (주황 점)", hello.includes('오늘 근무시간 바뀜') && !hello.includes('오늘 근무 종료 전') && (await p.locator('[data-hello-part="today"] span.bg-amber-400').count()) > 0, hello)
  // 360px에서 '→ 02:2…'처럼 잘리지 않게: 바뀌는 시간은 통째로 보이고 (필요하면 둘째 줄로) 시간 줄은 두 줄까지
  ok('① 바뀌는 시간이 잘리지 않음 (360px · 두 줄까지)', await hero.locator('[data-today-time]').evaluate((el) => {
    const b = el.querySelector('[data-today-time-ask]').getBoundingClientRect(), r = el.getBoundingClientRect(), lh = parseFloat(getComputedStyle(el).lineHeight)
    return b.right <= r.right + 1 && b.bottom <= r.bottom + 1 && el.scrollHeight <= el.clientHeight + 1 && r.height < lh * 2 + 2 && b.height < lh + 2
  }).catch(() => false))
  ok('① 360px 옆으로 안 밀림', await noSide(p))
  if (SHOTS) { await hero.scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/552-home-over.png` }) }

  // ── ② 카드 누르면 내 근무의 변경 카드로 + 그 카드가 번쩍
  await hero.click()
  await p.waitForURL((u) => u.pathname === '/me' && u.hash === '#shift-ask', { timeout: 20000 }).catch(() => {})
  const flashed = await p.locator('[data-shift-ask-item][data-flash]').first().waitFor({ timeout: 8000 }).then(() => true, () => false)
  ok('② /me#shift-ask 로 가서 변경 카드가 번쩍 (data-flash)', flashed)
  ok('② 번쩍이는 건 카드 전체 (첫 버튼 아님)', (await p.locator('#shift-ask button[data-flash]').count()) === 0)
  ok('② 번쩍인 카드가 화면 안에', await p.locator('[data-shift-ask-item]').first().evaluate((el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight }).catch(() => false))
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/552-me-flash.png` })
  await p.waitForTimeout(3400)
  ok('② 3초쯤 뒤 번쩍임 끝', (await p.locator('[data-flash]').count()) === 0)

  // ── ③ 담당자가 근무 종료 버튼을 따로 보냈으면 예전 안내 그대로
  const NUDGE = 5520099
  await rest('messages', 'POST', { id: NUDGE, thread_user_id: W, sender_id: A, from_admin: true, job_id: J, company_id: C1, body: `🏁 근무 종료 확인\n${job.title} · 일이 끝났으면 근무 종료를 눌러 주세요`, read_at: null, created_at: ago(5) })
  await home()
  ok("③ 근무 종료 버튼을 보냈으면 '근무 종료를 아직 안 눌렀어요' · '종료 →'", (await label()) === '근무 종료를 아직 안 눌렀어요' && (await btn()) === '종료 →' && (await hero.getAttribute('data-today-ask').catch(() => 'x')) === null, `${await label()} / ${await btn()}`)
  ok('③ 시간 줄은 내 시간 그대로 · 화살표 없음', (await time()).startsWith('00:00 ~ 00:01') && (await hero.locator('[data-today-time-ask]').count()) === 0, await time())
  ok('③ 카드 → /me#clock', (await hero.getAttribute('href')) === '/me#clock')
  ok('③ 바뀌는 시간이 없으면 시간 줄은 예전처럼 한 줄', await hero.locator('[data-today-time]').evaluate((el) => el.getBoundingClientRect().height < parseFloat(getComputedStyle(el).lineHeight) + 2).catch(() => false))
  await rest(`messages?id=eq.${NUDGE}`, 'DELETE')

  // ── ④ 아직 원래 종료 전 (근무 중): '근무시간이 바뀌었어요'
  const prevEnd = hm(kMin() + 20)
  await rest(`shift_changes?id=eq.${SC}`, 'PATCH', { prev_end: `${prevEnd}:00` })
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { sched_end: `${prevEnd}:00` })
  await home()
  ok("④ 원래 종료 전: '근무시간이 바뀌었어요' · data-today-ask=''", (await label()) === '근무시간이 바뀌었어요' && (await hero.getAttribute('data-today-ask').catch(() => null)) === '', await label())
  ok(`④ 시간 줄 '00:00 ~ ${prevEnd} → ${endNew}까지'`, (await time()).startsWith(`00:00 ~ ${prevEnd} → ${endNew}까지`), await time())
  ok("④ 버튼 '답하기 →'", (await btn()) === '답하기 →')
  if (SHOTS) { await hero.scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/552-home-soon.png` }) }

  // ── ⑤ 출근 전 (오늘 기록 없음): 남은 시간·'시작 안 누름' 대신 변경 안내 · 지금 시간 = 공고 시간이면 화살표 없음
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: kday(-1) })
  await home()
  ok("⑤ 출근 전: '근무시간이 바뀌었어요' (남은 시간·'근무 시작을 아직 안 눌렀어요' 아님)", (await label()) === '근무시간이 바뀌었어요' && (await hero.getAttribute('data-today-state')) === 'before', await label())
  ok('⑤ 남은 시간 표시 없음', (await hero.locator('[data-countdown], [data-start-countdown]').count()) === 0)
  ok('⑤ 공고 시간이 이미 바뀐 시간과 같으면 화살표 없음', (await hero.locator('[data-today-time-ask]').count()) === 0 && (await time()).startsWith(`00:00 ~ ${endNew}`), await time())
  // 다른 사람의 요청만 있으면 내 카드는 예전 그대로
  await rest(`shift_changes?id=eq.${SC}`, 'PATCH', { status: 'rejected' })
  await home()
  ok("⑤ 내 요청이 없으면 (다른 사람 요청만) 예전 '근무 시작을 아직 안 눌렀어요'", (await label()) === '근무 시작을 아직 안 눌렀어요' && (await hero.getAttribute('data-today-ask').catch(() => 'x')) === null, await label())

  // ── ⑥ 오늘 동의한 변경: 공고 시간(00:00~00:01)이 지났어도 동의한 시간으로
  const endAgreed = hm(kMin() + 90)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { end_time: '00:01:00' })
  await rest(`shift_changes?id=eq.${SC}`, 'PATCH', { status: 'agreed', end_time: `${endAgreed}:00`, answered_at: ago(2) })
  await home()
  ok(`⑥ 동의한 시간 '00:00 ~ ${endAgreed}' (공고 00:01 아님)`, (await time()).startsWith(`00:00 ~ ${endAgreed}`), await time())
  ok("⑥ '오늘 근무 시간이 지났어요'가 아니라 '근무 시작을 아직 안 눌렀어요'", (await label()) === '근무 시작을 아직 안 눌렀어요' && (await btn()) === '시작 →', `${await label()} / ${await btn()}`)
  ok('⑥ 변경 안내 없음 (이미 답함)', (await hero.getAttribute('data-today-ask').catch(() => 'x')) === null)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { end_time: `${endNew}:00` })
  await rest(`shift_changes?id=eq.${SC}`, 'PATCH', { status: 'pending', end_time: `${endNew}:00`, answered_at: null, prev_end: '00:01:00' })
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: today, sched_end: '00:01:00' })

  // ── ⑦ 서명할 서류가 있으면 서명이 먼저
  for (const d of pendingDocs) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'pending', signed_at: null })
  if (pendingDocs.length) {
    await home()
    ok("⑦ 서명이 먼저 ('서명 →' · 변경 안내 없음)", (await btn()) === '서명 →' && (await hero.getAttribute('data-today-ask').catch(() => 'x')) === null && (await hero.locator('[data-today-time-ask]').count()) === 0, await btn())
    for (const d of pendingDocs) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'signed', signed_at: ago(60 * 24) })
  } else ok('⑦ (서명 서류 없음 — 건너뜀)', true)

  // ── ⑨ 움직임 줄이기: 점 톡 없음 (안내는 그대로)
  const r = await mk(true)
  await home(r)
  const rHero = r.locator('[data-today-hero]').first()
  ok('⑨ 움직임 줄이기: 안내는 그대로', one(await rHero.locator('[data-today-label]').innerText().catch(() => '')) === '변경 동의를 기다려요')
  ok('⑨ 움직임 줄이기: 점 톡 없음', await rHero.locator('[data-today-label] > span[aria-hidden]').first().evaluate((el) => getComputedStyle(el).animationName === 'none').catch(() => false))

  // ── ⑧ 근무를 마쳤으면 마침 카드 (변경 안내 없음)
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { clock_out: ago(1) })
  await home()
  ok("⑧ 근무 마침: '오늘 근무를 마쳤어요' 카드 (변경 안내 없음)", (await hero.getAttribute('data-today-state')) === 'done' && (await hero.getAttribute('data-today-ask').catch(() => 'x')) === null && one(await hero.innerText()).includes('오늘 근무를 마쳤어요'))

  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  // 되돌림
  await rest(`shift_changes?id=eq.${SC}`, 'DELETE')
  await rest(`shift_changes?id=eq.${id('ffffffff', 2)}`, 'DELETE')
  for (const d of pendingDocs) await rest(`signed_docs?id=eq.${d.id}`, 'PATCH', { status: 'pending', signed_at: null })
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: att.work_date, clock_in: att.clock_in, clock_out: att.clock_out, sched_start: att.sched_start, sched_end: att.sched_end })
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: job.start_date, end_date: job.end_date, start_time: job.start_time, end_time: job.end_time })
  await b.close()
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
