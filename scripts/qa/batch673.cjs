// 묶음 673 (사용자 요청 2026-12-29 "아니 내가 원한거는 종료시간을 알수 없는경우를 공고를 내고싶어서 그럼" · "출퇴근 기록으로 정리 계약상 법률위반여부가 필요")
// 끝나는 시간 모르는 공고 ('행사 끝날 때까지') — 새 DB 칸 없이 추가 조건 '종료 시각: 행사 끝날 때까지' 한 줄 (정확히 이 줄만 셈)
//  ① 계산 (코드 그대로): 예정 종료(18:00)에서 자르지 않고 출퇴근 기록대로 · 연장 확인 안 물음 · 1분 단위 / 대조: 보통 공고는 예전처럼 18:00에서 자르고 연장 확인
//     · 일정 글 '10:00 ~ 끝날 때까지 (예정 18:00)' · 밤샘은 '예정 다음날 02:00' · 관리자가 직접 쓴 '종료 시각' 줄은 안 건드림 · 15줄이 차도 역할·특징 줄은 남김
//  ② 공고 수정 (360px): '끝나는 시간을 몰라요' 체크 → '예정 종료 *' · 안내 0.25초 톡 · 계산 단위 '1분 단위' 고정 · 하루 예상 글 · 일급제면 노란 줄 + '시급제로 바꾸기'
//     · 저장 → 그 줄 1개 · 계산 단위 1 · 식사·관리자 '종료 시각' 줄 그대로 · 다시 열면 체크됨 · 추가 조건 칸엔 그 줄 안 보임
//     · 일급제로 저장하면 막힘 (DB 그대로) · 체크 풀고 저장 → 그 줄만 빠짐
//  ③ 근무자 공고 화면: '⏳ 끝나는 시간은 행사에 따라 달라요 · 일한 시간만큼 기록대로 받아요' + 급여 상자 '끝날 때까지 (예정 18:00) 기준' · 조건 목록에 같은 줄 없음 / 대조: 보통 공고 그대로
//  ④ 계약서 근로시간: '10:00 ~ 행사 종료 시까지 (예정 종료 18:00) · 실제 종료가 예정과 다르면 출퇴근 기록에 따라 …' / 대조: 보통 공고 '10:00 ~ 18:00'
//  ⑤ 맨 위 근무 종료 안내: 예정 종료가 지나도 바로 안 뜸 · 담당자가 근무 종료 버튼을 보내면 뜸 · 3시간 지나면 뜸 / 대조: 보통 공고는 바로 뜸
//  ⑥ 회사별 자료 분리: 다른 회사 대표 · 꾸민 회사 쿠키 → 우리 공고 수정 화면(체크 칸·제목) 안 보임
// 가짜 DB 자료만 씀 (실제 DB 안 건드림 · 새로 만든 사람은 전화번호 없음) · 끝나면 만든 자료 지움
// node scripts/qa/batch673.cjs <default 앱> <default 가짜> <shots>
// ✏️ 사용자 요청 2026-12-29 (새 파일)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const os = require('node:os')
const { execSync } = require('node:child_process')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const RUN = Math.floor(Math.random() * 0xffff)
const id = (p, n) => `${p}-0000-4000-8000-${(0x673000000000 + RUN * 0x100 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4, 5].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P4, P5] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['열림가673', '보통나673', '세시간다673', '구경라673', '버튼마673'][i]]))
const [JE, JF, JN, JP, JQ, JR, JS] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('cccccccc', n))
const TITLE = { [JE]: '수정할 행사673', [JF]: '끝날때까지 행사673', [JN]: '보통 행사673', [JP]: '오늘 열림673', [JQ]: '오늘 보통673', [JR]: '오늘 세시간673', [JS]: '오늘 버튼673' }
const OPEN = { label: '종료 시각', value: '행사 끝날 때까지' }
const MINE = { label: '종료 시각', value: '18시쯤 (관리자 메모)' }
const MEAL = { label: '식사', value: '점심 도시락 제공' }
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const openOf = (cs) => (cs ?? []).filter((c) => c?.label === OPEN.label && c?.value === OPEN.value).length

;(async () => {
  // ══ ① 계산 · 글 (코드 그대로 묶어서 부름) ══
  {
    const U = fs.mkdtempSync(path.join(os.tmpdir(), 'b673-'))
    let lib = null
    try {
      execSync(`npx --yes esbuild src/lib/pay.ts src/lib/docs.ts src/lib/endOpen.ts --bundle --platform=node --format=cjs --outdir=${U} --log-level=error`, { cwd: path.join(__dirname, '..', '..'), stdio: 'pipe' })
      lib = { pay: require(path.join(U, 'pay.js')), docs: require(path.join(U, 'docs.js')), eo: require(path.join(U, 'endOpen.js')) }
    } catch (e) { ok('계산 코드 묶기 (esbuild)', false, String(e.message).slice(0, 120)) }
    if (lib) {
      const { calcDay } = lib.pay, { scheduleText } = lib.docs, { isEndOpen, withEndOpen, withoutEndOpen } = lib.eo
      const rule = { pay_type: 'hourly', hourly_wage: 10320, daily_wage: null, break_mode: 'auto', break_minutes: 0, round_unit: 1, early_clamp: false, start_time: '10:00:00', end_time: '18:00:00', day_times: null, premium_enabled: false, allowance: 0, tax_type: 'daily', employment_insurance: true }
      const at = (i, o) => ({ work_date: '2026-12-20', clock_in: new Date(`2026-12-20T${i}:00+09:00`).toISOString(), clock_out: new Date(`2026-12-20T${o}:00+09:00`).toISOString(), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, ot_minutes: 0, ot_status: null, sched_start: null, sched_end: null })
      const open = calcDay({ ...rule, conditions: [MEAL, OPEN] }, at('10:00', '20:07'))
      const plain = calcDay({ ...rule, conditions: [MEAL] }, at('10:00', '20:07'))
      ok('끝날 때까지 공고: 20:07에 끝나면 20:07까지 인정 (10시간 7분 − 휴게 1시간 = 547분, 1분 단위)', open.paidMin === 547 && open.spanMin === 607, `span ${open.spanMin} paid ${open.paidMin}`)
      ok('끝날 때까지 공고: 연장 확인을 묻지 않음 (예정 뒤 시간 0 · 확인 대기 없음)', open.afterMin === 0 && open.otOpen === false, `after ${open.afterMin} open ${open.otOpen}`)
      ok('대조 · 보통 공고: 예전처럼 18:00에서 자르고 연장 확인 (8시간 − 휴게 30분 = 450분 · 127분 확인 대기)', plain.paidMin === 450 && plain.afterMin === 127 && plain.otOpen === true, `paid ${plain.paidMin} after ${plain.afterMin}`)
      ok('기본 급여도 기록대로 더 많음', open.basePay > plain.basePay, `${open.basePay} > ${plain.basePay}`)
      const early = calcDay({ ...rule, conditions: [OPEN] }, at('10:00', '16:00'))
      ok('예정보다 일찍 끝나도 기록대로 (6시간 − 휴게 30분 = 330분)', early.paidMin === 330, `paid ${early.paidMin}`)
      ok("일정 글: '10:00 ~ 끝날 때까지 (예정 18:00)'", scheduleText({ start_time: '10:00:00', end_time: '18:00:00', conditions: [OPEN] }) === '10:00 ~ 끝날 때까지 (예정 18:00)')
      ok("밤샘: '22:00 ~ 끝날 때까지 (예정 다음날 02:00)'", scheduleText({ start_time: '22:00:00', end_time: '02:00:00', conditions: [OPEN] }) === '22:00 ~ 끝날 때까지 (예정 다음날 02:00)')
      ok("대조 · 보통 공고 글 그대로 '10:00 ~ 18:00'", scheduleText({ start_time: '10:00:00', end_time: '18:00:00', conditions: [MEAL] }) === '10:00 ~ 18:00')
      ok("관리자가 직접 쓴 '종료 시각: 18시쯤'은 끝날 때까지 공고가 아님", !isEndOpen({ conditions: [MINE] }) && scheduleText({ start_time: '10:00:00', end_time: '18:00:00', conditions: [MINE] }) === '10:00 ~ 18:00')
      const on = withEndOpen([MEAL, MINE], true)
      ok("켜기: 맨 끝에 그 줄 1개 · 식사·관리자 줄 그대로", on.length === 3 && openOf(on) === 1 && on[1].value === MINE.value && on[0].value === MEAL.value)
      ok('두 번 켜도 1개', openOf(withEndOpen(on, true)) === 1 && withEndOpen(on, true).length === 3)
      const off = withEndOpen(on, false)
      ok('끄기: 그 줄만 빠짐 (관리자 줄 그대로)', off.length === 2 && openOf(off) === 0 && off[1].value === MINE.value && withoutEndOpen(on).length === 2)
      const full = [...Array.from({ length: 13 }, (_, i) => ({ label: `조건${i}`, value: `값${i}` })), { label: '역할', value: '설치' }, { label: '일 특징', value: 'power' }]
      const f2 = withEndOpen(full, true)
      ok('15줄이 차 있어도: 15줄 안 · 역할·특징 줄은 남기고 보통 줄 하나만 뺌', f2.length === 15 && openOf(f2) === 1 && f2.some((c) => c.label === '역할') && f2.some((c) => c.label === '일 특징') && !f2.some((c) => c.label === '조건12'), JSON.stringify(f2.map((c) => c.label).slice(-4)))
    }
    try { fs.rmSync(U, { recursive: true, force: true }) } catch {}
  }

  const now = kmin()
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [], apps = [], atts = [], msgs = [], docs = [], tpls = []

  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사673', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자673', phone: null, is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표673', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const uid of PS)
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: null, emergency_phone: null, nickname: null, photo_at: null, bank_account_enc: null, careers: [], is_super: false, created_at: '2026-09-01T00:00:00Z' })
  // ✏️ 사용자 요청 2026-12-30 (2027년 최저임금 서버 확인): kday(2)가 2027년이 될 수 있어 공고 시급을 10,700원 이상으로 (예전: hourly_wage: 10320)
  const pay = { pay_type: 'hourly', hourly_wage: 10800, daily_wage: null, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', early_clamp: false, audience: 'worker', headcount: 8, pay_day: null, required_docs: [], applications: [], attendance: [], hidden_fields: [], created_at: at, lat: null, lng: null, gps_required: false, gps_radius_m: 300, day_times: null, manager_name: null, manager_phone: null, contract_method: 'paper' }
  const full = {}
  const mkJob = async (jid, o) => {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: C1, company: { company_name: c1.company_name, verified: true }, title: TITLE[jid], created_by: N, status: 'open', start_time: '10:00:00', end_time: '18:00:00', round_unit: 30, conditions: [], ...o })
    jobs.push(jid)
    full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
  }
  await mkJob(JE, { start_date: kday(3), end_date: kday(3), conditions: [MEAL, MINE] })
  await mkJob(JF, { start_date: kday(2), end_date: kday(2), conditions: [MEAL, OPEN], round_unit: 1 })
  await mkJob(JN, { start_date: kday(2), end_date: kday(2), conditions: [MEAL] })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, later = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript((lt) => { try { sessionStorage.setItem('photo-prompt-later', '1'); if (lt) sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} }, later)
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = async (p, name, loc, pad = 16) => {
    if (!SHOTS) return
    try {
      if (loc) await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      const bx = loc ? await loc.boundingBox() : null
      await p.screenshot({ path: path.join(SHOTS, `${name}.png`), ...(bx ? { clip: { x: 0, y: Math.max(0, bx.y - pad), width: 360, height: Math.min(740, bx.height + pad * 2) } } : {}) })
    } catch {}
  }
  const EDIT = (jid) => `${D}/admin/jobs/${jid}/edit`
  const openFolds = (p) => p.evaluate(() => document.querySelectorAll('details').forEach((d) => { d.open = true }))
  const setSel = (p, name, v) => p.evaluate(([n, val]) => {
    const el = document.querySelector(`select[name="${n}"]`)
    if (!el) return false
    Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value').set.call(el, val)
    el.dispatchEvent(new Event('change', { bubbles: true }))
    return true
  }, [name, v])
  const save = async (p, jid) => {
    await p.locator('#job-form button[type="submit"]').first().click()
    await p.waitForURL(new RegExp(`/admin/jobs/${jid}(\\?|$)`), { timeout: 20000 }).catch(() => {})
    await wait(300)
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const endLabel = (p) => p.locator('input[name=end_time]').evaluate((e) => e.closest('label, div')?.parentElement?.textContent ?? '').then(one).catch(() => '')

  try {
    // ══ ⑥ 회사별 자료 분리 ══
    {
      const x = await mk(O, { company: C3 })
      await x.goto(EDIT(JE), { waitUntil: 'networkidle' }).catch(() => {})
      ok('다른 회사 대표: 우리 공고 수정 화면(체크 칸·제목) 안 보임', (await x.locator('[data-end-open-row]').count()) === 0 && !one(await x.locator('body').innerText().catch(() => '')).includes(TITLE[JE]))
      await x.context().close()
      const f = await mk(O, { company: C1 })
      await f.goto(EDIT(JE), { waitUntil: 'networkidle' }).catch(() => {})
      ok('회사 쿠키를 꾸며도: 우리 공고 수정 화면 안 보임', (await f.locator('[data-end-open-row]').count()) === 0 && !one(await f.locator('body').innerText().catch(() => '')).includes(TITLE[JE]))
      await f.context().close()
    }

    // ══ ② 공고 수정 ══
    {
      const p = await mk(N, { company: C1 })
      await p.goto(EDIT(JE), { waitUntil: 'networkidle' })
      await openFolds(p)
      const box = p.locator('input[name=end_open]')
      ok('처음: 체크 안 됨 · 종료 시각 칸 이름 그대로', !(await box.isChecked().catch(() => true)) && /종료 시각 \*/.test(await endLabel(p)), await endLabel(p))
      ok('처음: 계산 단위 고르기 칸 있음 (예전 그대로)', (await p.locator('select[name=round_unit]').count()) >= 1 && (await p.locator('[data-round-open-box]').count()) === 0)
      await shot(p, 'e673-before', p.locator('[data-end-open-row]'), 60)
      await box.check()
      await wait(150)
      ok("체크하면: '예정 종료 *' · '대략이라도 적어요'", /예정 종료 \*/.test(await endLabel(p)) && /대략이라도 적어요/.test(await endLabel(p)), await endLabel(p))
      const note = p.locator('[data-end-open-note]')
      ok("안내: '실제 끝난 시각까지 출퇴근 기록대로 계산해요 · 1분 단위 · 시급제만' + 0.25초 톡", /출퇴근 기록대로 계산해요 · 1분 단위 · 시급제만/.test(one(await note.textContent().catch(() => ''))) && /pop 0\.25s/.test(await anim(note)), await anim(note))
      ok("계산 단위: 고르기 칸 대신 '1분 단위' (값이 안 넘어감)", (await p.locator('select[name=round_unit]').count()) === 0 && /1분 단위/.test(one(await p.locator('[data-round-open-box]').first().textContent().catch(() => ''))))
      ok("하루 예상: '예정 종료까지 일하면 하루'", /예정 종료까지 일하면 하루/.test(one(await p.locator('#job-form').textContent().catch(() => ''))))
      const conds = await p.locator('input[data-cond$="-value"]').evaluateAll((es) => es.map((e) => e.value))
      ok("추가 조건 칸: 관리자가 쓴 '18시쯤' 줄 그대로 · '행사 끝날 때까지' 줄은 안 보임", conds.includes(MINE.value) && !conds.includes(OPEN.value), JSON.stringify(conds))
      ok('360px 옆으로 안 밀림', await noSide(p))
      await shot(p, 'e673-on', p.locator('[data-end-open-row]'), 70)
      // 일급제 → 노란 줄 + '시급제로 바꾸기'
      await setSel(p, 'pay_type', 'daily')
      await wait(200)
      const daily = p.locator('[data-end-open-daily]')
      ok("일급제 고르면: '일급제로는 올릴 수 없어요 · 시급제로 바꾸기' (노란 줄)", (await daily.count()) === 1 && /일급제로는 올릴 수 없어요/.test(one(await daily.textContent().catch(() => ''))))
      await shot(p, 'e673-daily', p.locator('[data-end-open-row]'), 40)
      await daily.locator('button').click()
      await wait(200)
      ok("'시급제로 바꾸기' 누르면 시급제로 · 노란 줄 사라짐", (await p.locator('select[name=pay_type]').inputValue().catch(() => '')) === 'hourly' && (await p.locator('[data-end-open-daily]').count()) === 0)
      // 일급제로 저장 → 막힘
      await setSel(p, 'pay_type', 'daily')
      await p.locator('input[name=daily_wage]').first().fill('150000').catch(() => {})
      await p.locator('#job-form button[type="submit"]').first().click()
      await p.waitForFunction(() => /시급제로만 올릴 수 있어요/.test(document.body.innerText), null, { timeout: 15000 }).catch(() => {})
      const j0 = (await rest(`jobs?id=eq.${JE}`))[0]
      ok("일급제로 저장 → '끝나는 시간을 모르는 공고는 시급제로만 올릴 수 있어요' · DB 그대로", /시급제로만 올릴 수 있어요/.test(one(await p.locator('body').innerText().catch(() => ''))) && j0.pay_type === 'hourly' && openOf(j0.conditions) === 0 && j0.round_unit === 30, `${j0.pay_type} ${j0.round_unit}`)
      await p.context().close()
    }
    {
      const p = await mk(N, { company: C1 })
      await p.goto(EDIT(JE), { waitUntil: 'networkidle' })
      await openFolds(p)
      await p.locator('input[name=end_open]').check()
      const j1 = await save(p, JE)
      ok('저장: 추가 조건에 그 줄 1개 · 식사·관리자 줄 그대로', openOf(j1.conditions) === 1 && j1.conditions.some((c) => c.label === MEAL.label && c.value === MEAL.value) && j1.conditions.some((c) => c.value === MINE.value), JSON.stringify(j1.conditions))
      ok('저장: 계산 단위 1분 (예전 30분)', j1.round_unit === 1, String(j1.round_unit))
      ok('저장: 시급제 · 시작·예정 종료 그대로', j1.pay_type === 'hourly' && j1.start_time.slice(0, 5) === '10:00' && j1.end_time.slice(0, 5) === '18:00')
      await p.goto(EDIT(JE), { waitUntil: 'networkidle' })
      await openFolds(p)
      ok('다시 열면 체크돼 있음', await p.locator('input[name=end_open]').isChecked().catch(() => false))
      const conds = await p.locator('input[data-cond$="-value"]').evaluateAll((es) => es.map((e) => e.value))
      ok("다시 열어도 추가 조건 칸에 '행사 끝날 때까지' 줄 없음 (두 번 안 생김)", !conds.includes(OPEN.value) && conds.includes(MINE.value), JSON.stringify(conds))
      await p.locator('input[name=end_open]').uncheck()
      await wait(150)
      ok('체크 풀면: 계산 단위 고르기 칸 다시 보임', (await p.locator('select[name=round_unit]').count()) >= 1 && (await p.locator('[data-end-open-note]').count()) === 0)
      const j2 = await save(p, JE)
      ok('체크 풀고 저장: 그 줄만 빠짐 (식사·관리자 줄 그대로)', openOf(j2.conditions) === 0 && j2.conditions.some((c) => c.value === MINE.value) && j2.conditions.some((c) => c.value === MEAL.value), JSON.stringify(j2.conditions))
      await p.context().close()
    }
    {
      const p = await mk(N, { company: C1, reduce: true })
      await p.goto(EDIT(JE), { waitUntil: 'networkidle' })
      await openFolds(p)
      await p.locator('input[name=end_open]').check()
      await wait(100)
      ok('움직임 줄이기: 안내 톡 없음', /^none /.test(await anim(p.locator('[data-end-open-note]'))), await anim(p.locator('[data-end-open-note]')))
      await p.context().close()
    }

    // ══ ③ 근무자 공고 화면 ══
    {
      const p = await mk(P4)
      await p.goto(`${D}/jobs/${JF}`, { waitUntil: 'networkidle' })
      const line = p.locator('[data-end-open-line]')
      const t = one(await p.locator('main').innerText().catch(() => ''))
      ok("일정 아래: '⏳ 끝나는 시간은 행사에 따라 달라요 · 일한 시간만큼 기록대로 받아요'", (await line.count()) === 1 && /끝나는 시간은 행사에 따라 달라요 · 일한 시간만큼 기록대로 받아요/.test(one(await line.textContent().catch(() => ''))))
      ok("급여 상자: '10:00 ~ 끝날 때까지 (예정 18:00) 기준'", t.includes('10:00 ~ 끝날 때까지 (예정 18:00) 기준'), t.match(/.{0,20}기준/)?.[0] ?? '')
      ok("조건 목록에 '행사 끝날 때까지' 줄 따로 없음 (같은 말 두 번 안 함) · 식사 줄은 그대로", !t.includes('행사 끝날 때까지') && t.includes('점심 도시락 제공'))
      ok('360px 옆으로 안 밀림', await noSide(p))
      await shot(p, 'j673-line', line, 90)
      await p.goto(`${D}/jobs/${JN}`, { waitUntil: 'networkidle' })
      const tn = one(await p.locator('main').innerText().catch(() => ''))
      // 같은 날 다른 공고 카드(끝날 때까지 공고)는 그 공고 글 그대로 보여도 됨 — 이 공고의 일정·급여 상자만 봄
      ok("대조 · 보통 공고: 줄 없음 · '10:00 ~ 18:00 기준' 그대로", (await p.locator('[data-end-open-line]').count()) === 0 && tn.includes('10:00 ~ 18:00 기준') && !tn.includes('끝나는 시간은 행사에 따라') && !tn.includes('끝날 때까지 (예정 18:00) 기준'), `${tn.match(/.{0,20}기준/)?.[0] ?? ''}`)
      await p.goto(`${D}/`, { waitUntil: 'networkidle' })
      ok('홈 목록 360px 옆으로 안 밀림 (긴 일정 글)', await noSide(p))
      await p.context().close()
    }

    // ══ ④ 계약서 근로시간 ══
    {
      const [d1] = await rest('signed_docs?id=eq.dddddddd-0000-4000-8000-000000000004')
      const [tpl] = d1 ? await rest(`doc_templates?id=eq.${d1.template_id}`) : []
      if (!d1 || !tpl) ok('준비: 기본 서류·서식', false)
      else {
        const TPL = id('eeeeeeee', 1), DF = id('dddddddd', 91), DN = id('dddddddd', 92)
        const BODY = ['# 근로계약서', '', '## 1. 근로시간', '- 근로시간: {{근무시간}}', '- 휴게시간: {{휴게시간}}', '', '## 2. 임금', '- {{임금}}'].join('\n')
        await rest('doc_templates', 'POST', { ...tpl, id: TPL, body: BODY, title: '근로계약서673' })
        tpls.push(TPL)
        await rest('signed_docs', 'POST', { ...d1, id: DF, job_id: JF, template_id: TPL, title: '근로계약서673', status: 'pending', created_at: at })
        await rest('signed_docs', 'POST', { ...d1, id: DN, job_id: JN, template_id: TPL, title: '근로계약서673', status: 'pending', created_at: at })
        docs.push(DF, DN)
        // 서류는 그 공고에 확정된 사람만 열 수 있어서 확정 지원 2건 (끝나면 지움)
        const uid = d1.user_id ?? W
        for (const [k, jid] of [[81, JF], [82, JN]]) {
          const aid = id('ffffffff', k)
          await rest('applications', 'POST', { id: aid, company_id: C1, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid], user: { id: uid, name: '근무자', phone: null, photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } })
          apps.push(aid)
        }
        const p = await mk(uid)
        await p.goto(`${D}/docs/${DF}`, { waitUntil: 'networkidle' })
        const t = one(await p.locator('main').innerText().catch(() => ''))
        ok("계약서: '10:00 ~ 행사 종료 시까지 (예정 종료 18:00)'", t.includes('10:00 ~ 행사 종료 시까지 (예정 종료 18:00)'), (t.match(/근로시간.{0,60}/)?.[0] ?? t.slice(0, 120)).replace(/01[0-9]-?[0-9]{3,4}-?[0-9]{4}/g, '[phone]'))
        ok("계약서: '실제 종료가 예정과 다르면 출퇴근 기록에 따라 실제 근로시간으로 계산하여 지급'", t.includes('실제 종료가 예정과 다르면 출퇴근 기록에 따라 실제 근로시간으로 계산하여 지급'))
        ok('360px 옆으로 안 밀림', await noSide(p))
        await shot(p, 'd673-contract', p.getByText('행사 종료 시까지').last(), 40)
        await p.goto(`${D}/docs/${DN}`, { waitUntil: 'networkidle' })
        const tn = one(await p.locator('main').innerText().catch(() => ''))
        ok("대조 · 보통 공고 계약서: '10:00 ~ 18:00' · 기록대로 문구 없음", tn.includes('근로시간: 10:00 ~ 18:00') && !tn.includes('행사 종료 시까지') && !tn.includes('출퇴근 기록에 따라'), tn.match(/근로시간.{0,30}/)?.[0] ?? '')
        await p.context().close()
      }
    }

    // ══ ⑤ 맨 위 근무 종료 안내 (오늘 · 예정 종료가 지난 근무) ══
    if (now < 450) console.log('SKIP  ⑤ 근무 종료 안내 (KST 07:30 전이라 오늘 안에 3시간 지난 근무를 못 만듦)')
    else {
      const T = kday(0)
      const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
      const today = { start_date: T, end_date: T, start_time: `${hm(now - 300)}:00`, end_time: `${hm(now - 60)}:00` }
      await mkJob(JP, { ...today, conditions: [OPEN], round_unit: 1 })
      await mkJob(JQ, { ...today })
      await mkJob(JR, { start_date: T, end_date: T, start_time: `${hm(now - 440)}:00`, end_time: `${hm(now - 200)}:00`, conditions: [OPEN], round_unit: 1 })
      await mkJob(JS, { ...today, conditions: [OPEN], round_unit: 1 })
      let an = 0, tn = 0
      const mkLive = async (uid, jid, inMin) => {
        const aid = id('ffffffff', ++an)
        await rest('applications', 'POST', { id: aid, company_id: C1, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid], user: { id: uid, name: NAME[uid], phone: null, photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } })
        apps.push(aid)
        const tid = id('dddddddd', ++tn)
        atts.push(tid)
        await rest('attendance', 'POST', {
          id: tid, company_id: C1, job_id: jid, user_id: uid, work_date: T, clock_in: ago(inMin), clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
          confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[jid],
        })
      }
      await mkLive(P1, JP, 295)
      await mkLive(P2, JQ, 295)
      await mkLive(P3, JR, 435)
      await mkLive(P5, JS, 295)
      const MID = id('abababab', 1)
      await rest('messages', 'POST', { id: MID, thread_user_id: P5, sender_id: N, from_admin: true, job_id: JS, company_id: C1, body: `🏁 근무 종료 확인\n${TITLE[JS]} · 일이 끝났으면 근무 종료를 눌러 주세요`, read_at: null, created_at: ago(10) })
      msgs.push(MID)
      const promptOf = async (uid) => {
        const p = await mk(uid)
        await p.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
        const pr = p.locator('[data-clockout-prompt]')
        const r = { n: await pr.count(), t: one(await pr.first().textContent().catch(() => '')), p }
        return r
      }
      const a1 = await promptOf(P1)
      ok('끝날 때까지 공고: 예정 종료 1시간 지나도 맨 위 근무 종료 안내 안 뜸', a1.n === 0, a1.t)
      await a1.p.context().close()
      const a2 = await promptOf(P2)
      ok('대조 · 보통 공고: 예정 종료 지나면 바로 뜸 (예전 그대로)', a2.n === 1, a2.t)
      await a2.p.context().close()
      const a3 = await promptOf(P3)
      ok('끝날 때까지 공고라도 예정 종료에서 3시간 지나면 뜸 (깜빡 잊었을 때)', a3.n === 1, a3.t)
      await a3.p.context().close()
      const a5 = await promptOf(P5)
      ok("담당자가 '근무 종료 버튼'을 보내면 바로 뜸 · '담당자가 근무 종료를 기다려요'", a5.n === 1 && /담당자가 근무 종료를 기다려요/.test(a5.t), a5.t)
      await shot(a5.p, 'p673-asked', a5.p.locator('[data-clockout-prompt]'), 12)
      await a5.p.context().close()
    }
    // ══ ⑦ 근무 시간 한 번에 고치기 표 · 미리 보기 금액도 정산 탭과 같게 ══
    {
      const SD = '2026-12-20'
      const kst = (t) => new Date(`${SD}T${t}:00+09:00`).toISOString()
      const mkDone = async (k, jid) => {
        const aid = id('ffffffff', k)
        await rest('applications', 'POST', { id: aid, company_id: C1, job_id: jid, user_id: P4, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid], user: { id: P4, name: '근무자', phone: null, photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null } })
        apps.push(aid)
        const tid = id('dddddddd', k)
        atts.push(tid)
        await rest('attendance', 'POST', {
          id: tid, company_id: C1, job_id: jid, user_id: P4, work_date: SD, clock_in: kst('10:00'), clock_out: kst('20:07'), adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
          confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[jid],
        })
        return tid
      }
      const tF = await mkDone(95, JF), tN = await mkDone(96, JN)
      const p = await mk(N, { company: C1 })
      const payOf = async (jid, tid) => {
        await p.goto(`${D}/admin/jobs/${jid}?tab=att&view=sheet`, { waitUntil: 'networkidle' })
        return one(await p.locator(`[data-ts-row="${tid}"] [data-ts-pay]`).first().innerText().catch(() => ''))
      }
      const sf = await payOf(JF, tF)
      ok('표 미리 보기 · 끝날 때까지 공고: 10:00~20:07 → 9시간 7분 (예정 종료에서 안 자름)', /9시간 7분/.test(sf), sf)
      const sn = await payOf(JN, tN)
      ok('대조 · 보통 공고: 연장 확인 전이라 7시간 30분 (예전 그대로)', /7시간 30분/.test(sn), sn)
      await p.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, String(e?.message ?? e).slice(0, 200))
  } finally {
    await b.close().catch(() => {})
    for (const m of msgs) await rest(`messages?id=eq.${m}`, 'DELETE')
    for (const d of docs) await rest(`signed_docs?id=eq.${d}`, 'DELETE')
    for (const t of tpls) await rest(`doc_templates?id=eq.${t}`, 'DELETE')
    for (const t of atts) await rest(`attendance?id=eq.${t}`, 'DELETE')
    for (const a of apps) await rest(`applications?id=eq.${a}`, 'DELETE')
    for (const j of jobs) await rest(`jobs?id=eq.${j}`, 'DELETE')
    await rest(`company_members?user_id=eq.${N}`, 'DELETE')
    await rest(`company_members?user_id=eq.${O}`, 'DELETE')
    for (const u of [N, O, ...PS]) await rest(`users?id=eq.${u}`, 'DELETE')
    await rest(`companies?id=eq.${C3}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
