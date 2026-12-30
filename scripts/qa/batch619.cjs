// 묶음 619 (사용자 요청 2026-12-22 "공고에 여러가지 속성이 필요할꺼같아 … 용어는 통일하고 지원자들이 간단히 어떤 일을 하는지 정리 가능하게 해줘")
// 공고 '일 특징' 칩 (용어 한곳: 힘쓰는 일 · 체력 필요 · 오래 서 있는 일 · 기술 필요 · 친절한 응대 · 아이 좋아하는 분 …)
//   - 공고 수정 '기본 정보' 업무내용 아래 칩 10개 · 누르면 켜짐(✓ 톡) · 5개까지 (다 차면 나머지 흐리게 + 안내) · 다시 누르면 꺼짐
//   - '기술 필요'를 켜면 분야 칸이 열림 (예: 음향) · 저장은 추가 조건 안 '일 특징' 한 줄 (새 DB 칸 없음) · 추가 조건 목록에는 안 보임
//   - 서버는 정해진 목록만 · 5개까지 (꾸민 값 'evil'·6개째는 버림) · 다 끄면 그 줄을 뺌 · 다른 추가 조건(식사)은 그대로
//   - 지원자 공고 화면: '일 특징' 줄에 칩 (기술 필요 · 음향) · '무슨 일인지 자세히' 누르면 칩마다 한 줄 설명 · 아래 조건 목록에 같은 줄 없음
//   - 홈 카드: 칩 3개 + '외 n' · 기술은 '기술(음향)' · 특징 없는 공고는 줄 없음
//   - 새 공고 '지난 공고 조건'에 '일 특징' 안 들어감 · 360px 옆 밀림 없음 · 움직임 줄이기면 톡 없음
// 회사별 자료 분리 점검 50: 다른 회사 대표 · 회원이 아닌 회사 쿠키를 꾸민 경우 → 우리 공고 수정 화면(칩·제목)이 안 보임
//   (대조: 그 회사 대표는 자기 공고 수정 화면에서 칩을 봄)
// node scripts/qa/batch619.cjs <default 앱> <default 가짜> <shots>
// ✏️ 사용자 요청 2026-12-22 (새 파일)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6190000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const [JT, JN, JX] = [1, 2, 3].map((n) => id('cccccccc', n))
const TITLE = { [JT]: '특징 행사619', [JN]: '특징 없음619', [JX]: '남의 행사619' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const TRAIT = (j) => (j.conditions ?? []).find((c) => c.label === '일 특징')?.value ?? null

;(async () => {
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const jobs = []

  // ── 준비: 보통 관리자 N (C1) · 다른 회사 대표 O (C3) ──
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사619', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자619', phone: '01061900001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표619', phone: '01061900002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  const coName = { [C1]: c1.company_name, [C3]: '남의회사619' }
  const mkJob = async (jid, co, o) => {
    await rest('jobs', 'POST', {
      ...jb, id: jid, company_id: co, company: { company_name: coName[co], verified: true }, title: TITLE[jid], created_by: co === C3 ? O : N,
      // ✏️ 정기 개선 2026-12-31 07:35: 시험 공고 날짜(3일 뒤)가 2027년으로 넘어가 2027 최저임금 서버 확인에 걸림 → 시험용 시급만 10,700원 (예전: hourly_wage: 10320)
      status: 'open', start_date: kday(3), end_date: kday(3), start_time: '10:00:00', end_time: '18:00:00', pay_type: 'hourly', hourly_wage: 10700, headcount: 8,
      hidden_fields: [], required_docs: [], applications: [], attendance: [], created_at: at, audience: 'worker', location_name: `${TITLE[jid]} 행사장`, ...o,
    })
    jobs.push(jid)
  }
  await mkJob(JT, C1, { conditions: [{ label: '식사', value: '점심 도시락 제공' }] })
  await mkJob(JN, C1, { conditions: [], start_date: kday(4), end_date: kday(4) })
  await mkJob(JX, C3, { conditions: [{ label: '일 특징', value: '🧒 아이 좋아하는 분' }] })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const EDIT = (jid) => `${D}/admin/jobs/${jid}/edit`
  const pressed = (p) => p.locator('[data-trait][aria-pressed="true"]').evaluateAll((es) => es.map((e) => e.getAttribute('data-trait')))
  const condLabels = (p) => p.locator('input[data-cond$="-label"]').evaluateAll((es) => es.map((e) => e.value))
  const save = async (p, jid) => {
    await p.locator('#job-form button[type="submit"]').first().click()
    await p.waitForURL(new RegExp(`/admin/jobs/${jid}(\\?|$)`), { timeout: 20000 }).catch(() => {})
    await wait(300)
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }

  try {
    // ── 1. 회사별 자료 분리 점검 50 ──
    const x = await mk(O, { company: C3 })
    await x.goto(EDIT(JT), { waitUntil: 'networkidle' }).catch(() => {})
    ok('다른 회사 대표: 우리 공고 수정 화면(칩·제목) 안 보임', (await x.locator('[data-traits]').count()) === 0 && !one(await x.locator('body').innerText().catch(() => '')).includes(TITLE[JT]))
    await x.goto(EDIT(JX), { waitUntil: 'networkidle' })
    ok("대조: 그 회사 대표는 자기 공고에서 칩을 봄 ('아이 좋아하는 분' 켜짐)", JSON.stringify(await pressed(x)) === '["kids"]')
    await x.context().close()
    const f = await mk(O, { company: C1 }) // 회원이 아닌 회사 쿠키를 꾸밈
    await f.goto(EDIT(JT), { waitUntil: 'networkidle' }).catch(() => {})
    ok('회사 쿠키를 꾸며도: 우리 공고 수정 화면 안 보임', (await f.locator('[data-traits]').count()) === 0 && !one(await f.locator('body').innerText().catch(() => '')).includes(TITLE[JT]))
    await f.context().close()

    // ── 2. 관리자 공고 수정: 칩 고르기 (360px) ──
    const ad = await mk(N, { company: C1 })
    await ad.goto(EDIT(JT), { waitUntil: 'networkidle' })
    const box = ad.locator('[data-traits]')
    await box.scrollIntoViewIfNeeded()
    const chips = await ad.locator('[data-trait]').evaluateAll((es) => es.map((e) => e.textContent.trim()))
    ok("칩 10개 · 같은 말 (💪힘쓰는 일 · 🏃체력 필요 · ⏳오래 서 있는 일 · 🔧기술 필요 · 😊친절한 응대 · 🧒아이 좋아하는 분 …)", chips.length === 10 && ['💪힘쓰는 일', '🏃체력 필요', '⏳오래 서 있는 일', '🔧기술 필요', '😊친절한 응대', '🧒아이 좋아하는 분'].every((t, i) => chips[i] === t), JSON.stringify(chips))
    ok("처음: 하나도 안 켜짐 · '0/5' · 기술 분야 칸 없음", (await pressed(ad)).length === 0 && one(await ad.locator('[data-traits-count]').innerText()) === '0/5' && (await ad.locator('[data-trait-skill-box]').count()) === 0)
    ok("추가 조건 목록에 '식사'만 (일 특징 줄 없음)", JSON.stringify(await condLabels(ad)) === '["식사"]', JSON.stringify(await condLabels(ad)))
    await ad.locator('[data-trait="power"]').click()
    await ad.locator('[data-trait="skill"]').click()
    const tick = ad.locator('[data-trait="power"] span').last()
    ok("누르면 켜짐 (진한 색) · ✓ 톡 (0.25초)", (await pressed(ad)).join() === 'power,skill' && (await tick.innerText()) === '✓' && (await tick.evaluate((e) => getComputedStyle(e).animationName)) === 'pop' && (await tick.evaluate((e) => getComputedStyle(e).animationDuration)) === '0.25s')
    ok("'기술 필요'를 켜면 분야 칸이 열림 · '2/5'", (await ad.locator('[data-trait-skill-box] input[name="trait_skill"]').isVisible()) && one(await ad.locator('[data-traits-count]').innerText()) === '2/5')
    await ad.locator('input[name="trait_skill"]').fill('음향')
    for (const k of ['stamina', 'stand', 'kind']) await ad.locator(`[data-trait="${k}"]`).click()
    ok("5개 고르면 나머지는 흐리게 (못 누름) · '5/5' · 안내 '5개까지 고를 수 있어요'", (await ad.locator('[data-trait="kids"]').isDisabled()) && one(await ad.locator('[data-traits-count]').innerText()) === '5/5' && one(await box.innerText()).includes('5개까지 고를 수 있어요'))
    await ad.locator('[data-trait="kind"]').click()
    ok("다시 누르면 꺼짐 · '4/5' · 나머지 다시 누를 수 있음", (await pressed(ad)).join() === 'power,stamina,stand,skill' && !(await ad.locator('[data-trait="kids"]').isDisabled()))
    const fit = await ad.locator('[data-trait]').evaluateAll((es) => { const r = es[0].parentElement.getBoundingClientRect(); return es.every((e) => { const b = e.getBoundingClientRect(); return b.left >= r.left - 0.5 && b.right <= r.right + 0.5 && e.scrollWidth <= e.clientWidth + 1 }) })
    ok('360px: 칩이 줄 안에 · 글자가 칸 밖으로 안 나감 · 옆 밀림 없음', fit && (await noSide(ad)))
    if (SHOTS) await box.screenshot({ path: `${SHOTS}/619-picker.png` })
    let saved = await save(ad, JT)
    ok("저장: '일 특징' 한 줄 (목록 순서 · 기술 분야 괄호) · 식사는 그대로", TRAIT(saved) === '💪 힘쓰는 일 · 🏃 체력 필요 · ⏳ 오래 서 있는 일 · 🔧 기술 필요(음향)' && saved.conditions.some((c) => c.label === '식사' && c.value === '점심 도시락 제공'), JSON.stringify(saved?.conditions))
    await ad.goto(EDIT(JT), { waitUntil: 'networkidle' })
    ok("다시 열면: 4개 켜진 채 · 분야 '음향' · 추가 조건 목록엔 '식사'만", (await pressed(ad)).join() === 'power,stamina,stand,skill' && (await ad.locator('input[name="trait_skill"]').inputValue()) === '음향' && JSON.stringify(await condLabels(ad)) === '["식사"]')

    // ── 3. 지원자 공고 화면 ──
    const wk = await mk(W)
    await wk.goto(`${D}/jobs/${JT}`, { waitUntil: 'networkidle' })
    const row = wk.locator('[data-job-traits]')
    const wchips = await wk.locator('[data-job-trait]').evaluateAll((es) => es.map((e) => e.textContent.replace(/\s+/g, ' ').trim()))
    ok("'일 특징' 줄에 칩 4개 (기술 필요 · 음향)", wchips.length === 4 && wchips[3] === '🔧기술 필요· 음향' && wchips[0] === '💪힘쓰는 일', JSON.stringify(wchips))
    ok("칩 톡 (pop 0.25초) · 아래 조건 목록에 같은 줄 없음 · 식사 줄은 있음", (await wk.locator('[data-job-trait]').first().evaluate((e) => getComputedStyle(e).animationName)) === 'pop' && (await wk.locator('dt', { hasText: /^일 특징$/ }).count()) === 1 && (await wk.locator('dt', { hasText: /^식사$/ }).count()) === 1 && !one(await wk.locator('main').innerText()).includes('힘쓰는 일 · 🏃'))
    const more = wk.locator('[data-job-traits-more]')
    ok("'무슨 일인지 자세히'는 접힌 채", (await more.evaluate((e) => e.open)) === false)
    await more.locator('summary').click()
    await wait(350)
    ok('누르면 칩마다 한 줄 설명 (무거운 짐을 나르고 옮겨요 …)', (await more.evaluate((e) => e.open)) && one(await more.innerText()).includes('무거운 짐을 나르고 옮겨요') && one(await more.innerText()).includes('전기·음향 같은 기술이 있으면 좋아요'))
    ok('360px: 옆 밀림 없음', await noSide(wk))
    if (SHOTS) await row.locator('xpath=ancestor::div[1]').screenshot({ path: `${SHOTS}/619-job.png` }).catch(() => {})

    // ── 4. 홈 카드 ──
    await wk.goto(`${D}/`, { waitUntil: 'networkidle' })
    const card = wk.locator(`a[href="/jobs/${JT}"]`).first()
    await card.scrollIntoViewIfNeeded().catch(() => {})
    const ct = card.locator('[data-card-traits]')
    ok("홈 카드: 칩 3개 + '외 1'", (await ct.locator('span[title]').count()) === 3 && one(await ct.innerText()).endsWith('외 1'), one(await ct.innerText().catch(() => '')))
    ok('특징 없는 공고 카드는 칩 줄 없음', (await wk.locator(`a[href="/jobs/${JN}"] [data-card-traits]`).count()) === 0)
    const cfit = await ct.evaluate((e) => { const c = e.closest('a').getBoundingClientRect(); return [...e.children].every((k) => k.getBoundingClientRect().right <= c.right + 0.5) })
    ok('홈 카드: 칩이 카드 안에 · 옆 밀림 없음', cfit && (await noSide(wk)))
    if (SHOTS) await card.screenshot({ path: `${SHOTS}/619-card.png` })
    // 기술이 앞 3개에 들면 '기술(음향)'
    await rest(`jobs?id=eq.${JT}`, 'PATCH', { conditions: [{ label: '식사', value: '점심 도시락 제공' }, { label: '일 특징', value: '🔧 기술 필요(음향) · 😊 친절한 응대' }] })
    await wk.goto(`${D}/`, { waitUntil: 'networkidle' })
    const ct2 = wk.locator(`a[href="/jobs/${JT}"] [data-card-traits]`).first()
    const c2 = await ct2.locator('span[title]').evaluateAll((es) => es.map((e) => e.textContent.trim()))
    ok("홈 카드: 기술은 '기술(음향)' · 외 n 없음", JSON.stringify(c2) === '["🔧기술(음향)","😊친절한 응대"]' && !one(await ct2.innerText()).includes('외'), JSON.stringify(c2))
    // 분야에 다른 칩 이름('운전')을 적어도 그 칩으로 잘못 읽지 않음 (괄호 안은 분야로만)
    await rest(`jobs?id=eq.${JT}`, 'PATCH', { conditions: [{ label: '식사', value: '점심 도시락 제공' }, { label: '일 특징', value: '🔧 기술 필요(운전) · 😊 친절한 응대' }] })
    await wk.goto(`${D}/`, { waitUntil: 'networkidle' })
    const c3 = await wk.locator(`a[href="/jobs/${JT}"] [data-card-traits] span[title]`).evaluateAll((es) => es.map((e) => e.textContent.trim()))
    ok("분야 '운전'은 🚗 운전 칩으로 안 읽힘", JSON.stringify(c3) === '["🔧기술(운전)","😊친절한 응대"]', JSON.stringify(c3))
    await rest(`jobs?id=eq.${JT}`, 'PATCH', { conditions: [{ label: '식사', value: '점심 도시락 제공' }, { label: '일 특징', value: '🔧 기술 필요(음향) · 😊 친절한 응대' }] })
    await wk.context().close()

    // ── 5. 서버: 정해진 목록만 · 5개까지 · 다 끄면 줄 빠짐 ──
    await ad.goto(EDIT(JT), { waitUntil: 'networkidle' })
    ok("저장된 글을 다시 읽음 (기술·친절 켜짐 · '음향')", (await pressed(ad)).join() === 'skill,kind' && (await ad.locator('input[name="trait_skill"]').inputValue()) === '음향')
    await ad.evaluate(() => { const f = document.querySelector('#job-form'); for (const v of ['evil', 'power', 'stamina', 'stand', 'kids', 'outdoor']) { const i = document.createElement('input'); i.type = 'hidden'; i.name = 'traits'; i.value = v; f.appendChild(i) } })
    saved = await save(ad, JT)
    ok("꾸민 값 'evil'은 버림 · 5개까지만 (목록 순서)", TRAIT(saved) === '💪 힘쓰는 일 · 🏃 체력 필요 · ⏳ 오래 서 있는 일 · 🔧 기술 필요(음향) · 😊 친절한 응대', TRAIT(saved))
    await ad.goto(EDIT(JT), { waitUntil: 'networkidle' })
    for (const k of await pressed(ad)) await ad.locator(`[data-trait="${k}"]`).click()
    saved = await save(ad, JT)
    ok("다 끄고 저장: '일 특징' 줄 빠짐 · 식사는 그대로", TRAIT(saved) === null && JSON.stringify(saved.conditions) === JSON.stringify([{ label: '식사', value: '점심 도시락 제공' }]), JSON.stringify(saved?.conditions))
    // 새 공고 '지난 공고 조건'에 '일 특징'이 안 들어감
    await rest(`jobs?id=eq.${JT}`, 'PATCH', { conditions: [{ label: '식사', value: '점심 도시락 제공' }, { label: '일 특징', value: '💪 힘쓰는 일' }], created_at: new Date().toISOString() })
    await ad.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    const recentText = one(await ad.locator('body').innerText())
    ok("새 공고: 칩 0/5 · '지난 공고 조건'에 '일 특징' 없음", one(await ad.locator('[data-traits-count]').innerText()) === '0/5' && !/지난 공고 조건[^\n]*일 특징/.test(recentText))
    await ad.context().close()

    // ── 6. 움직임 줄이기 ──
    const rm = await mk(W, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/jobs/${JT}`, { waitUntil: 'networkidle' })
    ok('움직임 줄이기: 공고 화면 칩 톡 없음', (await rm.locator('[data-job-trait]').first().evaluate((e) => getComputedStyle(e).animationName)) === 'none')
    await rm.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok('움직임 줄이기: 홈 카드 칩 톡 없음', (await rm.locator(`a[href="/jobs/${JT}"] [data-card-traits] span[title]`).first().evaluate((e) => getComputedStyle(e).animationName)) === 'none')
    await rm.context().close()
    const rma = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await rma.goto(EDIT(JN), { waitUntil: 'networkidle' })
    await rma.locator('[data-trait="kids"]').click()
    ok("움직임 줄이기: 고를 때 ✓ 톡 없음", (await rma.locator('[data-trait="kids"] span').last().evaluate((e) => getComputedStyle(e).animationName)) === 'none')
    await rma.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const y of ((await rest('messages')) ?? []).filter((m) => jobs.includes(m.job_id))) await rest(`messages?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of jobs) await rest(`jobs?id=eq.${y}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`audit_logs?company_id=eq.${C3}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('audit_logs')) ?? []).filter((a) => jobs.includes(a.target_id) || [N, O].includes(a.actor_id))) await rest(`audit_logs?id=eq.${y.id}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch619: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
