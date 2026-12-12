// 묶음 543 (정기 개선 2026-12-12 08:35 KST)
// · 여러 날 확정 근무: 내 근무의 '못 가요'·'못 가게 됐어요'·겹침 칸 '못 가요' → 그날만 빼는 '근무일 빼기' 칸 (?skip=날짜#change-dates · 그날 체크를 풀어 둠)
//   하루짜리 · 남은 날 1일이면 예전처럼 '근무를 못 하게 됐어요' 칸 (?cant=1#cant)
// · '근무를 못 하게 됐어요' 칸: 취소되는 근무 한 줄 ('남은 근무 n일이 모두 취소돼요' / '취소되는 근무 M/D(요) HH:MM~HH:MM')
//   + 여러 날이면 '하루만 못 가요? · 근무일 빼기 ›' → 취소 칸 닫고 날 빼기 칸 열고 테두리
// · 사유 '기타' → 짧게 적는 칸 (0.2초 내려옴) · 적은 말은 '기타 · …'로 담당자 알림에 (서버는 그대로)
// · 근무한 기록이 있는 여러 날 근무: '못 가는 날만 빼려면 · 근무일 빼기 ›'
// · 날 빼기에서 남은 날을 다 풀면 '‘근무를 못 하게 됐어요’ 열기 ›'
// · 360px 옆으로 안 밀림 · 움직임 줄이기면 톡·내려옴 없음 · 자바스크립트 오류 없음
// node scripts/qa/batch543.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const JS = 'cccccccc-0000-4000-8000-0000000c5431'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kst = (days = 0) => new Date(Date.now() + 9 * 3600e3 + days * 86400e3).toISOString().slice(0, 10)
const label = (d) => { const t = new Date(d + 'T00:00:00Z'); return `${t.getUTCMonth() + 1}/${t.getUTCDate()}(${'일월화수목금토'[t.getUTCDay()]})` }
const isOpen = (p, id) => p.evaluate((i) => document.getElementById(i)?.open ?? null, id)
const focused = (p, id) => p.evaluate((i) => document.getElementById(i)?.hasAttribute('data-hash-focus') ?? false, id)
const inView = (p, id) => p.evaluate((i) => { const r = document.getElementById(i)?.getBoundingClientRect(); return !!r && r.top < innerHeight && r.bottom > 0 }, id)

