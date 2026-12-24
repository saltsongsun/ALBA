// ✏️ 새 파일 · 묶음 551 (정기 개선 2026-12-12 21:35)
// 근무자 '내 근무' — 담당자가 오늘 근무시간을 늦게 바꿔 답을 기다릴 때
// ① '근무시간이 바뀌었어요' 카드: 지금 근무 중이면 원래 종료 시각 기준으로
//    지남 → 노란 상자 '원래 종료 시각(00:01)이 지났어요 · 답하기 전엔 00:01까지만 급여에 들어가요' / 한 시간 안 → 'n분 남았어요' / 근무 중이 아니면 없음
// ② 오늘 근무 카드: 답하기 전엔 '(변경 동의)'를 붙이지 않음 (예전엔 공고 시간과 다르면 답 안 했어도 '변경 동의'로 보였음)
//    + 'HH:MM까지로 바꿀지 답해 주세요 ↑' 칩 → 누르면 위 카드로 (#shift-ask · 테두리)
// ③ '네, 계속할게요' 뒤: 칩·카드 없어지고 '(변경 동의)' + 방금 동의 ✓ 톡 (10분 지나면 ✓ 없음)
// ④ 다른 사람의 요청은 내 화면에 안 보임 · 움직임 줄이기면 톡 없음 · 360px 옆으로 안 밀림
// ⑤ 종료 시각 지난 상자·다른 화면 맨 위 안내: '근무 종료를 눌러 주세요' 대신 '변경 동의를 기다려요' (→ #shift-ask)
//    담당자가 근무 종료 버튼을 따로 보냈거나 바뀐 시간도 끝났으면 예전 안내 그대로
// node scripts/qa/batch551.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003', A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5510000 + n).toString(16).padStart(12, '0')}`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kMin = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCHours() * 60 + d.getUTCMinutes() }
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

