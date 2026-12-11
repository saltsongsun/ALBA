// 묶음 542 (정기 개선 2026-12-12 05:35 KST)
// · 여러 날 행사 지원: '주말만 · 평일만' 빠르게 고르기 (남은 날 3일 이상 · 주말·평일이 섞였을 때만, 확정된 다른 근무와 겹치는 날은 빼고)
//   누른 버튼은 진하게 + ✓ 톡 (0.2초) · 그대로 지원하면 그 날들로 접수 · 이틀짜리엔 없음
// · 날짜 칩 요일 색 (토 파랑 · 일 빨강, 글자는 그대로)
// · '근무 가능한 날 바꾸기 / 이날은 못 가요': 누르는 대로 빼는 날·더하는 날·남는 날 · 바뀐 게 없거나 남는 날이 없으면 보내지 않고 흔듦
//   확정 근무에서 푼 날은 빨간 줄 긋기 칩 · 지원 중에 더한 날은 ✓ · 저장은 예전처럼 서버가 확인
// · 360px 옆으로 안 밀림 · 움직임 줄이기면 톡·흔들림 없음 · 자바스크립트 오류 없음
// node scripts/qa/batch542.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', AP = '33333333-0000-4000-8000-000000000011', J = 'cccccccc-0000-4000-8000-000000000003'
const AP_APP = '11111111-0000-4000-8000-000000000012'
const JX = 'cccccccc-0000-4000-8000-0000000c5421', N = '44444444-0000-4000-8000-000000054201', N2 = '44444444-0000-4000-8000-000000054202'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kst = (days = 0) => new Date(Date.now() + 9 * 3600e3 + days * 86400e3).toISOString().slice(0, 10)
const wd = (d) => new Date(d + 'T00:00:00Z').getUTCDay()
const weekend = (d) => wd(d) === 0 || wd(d) === 6
const label = (d) => { const t = new Date(d + 'T00:00:00Z'); return `${t.getUTCMonth() + 1}/${t.getUTCDate()}(${'일월화수목금토'[t.getUTCDay()]})` }
const short = (ds) => (ds.length > 2 ? `${label(ds[0])} 외 ${ds.length - 1}일` : ds.map(label).join(', '))
const same = (a, b) => JSON.stringify([...a].sort()) === JSON.stringify([...b].sort())