;(async () => {
  // 5일 행사 (내일부터) 09~18시 · W 확정 (모든 날) · 출퇴근 기록 없음
  const days = [1, 2, 3, 4, 5].map(kst)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: days[0], end_date: days[4], start_time: '09:00:00', end_time: '18:00:00', status: 'open' })
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const savedAtt = (await rest(`attendance?user_id=eq.${W}`)) ?? []
  await rest(`attendance?user_id=eq.${W}`, 'DELETE')
  await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`, 'PATCH', { status: 'approved', available_dates: null })
  const [wapp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const nowIso = new Date().toISOString()
  // 하루짜리 확정 근무 (둘째 날 10~15시) → 내 근무에 '확정된 근무 시간이 겹쳐요' 쌍 (J · JS)
  await rest('jobs', 'POST', { ...j1, id: JS, title: '하루행사543', start_date: days[1], end_date: days[1], start_time: '10:00:00', end_time: '15:00:00', applications: [], attendance: [], created_at: nowIso })
  const [js] = await rest(`jobs?id=eq.${JS}`)
  await rest('applications', 'POST', { ...wapp, id: '55555555-0000-4000-8000-000000054311', job_id: JS, status: 'approved', available_dates: null, created_at: nowIso, decided_at: nowIso, job: js })

  const b = await chromium.launch()
  const errs = []
  const mk = async (extra = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...extra })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(W), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, path) => { await p.goto(D + path); await p.waitForLoadState('networkidle').catch(() => {}) }

  // ── 1. 내 근무: '못 가요' (내일 · 여러 날) → 근무일 빼기 칸
  const m = await mk()
  await open(m, '/me')
  const cant = m.locator('[data-coming="ask"] [data-coming-cant]')
  await cant.waitFor({ timeout: 10000 }).catch(() => {})
  ok(`예정 카드 '못 가요' (5일 근무의 내일) → ?skip=${days[0]}#change-dates`, (await cant.getAttribute('href').catch(() => '')) === `/jobs/${J}?skip=${days[0]}#change-dates`, await cant.getAttribute('href').catch(() => ''))
  const pair = m.locator(`[data-my-clash-pair="${J}|${JS}"], [data-my-clash-pair="${JS}|${J}"]`)
  ok("겹침 칸 '못 가요': 여러 날 근무는 겹치는 그날만 빼기 · 하루짜리는 예전처럼 취소 칸",
    (await pair.locator(`[data-my-clash-cant="${J}"]`).getAttribute('href').catch(() => '')) === `/jobs/${J}?skip=${days[1]}#change-dates` &&
      (await pair.locator(`[data-my-clash-cant="${JS}"]`).getAttribute('href').catch(() => '')) === `/jobs/${JS}?cant=1#cant`,
    `${await pair.locator(`[data-my-clash-cant="${J}"]`).getAttribute('href').catch(() => '')} | ${await pair.locator(`[data-my-clash-cant="${JS}"]`).getAttribute('href').catch(() => '')}`)
  ok('360px 옆으로 안 밀림 (내 근무)', await noSide(m))
  await cant.click()
  await m.waitForURL(/skip=/, { timeout: 10000 }).catch(() => {})
  await m.waitForLoadState('networkidle').catch(() => {})
  await m.waitForTimeout(600)
  const chipState = (p, d) => p.locator(`label[data-dc-day="${d}"]`).getAttribute('data-dc-state').catch(() => '')
  ok("눌러서 오면 '근무일 빼기' 칸이 열려 있고 테두리 · 화면 안", (await isOpen(m, 'change-dates')) === true && (await focused(m, 'change-dates')) && (await inView(m, 'change-dates')))
  ok(`그날(${label(days[0])}) 체크가 풀려 있음 · '빼는 날 1일 ${label(days[0])}'`, (await chipState(m, days[0])) === 'off' && one(await m.locator('[data-dc-removed]').innerText().catch(() => '')) === `빼는 날 1일 ${label(days[0])}`, one(await m.locator('[data-dc-removed]').innerText().catch(() => '')))
  ok("다른 날은 그대로 체크 · '근무를 못 하게 됐어요' 칸은 닫힘", (await chipState(m, days[1])) !== 'off' && (await isOpen(m, 'cant')) === false)
  if (SHOTS) {
    const bx = await m.locator('#change-dates').boundingBox()
    if (bx) await m.screenshot({ path: `${SHOTS}/543-skip-day.png`, clip: { x: 0, y: Math.max(0, bx.y - 24), width: 360, height: Math.min(bx.height + 40, 700) } }).catch(() => {})
  }

  // ── 2. ?skip= 이상한 날 → 열지 않음 (예전 그대로)
  const z = await mk()
  await open(z, `/jobs/${J}?skip=2020-01-01#change-dates`)
  ok('?skip=이 내 남은 근무일이 아니면 칸을 열지 않음 · 체크 그대로', (await isOpen(z, 'change-dates')) === false)

  // ── 3. 취소 칸: '남은 근무 5일이 모두 취소돼요' + '하루만 못 가요? · 근무일 빼기'
  const p = await mk()
  await open(p, `/jobs/${J}?cant=1#cant`)
  await p.waitForTimeout(500)
  const scope = p.locator('[data-cancel-scope]')
  ok("취소 칸: '남은 근무 5일이 모두 취소돼요'", (await scope.getAttribute('data-cancel-scope').catch(() => '')) === '5' && one(await scope.locator('p').first().innerText().catch(() => '')).startsWith('남은 근무 5일이 모두 취소돼요'), one(await scope.innerText().catch(() => '')))
  ok(`날짜 줄 '${label(days[0])} 외 4일'`, one(await scope.locator('[data-cancel-scope-days]').innerText().catch(() => '')) === `${label(days[0])} 외 4일`)
  ok("'남은 근무 5일' 빨간 굵은 글 · 칸 톡 (0.25초)", ((await scope.locator('b').first().getAttribute('class')) ?? '').includes('text-rose-700') && ((await scope.getAttribute('class')) ?? '').includes('animate-pop') && ((await scope.getAttribute('class')) ?? '').includes('[animation-duration:250ms]'))
  const skipBtn = scope.locator('[data-cancel-skip]')
  ok("'하루만 못 가요? · 근무일 빼기 ›' 버튼 (한 줄 · 화면 안)", one(await skipBtn.innerText().catch(() => '')) === '하루만 못 가요? 근무일 빼기 ›' && (await skipBtn.evaluate((el) => el.getBoundingClientRect().height < 48 && el.getBoundingClientRect().right <= innerWidth).catch(() => false)))
  ok('예전 안내 글·취소 버튼 그대로', one(await p.locator('#cant').innerText()).includes('취소하면 담당자에게 바로 알림이 가요.') && (await p.locator('#cant').getByRole('button', { name: '확정 근무 취소하기' }).count()) === 1)
  ok('360px 옆으로 안 밀림 (취소 칸)', await noSide(p))
  // 사유 '기타' → 적는 칸
  ok('사유 칩 다섯 개 그대로 (적는 칸은 아직 없음)', (await p.locator('#cant input[name=reason]').count()) === 5 && (await p.locator('[data-cancel-note]').count()) === 0)
  await p.locator('#cant label', { hasText: '기타' }).click()
  const note = p.locator('[data-cancel-note]')
  await note.waitFor({ timeout: 3000 }).catch(() => {})
  ok("'기타' 고르면 짧게 적는 칸 (0.2초 내려옴 · 60자)", (await note.count()) === 1 && ((await note.getAttribute('class')) ?? '').includes('animate-slide-down') && ((await note.getAttribute('class')) ?? '').includes('[animation-duration:200ms]') && (await note.getAttribute('maxlength')) === '60' && (await note.getAttribute('name')) === null)
  await note.fill('  가족   행사  ')
  ok("적은 말은 '기타 · 가족 행사'로 사유 칸 값에", (await p.locator('#cant input[name=reason]:checked').inputValue().catch(() => '')) === '기타 · 가족 행사')
  if (SHOTS) {
    const bx = await p.locator('#cant').boundingBox()
    if (bx) await p.screenshot({ path: `${SHOTS}/543-cancel-scope.png`, clip: { x: 0, y: Math.max(0, bx.y - 16), width: 360, height: Math.min(bx.height + 32, 720) } }).catch(() => {})
  }
  await p.locator('#cant label', { hasText: '몸이 아파요' }).click()
  ok("다른 칩을 고르면 적는 칸은 접힘 · 값은 '몸이 아파요'", (await p.locator('[data-cancel-note]').count()) === 0 && (await p.locator('#cant input[name=reason]:checked').inputValue().catch(() => '')) === '몸이 아파요')
  // '하루만 못 가요?' → 날 빼기 칸
  await skipBtn.click()
  await p.waitForTimeout(500)
  ok("'근무일 빼기 ›' → 취소 칸 닫고 날 빼기 칸 열림 + 테두리 · 화면 안", (await isOpen(p, 'cant')) === false && (await isOpen(p, 'change-dates')) === true && (await focused(p, 'change-dates')) && !(await focused(p, 'cant')) && (await inView(p, 'change-dates')))
  // 날 빼기에서 다 풀면 → 취소 칸 여는 버튼
  for (const d of days) await p.locator(`label[data-dc-day="${d}"]`).click()
  await p.waitForTimeout(150)
  const toCancel = p.locator('[data-dc-to-cancel]')
  ok("남은 날을 다 풀면 예전 안내 + '‘근무를 못 하게 됐어요’ 열기 ›'", one(await p.locator('[data-dc-empty]').innerText().catch(() => '')) === '남은 날을 모두 빼려면 아래 ‘근무를 못 하게 됐어요’로 취소해 주세요.' && one(await toCancel.innerText().catch(() => '')) === '‘근무를 못 하게 됐어요’ 열기 ›')
  await toCancel.click()
  await p.waitForTimeout(500)
  ok('→ 날 빼기 칸 닫고 취소 칸 열림 + 테두리', (await isOpen(p, 'change-dates')) === false && (await isOpen(p, 'cant')) === true && (await focused(p, 'cant')) && (await inView(p, 'cant')))
  const [still] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  ok('여기까지 아무것도 보내지 않음 (확정 · 모든 날 그대로)', still?.status === 'approved' && still?.available_dates === null)

  // ── 4. 남은 날 1일이면 '못 가요'는 예전처럼 취소 칸 · 취소 칸 한 줄은 '취소되는 근무'
  await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`, 'PATCH', { available_dates: [days[0]] })
  await open(m, '/me')
  ok('남은 근무일이 1일이면 예전처럼 ?cant=1#cant', (await m.locator('[data-coming="ask"] [data-coming-cant]').getAttribute('href').catch(() => '')) === `/jobs/${J}?cant=1#cant`)
  await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`, 'PATCH', { available_dates: null })
  const s = await mk()
  await open(s, `/jobs/${JS}?cant=1#cant`)
  await s.waitForTimeout(400)
  const sc = s.locator('[data-cancel-scope]')
  ok(`하루짜리: '취소되는 근무 ${label(days[1])} 10:00~15:00' · '근무일 빼기' 없음`, (await sc.getAttribute('data-cancel-scope').catch(() => '')) === '1' && one(await sc.innerText().catch(() => '')) === `취소되는 근무 ${label(days[1])} 10:00~15:00` && (await s.locator('[data-cancel-skip]').count()) === 0, one(await sc.innerText().catch(() => '')))
  // 기타 + 적은 말로 취소 → 담당자 알림 '사유: 기타 · …'
  await s.locator('#cant label', { hasText: '기타' }).click()
  await s.locator('[data-cancel-note]').fill('가족 행사')
  await s.locator('#cant').getByRole('button', { name: '확정 근무 취소하기' }).click()
  await s.getByRole('button', { name: '한 번 더 누르면 확정 근무가 취소돼요' }).click({ timeout: 4000 }).catch(() => {})
  let jsApp = null
  for (let i = 0; i < 30; i++) { ;[jsApp] = await rest(`applications?job_id=eq.${JS}&user_id=eq.${W}`); if (jsApp?.status === 'cancelled') break; await s.waitForTimeout(300) }
  const msgs = (await rest(`messages?thread_user_id=eq.${W}`)) ?? []
  ok("취소 + 담당자 알림에 '사유: 기타 · 가족 행사' (서버 그대로)", jsApp?.status === 'cancelled' && msgs.some((x) => x.job_id === JS && x.body.includes('사유: 기타 · 가족 행사')), `${jsApp?.status} | ${msgs.filter((x) => x.job_id === JS).map((x) => x.body).join(' / ').slice(0, 200)}`)

  // ── 5. 근무한 기록이 있는 여러 날 근무: '못 가는 날만 빼려면 · 근무일 빼기 ›'
  const at = savedAtt[0]
  if (at) await rest('attendance', 'POST', { ...at, job_id: J, clock_in: new Date(Date.now() - 3 * 3600e3).toISOString(), clock_out: new Date(Date.now() - 3600e3).toISOString() })
  const k = await mk()
  await open(k, `/jobs/${J}`)
  const worked = k.locator('#cant-worked')
  ok('근무 기록이 있으면 취소 칸 대신 알리는 칸 (예전 그대로)', (await worked.count()) === 1 && (await k.locator('#cant').count()) === 0)
  await worked.locator('summary').click()
  await k.waitForTimeout(400)
  const wskip = worked.locator('[data-cancel-skip]')
  ok("'못 가는 날만 빼려면 · 근무일 빼기 ›' + '담당자에게 알리기' 그대로", one(await wskip.innerText().catch(() => '')) === '못 가는 날만 빼려면 근무일 빼기 ›' && (await worked.getByRole('link', { name: /담당자에게 알리기/ }).count()) === 1)
  await wskip.click()
  await k.waitForTimeout(500)
  ok('→ 알리는 칸 닫고 날 빼기 칸 열림 + 테두리', (await isOpen(k, 'cant-worked')) === false && (await isOpen(k, 'change-dates')) === true && (await focused(k, 'change-dates')) && (await inView(k, 'change-dates')))
  for (const d of days) await k.locator(`label[data-dc-day="${d}"]`).click()
  await k.waitForTimeout(150)
  ok("취소 칸이 없는 화면에선 '열기 ›' 버튼 없음 (안내 글만)", (await k.locator('[data-dc-empty]').count()) === 1 && (await k.locator('[data-dc-to-cancel]').count()) === 0)
  ok('360px 옆으로 안 밀림 (근무 기록 있음)', await noSide(k))
  await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`, 'DELETE')

  // ── 6. 움직임 줄이기: 칸 톡·적는 칸 내려옴 없음
  const r = await mk({ reducedMotion: 'reduce' })
  await open(r, `/jobs/${J}?cant=1#cant`)
  await r.waitForTimeout(400)
  await r.locator('#cant label', { hasText: '기타' }).click()
  await r.locator('[data-cancel-note]').waitFor({ timeout: 3000 }).catch(() => {})
  const anim = await r.evaluate(() => [document.querySelector('[data-cancel-scope]'), document.querySelector('[data-cancel-note]')].map((el) => (el ? getComputedStyle(el).animationName : 'missing')))
  ok('움직임 줄이기: 취소 칸 한 줄·적는 칸 움직임 없음', anim.every((x) => x === 'none'), JSON.stringify(anim))

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