;(async () => {
  // 자정 근처면 '40분 뒤 끝'이 다음 날로 넘어감 → 잠깐 기다림
  while (kMin() < 5 || kMin() > 23 * 60 + 10) await new Promise((r) => setTimeout(r, 30000))
  const today = kday(0)
  const endNew = hm(kMin() + 40)
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  // 공고: 오늘 00:00~(40분 뒤) — 관리자가 끝나는 시간을 늦춘 모양 · 근무자 기록은 예전 시간 00:00~00:01로 묶여 있음 (근무 중)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, start_time: '00:00:00', end_time: `${endNew}:00`, status: 'open' })
  const [job] = await rest(`jobs?id=eq.${J}`)
  const [att] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { work_date: today, clock_in: ago(30), clock_out: null, adj_in: null, adj_out: null, sched_start: '00:00:00', sched_end: '00:01:00' })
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
  const todayCard = () => p.locator('[data-today-card]').filter({ has: p.locator(`a[href="/jobs/${J}"]`) }).first()

  // ── ① 원래 종료 시각 지남 (근무 중)
  await p.goto(`${D}/me`)
  await p.locator('#shift-ask').waitFor({ timeout: 20000 }).catch(() => {})
  const due = p.locator('#shift-ask [data-shift-ask-due]')
  ok("카드: '원래 종료 시각(00:01)이 지났어요'", (await due.getAttribute('data-shift-ask-due').catch(() => '')) === 'over' && one(await due.innerText().catch(() => '')).includes('원래 종료 시각(00:01)이 지났어요'), one(await due.innerText().catch(() => '')))
  ok("카드: '답하기 전엔 00:01까지만 급여에 들어가요'", one(await due.innerText().catch(() => '')).includes('답하기 전엔 00:01까지만 급여에 들어가요'))
  ok('카드에 내 요청 하나만 (다른 사람 요청은 안 보임)', (await p.locator('#shift-ask [data-shift-answer-btns]').count()) === 1 && !(await p.locator('#shift-ask').innerText()).includes('23:50'))
  ok('지남 상자는 톡 (0.25초)', await due.evaluate((el) => getComputedStyle(el).animationName !== 'none' && getComputedStyle(el).animationDuration === '0.25s').catch(() => false))

  // ── ② 오늘 근무 카드: '(변경 동의)' 없음 + 답하기 칩
  const card = todayCard()
  const cardText = one(await card.innerText().catch(() => ''))
  ok("오늘 근무 카드: 답하기 전엔 '(변경 동의)' 없음", !cardText.includes('(변경 동의)') && cardText.includes('00:00 ~ 00:01'), cardText.slice(0, 140))
  const chip = card.locator('[data-today-shift-ask]')
  ok(`칩: '${endNew}까지로 바꿀지 답해 주세요 ↑' (지남 → 진한 노랑)`, one(await chip.innerText().catch(() => '')) === `${endNew}까지로 바꿀지 답해 주세요 ↑` && (await chip.getAttribute('data-today-shift-ask')) === 'over', one(await chip.innerText().catch(() => '')))
  ok('칩 한 줄 (360px)', await chip.evaluate((el) => el.getBoundingClientRect().height < 34).catch(() => false))
  ok('360px 옆으로 안 밀림', await noSide(p))
  // ── ⑤ 종료 시각 지난 상자 (근무 종료 버튼 위)
  const endBox = p.locator('[data-end-over]').first()
  const endTxt = one(await endBox.innerText().catch(() => ''))
  ok(`종료 지남 상자: '변경 동의를 기다려요 · ${endNew}까지로 바꿀지 위에서 답해 주세요 ↑'`, endTxt.includes(`변경 동의를 기다려요 · ${endNew}까지로 바꿀지 위에서 답해 주세요 ↑`) && !endTxt.includes('근무 종료를 눌러'), endTxt)
  ok("종료 지남 상자: '동의하면 바뀐 시간까지 급여에 들어가요'", endTxt.includes('동의하면 바뀐 시간까지 급여에 들어가요'))
  ok('종료 지남 상자 글 → #shift-ask (톡 0.25초)', (await endBox.locator('[data-end-over-ask]').getAttribute('href').catch(() => '')) === '#shift-ask' && (await endBox.locator('[data-end-over-ask]').evaluate((el) => getComputedStyle(el).animationDuration === '0.25s').catch(() => false)))
  if (SHOTS) {
    await endBox.scrollIntoViewIfNeeded().catch(() => {})
    await p.screenshot({ path: `${SHOTS}/551-end-box.png` })
  }
  if (SHOTS) {
    await p.locator('#shift-ask').scrollIntoViewIfNeeded()
    await p.screenshot({ path: `${SHOTS}/551-ask-over.png` })
    await card.scrollIntoViewIfNeeded()
    await p.screenshot({ path: `${SHOTS}/551-today-chip.png` })
  }
  await chip.click()
  await p.waitForFunction(() => location.hash === '#shift-ask', null, { timeout: 5000 }).catch(() => {})
  ok('칩 누르면 위 카드로 (#shift-ask · 테두리)', await p.evaluate(() => !!document.querySelector('#shift-ask:target')))

  // ── ⑤ 다른 화면 맨 위 안내: 주황 '변경 동의를 기다려요' + '변경 답하러 가기'
  const prompt = p.locator('[data-clockout-prompt]')
  // ✏️ 정기 개선 2026-12-24 12:35: 홈은 오늘 근무 카드가 같은 안내를 보여 주면 맨 위 안내를 숨겨서 (batch634) 지난 근무 화면에서 확인 — 예전: `${D}/`
  const promptText = async () => { await p.goto(`${D}/me/history`); await prompt.waitFor({ timeout: 20000 }).catch(() => {}); return one(await prompt.innerText().catch(() => '')) }
  const pt = await promptText()
  ok("맨 위 안내: '원래 종료 시각(00:01)이 지났어요 · 변경 동의를 기다려요'", (await prompt.getAttribute('data-clockout-change').catch(() => null)) !== null && pt.includes('원래 종료 시각(00:01)이 지났어요') && pt.includes(`변경 동의를 기다려요 · ${endNew}까지로 바꿀지 답해 주세요`) && !pt.includes('근무 종료를 눌러'), pt)
  ok("맨 위 안내 버튼 '변경 답하러 가기' → /me#shift-ask", (await prompt.getByRole('link', { name: '변경 답하러 가기' }).getAttribute('href').catch(() => '')) === '/me#shift-ask')
  ok('맨 위 안내 360px 옆으로 안 밀림', await noSide(p))
  if (SHOTS) await p.screenshot({ path: `${SHOTS}/551-banner.png` })
  // 담당자가 근무 종료 버튼을 따로 보냈으면 → 예전 빨간 안내 (담당자 말이 먼저)
  const NUDGE = 5510099
  await rest('messages', 'POST', { id: NUDGE, thread_user_id: W, sender_id: A, from_admin: true, job_id: J, company_id: C1, body: `🏁 근무 종료 확인\n${job.title} · 일이 끝났으면 근무 종료를 눌러 주세요`, read_at: null, created_at: ago(5) })
  const pt2 = await promptText()
  ok("근무 종료 버튼을 보냈으면 예전 안내 '근무 종료를 눌러 주세요 · 담당자가 근무 종료를 기다려요'", (await prompt.getAttribute('data-clockout-change').catch(() => 'x')) === null && pt2.includes('근무 종료를 눌러 주세요') && pt2.includes('담당자가 근무 종료를 기다려요'), pt2)
  await rest(`messages?id=eq.${NUDGE}`, 'DELETE')
  // 바뀐 시간도 이미 끝났으면 → 예전 안내 (관리자 화면 '종료 안 누름'과 같은 기준)
  await rest(`shift_changes?id=eq.${SC}`, 'PATCH', { end_time: '00:02:00' })
  const pt3 = await promptText()
  ok('바뀐 시간도 끝났으면 예전 안내', (await prompt.getAttribute('data-clockout-change').catch(() => 'x')) === null && pt3.includes('근무 종료를 눌러 주세요'), pt3)
  await rest(`shift_changes?id=eq.${SC}`, 'PATCH', { end_time: `${endNew}:00` })

  // ── 한 시간 안: 'n분 남았어요'
  const prevEnd = hm(kMin() + 20)
  await rest(`shift_changes?id=eq.${SC}`, 'PATCH', { prev_end: `${prevEnd}:00` })
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { sched_end: `${prevEnd}:00` })
  await p.goto(`${D}/me`)
  await p.locator('#shift-ask').waitFor({ timeout: 20000 }).catch(() => {})
  const soon = one(await due.innerText().catch(() => ''))
  ok(`카드: '원래 종료 시각(${prevEnd})까지 n분 남았어요'`, (await due.getAttribute('data-shift-ask-due').catch(() => '')) === 'soon' && new RegExp(`원래 종료 시각\\(${prevEnd}\\)까지 (19|20|21)분 남았어요`).test(soon), soon)
  ok('칩은 연한 노랑 (아직 안 지남)', (await todayCard().locator('[data-today-shift-ask]').getAttribute('data-today-shift-ask').catch(() => null)) === '')

  // ── 근무 중이 아니면 급한 줄 없음 (이미 종료함 · 칩은 그대로 · 답해야 바뀐 시간으로 계산)
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { clock_out: ago(1) })
  await p.goto(`${D}/me`)
  await p.locator('#shift-ask').waitFor({ timeout: 20000 }).catch(() => {})
  ok('근무 중이 아니면 (종료함) 급한 줄 없음', (await p.locator('#shift-ask [data-shift-ask-due]').count()) === 0)
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { clock_in: ago(30), clock_out: null, sched_end: '00:01:00' })
  await rest(`shift_changes?id=eq.${SC}`, 'PATCH', { prev_end: '00:01:00' })

  // ── ③ 동의 → '(변경 동의)' + ✓ 톡
  await p.goto(`${D}/me`)
  await p.locator('#shift-ask').waitFor({ timeout: 20000 }).catch(() => {})
  await p.locator('#shift-ask').getByRole('button', { name: '네, 계속할게요' }).click()
  await p.waitForFunction(() => document.body.innerText.includes('계속 근무하기로 했어요'), null, { timeout: 15000 }).catch(() => {})
  await p.waitForLoadState('networkidle').catch(() => {})
  const [sc] = await rest(`shift_changes?id=eq.${SC}`)
  ok('동의가 저장됨', sc?.status === 'agreed')
  const card2 = todayCard()
  const t2 = one(await card2.innerText().catch(() => ''))
  ok(`오늘 근무 카드: '00:00 ~ ${endNew} (변경 동의)'`, t2.includes(`00:00 ~ ${endNew} (변경 동의)`), t2.slice(0, 140))
  const tick = card2.locator('[data-today-shift-agreed]')
  ok('방금 동의 ✓ 톡 (0.25초)', (await tick.count()) === 1 && (await tick.evaluate((el) => getComputedStyle(el).animationName !== 'none' && getComputedStyle(el).animationDuration === '0.25s')))
  ok('답하기 칩·변경 카드 없어짐', (await card2.locator('[data-today-shift-ask]').count()) === 0 && (await p.locator('#shift-ask').count()) === 0)
  if (SHOTS) { await card2.scrollIntoViewIfNeeded(); await p.screenshot({ path: `${SHOTS}/551-agreed.png` }) }
  ok('동의 뒤: 종료 지남 상자 없음 (바뀐 시간까지 근무 중)', (await p.locator('[data-end-over]').count()) === 0)
  await p.goto(`${D}/`)
  await p.waitForTimeout(800)
  ok('동의 뒤: 다른 화면 맨 위 안내 없음', (await p.locator('[data-clockout-prompt]').count()) === 0)

  // 10분 지나면 ✓ 없이 '(변경 동의)'만
  await rest(`shift_changes?id=eq.${SC}`, 'PATCH', { answered_at: ago(60) })
  await p.goto(`${D}/me`)
  await todayCard().waitFor({ timeout: 20000 }).catch(() => {})
  ok("10분 지나면 ✓ 없이 '(변경 동의)'만", one(await todayCard().innerText()).includes('(변경 동의)') && (await todayCard().locator('[data-today-shift-agreed]').count()) === 0)

  // ── ④ 움직임 줄이기: 톡 없음
  await rest(`shift_changes?id=eq.${SC}`, 'PATCH', { status: 'pending', answered_at: null })
  await rest(`attendance?id=eq.${att.id}`, 'PATCH', { sched_start: '00:00:00', sched_end: '00:01:00' })
  const r = await mk(true)
  await r.goto(`${D}/me`)
  await r.locator('#shift-ask [data-shift-ask-due]').waitFor({ timeout: 20000 }).catch(() => {})
  ok('움직임 줄이기: 지남 상자·칩 톡 없음', await r.evaluate(() => [...document.querySelectorAll('[data-shift-ask-due], [data-today-shift-ask]')].length === 2 && [...document.querySelectorAll('[data-shift-ask-due], [data-today-shift-ask]')].every((el) => getComputedStyle(el).animationName === 'none')))
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