;(async () => {
  // 7일 행사 (내일부터 · 주말과 평일이 반드시 섞임) · 09~18시
  const days = [1, 2, 3, 4, 5, 6, 7].map(kst)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: days[0], end_date: days[6], start_time: '09:00:00', end_time: '18:00:00', status: 'open' })
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const nowIso = new Date().toISOString()
  // 첫 토요일에 확정된 다른 근무 (10~15시) → 주말만 눌러도 그날은 빠져야 함
  const clash = days.find((d) => wd(d) === 6)
  await rest('jobs', 'POST', { ...j1, id: JX, title: '다른 행사 확정 근무', start_date: clash, end_date: clash, start_time: '10:00:00', end_time: '15:00:00', applications: [], created_at: nowIso })
  const [w] = await rest(`users?id=eq.${W}`)
  const u = { ...w, id: N, name: '주말확인', phone: '01054200001', photo_at: nowIso }
  await rest('users', 'POST', u)
  await rest('users', 'POST', { ...w, id: N2, name: '이틀확인', phone: '01054200002', photo_at: nowIso })
  await rest('applications', 'POST', { id: '55555555-0000-4000-8000-000000054211', job_id: JX, user_id: N, company_id: j1.company_id, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: null, admin_memo: null, decided_at: nowIso, held_at: null, created_at: nowIso, user: u, job: { id: JX, title: '다른 행사 확정 근무', start_date: clash, end_date: clash, start_time: '10:00:00', end_time: '15:00:00', status: 'open' } })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, extra = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...extra })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }

  // ── 1. 지원 칸: 주말만 · 평일만
  const p = await mk(N)
  await p.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
  await p.locator('input[name=dates]').first().waitFor({ state: 'attached', timeout: 15000 }).catch(() => {})
  const picked = () => p.locator('input[name=dates]').evaluateAll((els) => els.filter((e) => e.checked).map((e) => e.value))
  const qEnd = p.locator('[data-days-quick=weekend]'), qWeek = p.locator('[data-days-quick=weekday]')
  ok("'주말만 · 평일만' 버튼 보임", (await qEnd.count()) === 1 && (await qWeek.count()) === 1 && one(await qEnd.innerText()) === '주말만' && one(await qWeek.innerText()) === '평일만')
  const head = await p.evaluate(() => {
    const all = document.querySelector('[data-days-all]')
    const row = all?.closest('div')?.parentElement
    const lab = row?.querySelector('p')
    const r = row?.getBoundingClientRect(), l = lab?.getBoundingClientRect()
    const btns = [...(row?.querySelectorAll('button') ?? [])].map((x) => x.getBoundingClientRect())
    return { rowH: r?.height ?? 99, labH: l?.height ?? 99, right: Math.max(...btns.map((x) => x.right)), tops: btns.map((x) => Math.round(x.top + x.height / 2)) }
  })
  ok('제목 줄 한 줄 (제목·버튼 셋이 한 줄, 화면 안)', head.labH < 26 && head.rowH < 40 && head.right <= 360 - 8 && new Set(head.tops.map((t) => Math.round(t / 4))).size <= 2, JSON.stringify(head))
  const ends = days.filter((d) => weekend(d) && d !== clash), weeks = days.filter((d) => !weekend(d))
  await qEnd.click()
  await p.waitForTimeout(150)
  ok(`주말만: 주말 ${ends.length}일만 골라짐 (확정 근무와 겹치는 ${label(clash)}은 뺌)`, same(await picked(), ends), JSON.stringify(await picked()))
  ok("누른 버튼 진하게 + ✓ 톡 (0.2초) · aria-pressed", (await qEnd.getAttribute('aria-pressed')) === 'true' && ((await qEnd.getAttribute('class')) ?? '').includes('bg-brand-600') && ((await qEnd.locator('span').first().getAttribute('class').catch(() => '')) ?? '').includes('animate-pop') && (await qWeek.getAttribute('aria-pressed')) === 'false')
  ok("'확정된 근무가 있어 뺐어요' 줄은 그대로", one(await p.locator('[data-busy-off]').innerText().catch(() => '')).includes(`${label(clash)} 확정된 근무가 있어 뺐어요`))
  ok(`요약 '${ends.length}일 선택'`, one(await p.locator('p', { hasText: '일 선택' }).first().innerText().catch(() => '')).startsWith(`${ends.length}일 선택`))
  if (SHOTS) {
    const bx = await p.locator('label[data-day]').first().locator('xpath=ancestor::div[2]').boundingBox()
    if (bx) await p.screenshot({ path: `${SHOTS}/542-apply-quick.png`, clip: { x: 0, y: Math.max(0, bx.y - 16), width: 360, height: bx.height + 40 } }).catch(() => {})
  }
  await qWeek.click()
  await p.waitForTimeout(150)
  ok(`평일만: 평일 ${weeks.length}일만 골라짐`, same(await picked(), weeks), JSON.stringify(await picked()))
  ok('평일만 누르면 주말만은 풀림', (await qWeek.getAttribute('aria-pressed')) === 'true' && (await qEnd.getAttribute('aria-pressed')) === 'false')
  // 칩 하나를 바꾸면 둘 다 풀림
  await p.locator(`label[data-day="${weeks[0]}"]`).click()
  await p.waitForTimeout(100)
  ok('칩을 하나 바꾸면 빠르게 고르기 표시가 풀림', (await qWeek.getAttribute('aria-pressed')) === 'false' && (await qEnd.getAttribute('aria-pressed')) === 'false')
  // 요일 색
  const sat = days.find((d) => wd(d) === 6), sun = days.find((d) => wd(d) === 0), mon = days.find((d) => wd(d) === 1)
  const tone = async (d) => p.locator(`label[data-day="${d}"] [data-weekend]`).evaluate((el) => `${el.getAttribute('data-weekend')}|${el.className}|${el.textContent}`).catch(() => '')
  ok('토요일 칩: (토)만 파랑', (await tone(sat)).startsWith('sat|') && (await tone(sat)).includes('text-sky-600') && (await tone(sat)).endsWith('(토)'))
  ok('일요일 칩: (일)만 빨강', (await tone(sun)).startsWith('sun|') && (await tone(sun)).includes('text-rose-500') && (await tone(sun)).endsWith('(일)'))
  ok('평일 칩은 색 없음 · 칩 글자는 예전 그대로', (await p.locator(`label[data-day="${mon}"] [data-weekend]`).count()) === 0 && one(await p.locator(`label[data-day="${sat}"]`).innerText()).endsWith(label(sat)))
  ok('360px 옆으로 안 밀림 (지원 칸)', await noSide(p))
  // 주말만으로 지원 → 그 날들로 접수
  await qEnd.click()
  await p.getByRole('button', { name: /으로 지원하기/ }).click()
  await p.getByRole('button', { name: '한 번 더 누르면 지원돼요' }).click({ timeout: 4000 }).catch(() => {})
  await p.getByText('지원이 접수됐어요').first().waitFor({ timeout: 15000 }).catch(() => {})
  const [napp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${N}`)
  ok('주말만으로 지원하면 주말(겹치는 날 뺀)로 접수', same(napp?.available_dates ?? [], ends), JSON.stringify(napp?.available_dates))

  // ── 2. 지원 중: 근무 가능한 날 바꾸기 (DateChange)
  await rest(`applications?id=eq.${AP_APP}`, 'PATCH', { available_dates: [days[0]] })
  const a = await mk(AP)
  await a.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
  await a.getByText('📅 근무 가능한 날 바꾸기').click()
  const sum = a.locator('[data-dc-summary]')
  const dchip = (d) => a.locator(`label[data-dc-day="${d}"]`)
  await sum.waitFor({ timeout: 8000 }).catch(() => {})
  ok("처음: '날짜를 눌러 고르거나 빼 주세요' (흐린 글) · 저장 버튼 흐림", (await sum.getAttribute('data-dc-summary')) === 'same' && one(await sum.innerText()) === '날짜를 눌러 고르거나 빼 주세요' && (await a.locator('[data-dc-blocked]').count()) === 1)
  await a.locator('[data-dc-blocked]').click()
  await a.waitForTimeout(120)
  ok("바뀐 게 없는데 누르면 '바뀐 날이 없어요' + 흔들림 (서버로 안 보냄)", one(await sum.innerText()).startsWith('바뀐 날이 없어요') && ((await sum.getAttribute('class')) ?? '').includes('animate-shake') && a.url().endsWith(`/jobs/${J}`))
  await dchip(days[1]).click()
  await a.waitForTimeout(120)
  ok(`더한 날: '더하는 날 1일 · ${label(days[1])}' + 칩 ✓ 톡`, one(await a.locator('[data-dc-added]').innerText().catch(() => '')) === `더하는 날 1일 ${label(days[1])}` && (await dchip(days[1]).getAttribute('data-dc-state')) === 'add' && ((await dchip(days[1]).locator('[data-dc-check]').getAttribute('class').catch(() => '')) ?? '').includes('animate-pop'))
  ok(`가능한 날 2일 · ${short([days[0], days[1]])}`, one(await a.locator('[data-dc-left]').innerText().catch(() => '')) === `가능한 날 2일 · ${short([days[0], days[1]])}`)
  ok('바뀌면 요약이 톡 (0.2초)', ((await sum.getAttribute('class')) ?? '').includes('animate-pop') && ((await sum.getAttribute('class')) ?? '').includes('[animation-duration:200ms]'))
  await dchip(days[0]).click()
  await a.waitForTimeout(120)
  ok(`뺀 날: '빼는 날 1일 · ${label(days[0])}' + 칩 줄 긋기 (지원 중은 회색)`, one(await a.locator('[data-dc-removed]').innerText().catch(() => '')) === `빼는 날 1일 ${label(days[0])}` && ((await dchip(days[0]).locator('span').first().getAttribute('class')) ?? '').includes('line-through') && !((await dchip(days[0]).locator('span').first().getAttribute('class')) ?? '').includes('rose'))
  if (SHOTS) {
    const bx = await a.locator('[data-date-change]').boundingBox()
    if (bx) await a.screenshot({ path: `${SHOTS}/542-change-applied.png`, clip: { x: 0, y: Math.max(0, bx.y - 40), width: 360, height: bx.height + 52 } }).catch(() => {})
  }
  await dchip(days[1]).click()
  await a.waitForTimeout(120)
  ok("하나도 안 남으면 '근무 가능한 날을 하나 이상 골라 주세요.' (빨강)", (await sum.getAttribute('data-dc-summary')) === 'empty' && one(await a.locator('[data-dc-empty]').innerText()) === '근무 가능한 날을 하나 이상 골라 주세요.')
  await a.locator('[data-dc-blocked]').click()
  await a.waitForTimeout(600)
  const [apNow] = await rest(`applications?id=eq.${AP_APP}`)
  ok('남는 날이 없으면 보내지 않음 (지원서 그대로) + 흔들림', same(apNow?.available_dates ?? [], [days[0]]) && ((await sum.getAttribute('class')) ?? '').includes('animate-shake'), JSON.stringify(apNow?.available_dates))
  ok('360px 옆으로 안 밀림 (날 바꾸기)', await noSide(a))
  await dchip(days[2]).click(); await dchip(days[3]).click()
  await a.getByRole('button', { name: '바꾼 날로 저장' }).click()
  await a.getByText('근무 가능한 날을 바꿨어요').first().waitFor({ timeout: 15000 }).catch(() => {})
  const [apAfter] = await rest(`applications?id=eq.${AP_APP}`)
  ok('저장은 예전처럼: 고른 날로 바뀜', same(apAfter?.available_dates ?? [], [days[2], days[3]]), JSON.stringify(apAfter?.available_dates))

  // ── 3. 확정: 이날은 못 가요 (빼기만)
  const q = await mk(W)
  await q.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
  await q.getByText('📅 이날은 못 가요 · 근무일 빼기').click()
  const qs = q.locator('[data-dc-summary]')
  const qchip = (d) => q.locator(`label[data-dc-day="${d}"]`)
  await qs.waitFor({ timeout: 8000 }).catch(() => {})
  ok("확정 처음: '못 오는 날을 눌러 체크를 풀어 주세요'", one(await qs.innerText()) === '못 오는 날을 눌러 체크를 풀어 주세요')
  await qchip(days[2]).click()
  await q.waitForTimeout(120)
  const left6 = days.filter((d) => d !== days[2])
  ok(`'빼는 날 1일 · ${label(days[2])}' (빨강)`, one(await q.locator('[data-dc-removed]').innerText().catch(() => '')) === `빼는 날 1일 ${label(days[2])}` && ((await q.locator('[data-dc-removed]').getAttribute('class')) ?? '').includes('text-rose-700'))
  ok(`'남는 근무일 6일 · ${short(left6)}' + '저장하면 담당자에게 바로 알림이 가요'`, one(await q.locator('[data-dc-left]').innerText().catch(() => '')) === `남는 근무일 6일 · ${short(left6)}` && one(await qs.innerText()).includes('저장하면 담당자에게 바로 알림이 가요'))
  const cls = (await qchip(days[2]).locator('span').first().getAttribute('class')) ?? ''
  ok('푼 날 칩: 빨간 줄 긋기', (await qchip(days[2]).getAttribute('data-dc-state')) === 'off' && cls.includes('line-through') && cls.includes('border-rose-300') && cls.includes('bg-rose-50'))
  if (SHOTS) {
    const bx = await q.locator('[data-date-change]').boundingBox()
    if (bx) await q.screenshot({ path: `${SHOTS}/542-change-approved.png`, clip: { x: 0, y: Math.max(0, bx.y - 40), width: 360, height: bx.height + 52 } }).catch(() => {})
  }
  for (const d of left6) await qchip(d).click()
  await q.waitForTimeout(120)
  ok("다 풀면 '남은 날을 모두 빼려면 아래 ‘근무를 못 하게 됐어요’로 취소해 주세요.'", one(await q.locator('[data-dc-empty]').innerText().catch(() => '')) === '남은 날을 모두 빼려면 아래 ‘근무를 못 하게 됐어요’로 취소해 주세요.' && (await q.locator('[data-dc-blocked]').count()) === 1)
  for (const d of left6) await qchip(d).click()
  await q.locator('input[name=reason][maxlength="100"]').fill('셋째 날 병원')
  await q.getByRole('button', { name: '바꾼 날로 저장' }).click()
  await q.getByText(`${label(days[2])} 근무를 뺐어요`).first().waitFor({ timeout: 15000 }).catch(() => {})
  const [wapp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  ok('저장: 그날만 빠지고 확정 그대로', same(wapp?.available_dates ?? [], left6) && wapp?.status === 'approved', JSON.stringify(wapp?.available_dates))
  const msgs = await rest(`messages?thread_user_id=eq.${W}`)
  ok('담당자 알림 그대로 (날짜·사유)', (msgs ?? []).some((m) => m.body.startsWith('⚠️ 근무일 취소') && m.body.includes(label(days[2])) && m.body.includes('사유: 셋째 날 병원')))
  ok('360px 옆으로 안 밀림 (확정 날 빼기)', await noSide(q))

  // ── 4. 움직임 줄이기: 톡·흔들림 없음
  const r = await mk(AP, { reducedMotion: 'reduce' })
  await r.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
  await r.getByText('📅 근무 가능한 날 바꾸기').click()
  await r.locator(`label[data-dc-day="${days[4]}"]`).click()
  await r.waitForTimeout(100)
  const anim = await r.evaluate(() => [document.querySelector('[data-dc-summary]'), document.querySelector('[data-dc-check]')].map((el) => (el ? getComputedStyle(el).animationName : 'missing')))
  ok('움직임 줄이기: 요약·✓ 움직임 없음', anim.every((x) => x === 'none'), JSON.stringify(anim))

  // ── 5. 이틀짜리 행사: 빠르게 고르기 없음
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: days[0], end_date: days[1] })
  const t = await mk(N2)
  await t.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
  await t.locator('input[name=dates]').first().waitFor({ state: 'attached', timeout: 15000 }).catch(() => {})
  ok("이틀짜리: '주말만 · 평일만' 없음 ('모두 선택'은 그대로)", (await t.locator('[data-days-quick]').count()) === 0 && (await t.locator('[data-days-all]').count()) === 1)

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
