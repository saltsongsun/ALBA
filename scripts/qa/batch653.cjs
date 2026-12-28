// 묶음 653 (사용자 요청 2026-12-28 "여러 일 한탭에서 여러일자 / 여러사람 동시에 다르게 조정가능하게 해줘" + "좀더 쉽게 uiux 수정해줘")
// 출석 체크 탭 '근무 시간 한 번에 고치기' 표 (?tab=att&view=sheet)
//   - 입구 카드 → 날짜별로 묶인 줄 (출근·종료만 크게 · 휴게·추가지급·메모는 '더 보기')
//   - 숫자만 쳐도 시각 (930 → 09:30 · 2000 → 20:00) · Enter는 다음 칸 · 틀린 시각은 저장 막음
//   - 날짜 머리 '모두 근로조건대로' / '모두 앱 기록대로' 한 번에 · 5초 되돌리기 · 줄 '예정 …' 한 번에
//   - 지급 완료 줄 잠금 · 근무 중 사람의 아직 안 온 종료 시각은 근무 중 그대로
//   - 맨 아래 저장 버튼 하나 → 여러 날·여러 명 서로 다른 값이 한 번에 저장 · 사람마다 알림 한 번 (여러 날이면 줄로)
//   - 다른 회사 공고 화면 안 열림 · 다른 회사 기록 id를 끼워 넣어도 안 바뀜
// 0.2~0.25초 톡 · 움직임 줄이기면 그냥 보임 · 360px 옆으로 안 밀림
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 끝나면 만든 자료 지움
// node scripts/qa/batch653.cjs <default 앱> <default 가짜> <shots>
//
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
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const oneLine = (loc) => loc.evaluate((e) => e.getClientRects().length === 1 && e.getBoundingClientRect().height < 30).catch(() => false)
const N1 = 'bbbbbbbb-0000-4000-8000-000000065301' // 가653
const N2 = 'bbbbbbbb-0000-4000-8000-000000065302' // 나653
const N3 = 'bbbbbbbb-0000-4000-8000-000000065303' // 다653 (오늘 근무 중)
const M = 'aaaaaaaa-0000-4000-8000-000000065301' // 첫째653 대표
const Y = 'aaaaaaaa-0000-4000-8000-000000065302' // 남의653 대표
const CO = (n) => `99999999-0000-4000-8000-00000006530${n}`
const J1 = 'cccccccc-0000-4000-8000-000000065301'
const J2 = 'cccccccc-0000-4000-8000-000000065302'
const aid = (n) => `11111111-0000-4000-8000-0000000653${String(n).padStart(2, '0')}`
const tid = (n) => `dddddddd-0000-4000-8000-0000000653${String(n).padStart(2, '0')}`
const made = { att: [], app: [], job: [] }
const kst = (iso) => new Date(Date.parse(iso) + 9 * 3600e3).toISOString().slice(11, 16)
const hm = (offMin) => kst(new Date(Date.now() + offMin * 60e3).toISOString())
const at = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const same = (a, b) => a != null && b != null && Math.abs(Date.parse(a) - Date.parse(b)) < 1000

;(async () => {
  // 오늘 근무 중 기록(지금-60분 출근)과 아직 안 온 종료(지금+120분)가 같은 날이 되게 (01:40~21:30 KST)
  for (;;) { const m = kmin(); if (m >= 100 && m <= 1290) break; await wait(20e3) }
  const now = Date.now()
  const madeAt = new Date(now - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const att0 = ((await rest('attendance?limit=1')) ?? [])[0] ?? {}
  for (const [u, nm] of [[N1, '가653'], [N2, '나653'], [N3, '다653']]) await rest('users', 'POST', { ...uw, id: u, name: nm, phone: null, is_super: false, attendance: [], ratings: [] })
  for (const [u, nm] of [[M, '대표653'], [Y, '남의대표653']]) await rest('users', 'POST', { ...ua, id: u, name: nm, phone: null, is_super: false })
  for (const [i, nm] of [[1, '첫째653'], [2, '남의653']]) await rest('companies', 'POST', { ...c1, id: CO(i), company_name: nm, verified: true, seal_image: null, business_no: null, join_code: `ZZZZ653${i}`, created_at: madeAt })
  for (const [co, uid] of [[CO(1), M], [CO(2), Y]]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role: 'owner', created_at: madeAt })

  const mkJob = async (id, cid, title) => {
    const job = { ...base, id, company_id: cid, title, start_time: '10:00:00', end_time: '19:00:00', status: 'closed', audience: 'worker', event_name: null, conditions: [], day_times: null, pay_day: null, pay_type: 'hourly', hourly_wage: 10000, daily_wage: null, break_mode: 'none', break_minutes: 0, round_unit: 1, early_clamp: false, premium_enabled: false, allowance: 0, start_date: day(-2), end_date: day(0), created_at: madeAt }
    await rest('jobs', 'POST', { ...job, applications: [{ status: 'approved' }] })
    made.job.push(id)
    return job
  }
  const job1 = await mkJob(J1, CO(1), '한번에653')
  const job2 = await mkJob(J2, CO(2), '남의공고653')
  let an = 0
  for (const [job, u] of [[job1, N1], [job1, N2], [job1, N3], [job2, N1]]) {
    an++
    const nm = { [N1]: '가653', [N2]: '나653', [N3]: '다653' }[u]
    const user = wa.user && typeof wa.user === 'object' ? { ...wa.user, id: u, name: nm, phone: null, bank_name: null, bank_account_enc: null, account_holder: null } : undefined
    await rest('applications', 'POST', { ...wa, id: aid(an), user_id: u, job_id: job.id, company_id: job.company_id, status: 'approved', available_dates: null, position: null, decided_at: madeAt, created_at: madeAt, job, ...(user ? { user } : {}) })
    made.app.push(aid(an))
  }
  const mkAtt = async (n, job, user, d, cin, cout, extra = {}) => {
    const row = { ...att0, id: tid(n), job_id: job.id, user_id: user, company_id: job.company_id, work_date: d, clock_in: cin, clock_out: cout, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, source: 'app', note: null, confirmed: true, paid: false, paid_at: null, ...extra }
    for (const k of ['sched_start', 'sched_end', 'ot_status', 'ot_by', 'ot_raise_minutes', 'status', 'sick', 'sick_reason']) if (k in row) row[k] = null
    if ('ot_minutes' in row) row.ot_minutes = 0
    if ('job' in row) row.job = (({ applications: _x, ...j }) => j)(job)
    if (row.user && typeof row.user === 'object') row.user = { ...row.user, id: user }
    await rest('attendance', 'POST', row)
    made.att.push(row.id)
  }
  const d2 = day(-2), d1 = day(-1), d0 = day(0)
  await mkAtt(1, job1, N1, d2, at(d2, '10:00'), at(d2, '19:00'))
  await mkAtt(2, job1, N2, d2, at(d2, '10:05'), at(d2, '18:50'))
  await mkAtt(3, job1, N1, d1, at(d1, '10:00'), at(d1, '19:00'))
  await mkAtt(4, job1, N2, d1, at(d1, '10:00'), at(d1, '19:00'), { paid: true, paid_at: new Date(now - 864e5).toISOString() })
  await mkAtt(5, job1, N3, d1, at(d1, '09:50'), at(d1, '19:10'))
  const liveIn = new Date(now - 60 * 60e3).toISOString()
  await mkAtt(6, job1, N3, d0, liveIn, null)
  await mkAtt(7, job2, N1, d1, at(d1, '10:00'), at(d1, '19:00')) // 다른 회사 기록

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, { company, reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) {
      const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
      if (company) cks.push({ name: 'hw_company', value: company, url: D })
      await ctx.addCookies(cks)
    }
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    p.on('dialog', (dl) => dl.accept().catch(() => {}))
    return p
  }
  const shot = async (p, name, loc, full = false) => {
    if (!SHOTS) return
    try {
      if (!full) await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      await loc.screenshot({ path: path.join(SHOTS, `${name}.png`) })
    } catch {}
  }
  const att = async (id) => ((await rest(`attendance?id=eq.${id}`)) ?? [])[0] ?? {}
  try {
    // ── 입구 카드 ──
    const p = await page(M, { company: CO(1) })
    await p.goto(`${D}/admin/jobs/${J1}?tab=att&date=${d1}`, { waitUntil: 'networkidle' })
    const link = p.locator('[data-att-sheet-link]')
    const lt = one(await link.innerText().catch(() => ''))
    ok('출석 체크: ‘근무 시간 한 번에 고치기’ 입구', (await link.count()) === 1 && /근무 시간 한 번에 고치기/.test(lt) && /여러 날 · 여러 명/.test(lt) && /기록 6건/.test(lt), lt)
    ok('입구: 한 줄 (360px)', (await oneLine(link.locator('b'))) && (await noSide(p)))
    await shot(p, '1-entry', link)
    await link.click()
    await p.waitForURL(/view=sheet/)
    await p.locator('[data-ts]').waitFor()
    ok('입구 → 표 화면 (?view=sheet)', /tab=att/.test(p.url()) && /view=sheet/.test(p.url()))

    // ── 표 모양 ──
    const row = (n) => p.locator(`[data-ts-row="${tid(n)}"]`)
    const inp = (n, f) => row(n).locator(`[data-ts-${f}]`)
    const val = (n, f) => inp(n, f).inputValue()
    ok('이 공고 기록만 6줄 (다른 회사 기록 없음)', (await p.locator('[data-ts-row]').count()) === 6 && (await row(7).count()) === 0)
    ok('날짜별 3묶음 (오래된 날부터)', (await p.locator('[data-ts-day]').count()) === 3 && (await p.locator('[data-ts-day]').first().getAttribute('data-ts-day')) === d2)
    ok('날짜 칩: 전체 6 · 날짜 3개', (await p.locator('[data-ts-day-chip]').count()) === 4 && /전체\s*6/.test(one(await p.locator('[data-ts-day-chip="all"]').innerText())))
    ok('처음 보이는 칸: 출근 10:00 · 종료 19:00', (await val(1, 'in')) === '10:00' && (await val(1, 'out')) === '19:00')
    ok('휴게·추가지급·메모는 접혀 있음 (‘더 보기’)', (await p.locator('[data-ts-more-box]').count()) === 0 && (await row(1).locator('[data-ts-more]').count()) === 1)
    ok('지급 완료 줄: 잠금 배지 + 칸 못 고침', (await row(4).getAttribute('data-paid')) !== null && (await row(4).locator('[data-ts-locked]').count()) === 1 && (await inp(4, 'in').isDisabled()) && (await inp(4, 'out').isDisabled()))
    ok('근무 중 줄: 종료 칸 비어 있고 ‘종료 전’', (await row(6).getAttribute('data-live')) !== null && (await val(6, 'out')) === '' && (await inp(6, 'out').getAttribute('placeholder')) === '종료 전')
    ok('금액: 10:00~19:00 = 9시간 · 90,000원', /9시간/.test(await row(1).locator('[data-ts-pay]').innerText()) && /90,000원/.test(await row(1).locator('[data-ts-pay]').innerText()), one(await row(1).locator('[data-ts-pay]').innerText()))
    ok('저장 줄은 고친 게 있을 때만', (await p.locator('[data-ts-bar]').count()) === 0)
    ok('360px 옆으로 안 밀림', await noSide(p))
    const btnOne = (loc) => loc.evaluate((e) => e.getBoundingClientRect().height <= 34 && e.scrollWidth <= e.clientWidth + 1).catch(() => false)
    ok('날짜 머리 버튼 한 줄 (두 줄로 안 꺾임)', (await btnOne(p.locator('[data-ts-plan-all]').first())) && (await btnOne(p.locator('[data-ts-app-all]').first())))
    ok('줄 이름: 사람마다 다르게', /가653/.test(await row(1).innerText()) && /나653/.test(await row(2).innerText()) && /다653/.test(await row(5).innerText()))
    await shot(p, '2-sheet', p.locator('[data-ts]'), true)

    // ── 날짜 칩 ──
    await p.locator(`[data-ts-day-chip="${d1}"]`).click()
    ok('날짜 칩: 그날만 보임', (await p.locator('[data-ts-day]').count()) === 1 && (await p.locator('[data-ts-row]').count()) === 3)
    await p.locator(`[data-ts-day-chip="${d1}"]`).click()
    ok('같은 칩 다시 → 전체', (await p.locator('[data-ts-row]').count()) === 6)

    // ── 날짜 머리 한 번에: 근로조건대로 → 되돌리기 / 앱 기록대로 ──
    const g2 = p.locator(`[data-ts-day="${d2}"]`)
    await g2.locator('[data-ts-plan-all]').click()
    ok('모두 근로조건대로: 나653 10:05~18:50 → 10:00~19:00', (await val(2, 'in')) === '10:00' && (await val(2, 'out')) === '19:00' && (await row(2).getAttribute('data-changed')) !== null)
    ok('이미 같은 줄은 그대로 (가653)', (await row(1).getAttribute('data-changed')) === null)
    const undo = g2.locator('[data-ts-undo]')
    ok('‘2명에 근로조건대로 넣었어요 · 되돌리기’', /2명에 근로조건대로 넣었어요/.test(await undo.innerText()) && /되돌리기/.test(await undo.innerText()))
    ok('저장 줄: 1건 바뀜 (톡 0.2초)', /1/.test(await p.locator('[data-ts-count]').innerText()) && /pop.* 0\.2s/.test(await anim(p.locator('[data-ts-count]'))), await anim(p.locator('[data-ts-count]')))
    await undo.locator('button').click()
    ok('되돌리기 → 원래대로 · 저장 줄 사라짐', (await val(2, 'in')) === '10:05' && (await row(2).getAttribute('data-changed')) === null && (await p.locator('[data-ts-bar]').count()) === 0)
    await g2.locator('[data-ts-plan-all]').click()
    await g2.locator('[data-ts-app-all]').click()
    ok('모두 앱 기록대로: 다시 앱에 찍힌 10:05~18:50', (await val(2, 'in')) === '10:05' && (await val(2, 'out')) === '18:50' && (await p.locator('[data-ts-bar]').count()) === 0)

    // ── 줄마다 다르게 ──
    // 가653 그제: 930 → 09:30, 2000 → 20:00 (숫자만)
    await inp(1, 'in').click()
    await inp(1, 'in').fill('930')
    await inp(1, 'in').press('Enter')
    ok('Enter → 다음 칸(종료)으로', await inp(1, 'out').evaluate((e) => e === document.activeElement))
    ok('930 → 09:30', (await val(1, 'in')) === '09:30')
    await inp(1, 'out').fill('2000')
    ok('2000 → 바로 20:00', (await val(1, 'out')) === '20:00')
    const r1 = one(await row(1).innerText())
    ok('고친 칸: ‘예전 10:00’ · ‘예전 19:00’', /예전 10:00/.test(r1) && /예전 19:00/.test(r1), r1.slice(0, 160))
    ok('종료 뒤 1시간은 연장 인정해야 계산된다고 알려 줌', /종료 뒤 1시간은 연장 인정해야 계산돼요/.test(r1))
    const pay1 = one(await row(1).locator('[data-ts-pay]').innerText())
    ok('금액 미리 보기: 09:30~19:00 = 95,000원 (+5,000원)', /95,000원/.test(pay1) && /\+5,000원/.test(r1), pay1)
    // 나653 그제: 줄 ‘예정 10:00~19:00’ 한 번
    await row(2).locator('[data-ts-plan]').click()
    ok('줄의 ‘예정 10:00~19:00’ → 그 사람만', (await val(2, 'in')) === '10:00' && (await val(2, 'out')) === '19:00' && (await val(1, 'in')) === '09:30')
    // 다653 어제: 그날 ‘모두 근로조건대로’ + 더 보기에서 휴게·추가지급·메모
    const g1 = p.locator(`[data-ts-day="${d1}"]`)
    await g1.locator('[data-ts-plan-all]').click()
    ok('어제 모두 근로조건대로: 다653만 바뀜 (지급 완료 나653 그대로)', (await val(5, 'in')) === '10:00' && (await val(5, 'out')) === '19:00' && (await val(4, 'in')) === '10:00' && (await row(4).getAttribute('data-changed')) === null && (await row(3).getAttribute('data-changed')) === null)
    await row(5).locator('[data-ts-more]').click()
    const box = row(5).locator('[data-ts-more-box]')
    ok('더 보기: 휴게·추가지급·공제·메모 (펼침 0.2초)', (await box.count()) === 1 && /slide-down.* 0\.2s/.test(await anim(box)), await anim(box))
    ok('휴게 칸 안내: 자동 0', (await row(5).locator('[data-ts-brk]').getAttribute('placeholder')) === '자동 0')
    await row(5).locator('[data-ts-brk]').fill('30')
    await row(5).locator('[data-ts-extra]').fill('5,000')
    await row(5).locator('[data-ts-note-input]').fill('현장 정리')
    ok('접힌 줄에도 요약: 휴게 30분 · 추가 5,000원 · 메모', /휴게 30분 · 추가 5,000원 · 메모/.test(await row(5).locator('[data-ts-more]').innerText()))
    // 다653 오늘(근무 중): 출근 고침 + 아직 안 온 종료 시각
    const newIn = hm(-90), futOut = hm(120)
    await inp(6, 'in').fill(newIn.replace(':', ''))
    await inp(6, 'out').fill(futOut.replace(':', ''))
    await inp(6, 'out').blur()
    ok('아직 안 온 종료 시각 → ‘근무 중 그대로 둬요’', new RegExp(`종료 ${futOut}이 아직 안 와서 근무 중 그대로 둬요`).test(await row(6).innerText()))
    // 틀린 시각 → 저장 막음 → 줄 되돌리기
    await inp(3, 'in').fill('2599')
    await inp(3, 'in').blur()
    const bar = p.locator('[data-ts-bar]')
    ok('틀린 시각: 빨간 칸 + 저장 막음 + ‘확인할 기록 1건’', (await inp(3, 'in').getAttribute('aria-invalid')) === 'true' && (await bar.locator('[data-ts-save], button[type=submit]').first().isDisabled()) && /확인할 기록 1건/.test(await bar.innerText()))
    await bar.locator('[data-ts-bad-count]').click()
    ok('‘보기’ → 틀린 칸으로', await inp(3, 'in').evaluate((e) => e === document.activeElement))
    await row(3).locator('[data-ts-reset]').click()
    ok('줄 ‘되돌리기’ → 원래 10:00', (await val(3, 'in')) === '10:00' && (await row(3).getAttribute('data-changed')) === null)

    // ── 저장 줄 ──
    const bt = one(await bar.innerText())
    ok('저장 줄: 4건 바뀜 · 3명 · 3일', /4\s*건 바뀜/.test(bt) && /3명 · 3일/.test(bt), bt.slice(0, 140))
    ok('저장 줄: 합계 예전 → 새 금액', /합계 .+원 → .+원/.test(bt))
    ok('저장 버튼 하나: ‘4건 저장하기’', (await bar.locator('button[type=submit]').count()) === 1 && /4건 저장하기/.test(await bar.locator('button[type=submit]').innerText()))
    ok('알리기 켜짐 (기본)', await bar.locator('[data-ts-tell]').isChecked())
    ok('저장 줄 올라옴 0.25초', /slide-up.* 0\.25s/.test(await anim(bar)), await anim(bar))
    ok('360px 옆으로 안 밀림 (고친 뒤)', await noSide(p))
    await shot(p, '3-edited', row(1))
    await shot(p, '4-bar', bar)
    await shot(p, '5-more', row(5))

    // 다른 회사 기록 id를 몰래 끼워 넣음 (화면에는 없는 줄)
    await bar.locator('input[name=rows]').evaluate((e, x) => { const v = JSON.parse(e.value); v.push({ id: x, in: '05:00', out: '23:00', note: '몰래' }); e.value = JSON.stringify(v) }, tid(7))
    await bar.locator('button[type=submit]').click()
    const okBox = p.locator('[data-ts-ok]')
    await okBox.waitFor({ timeout: 20000 })
    const ot = one(await okBox.innerText())
    ok('저장: ‘4건 저장했어요 (3명 · 3일)’', /4건 저장했어요 \(3명 · 3일\)/.test(ot), ot)
    ok('저장 안내: 아직 안 끝난 1건의 종료 시각은 그대로', /아직 안 끝난 1건의 종료 시각/.test(ot))
    ok('저장 안내: 바뀐 시각을 3명에게 알렸어요', /바뀐 시각을 3명에게 알렸어요/.test(ot))
    ok('저장 뒤 고친 것 비움 · 저장 줄 사라짐', (await p.locator('[data-ts-bar]').count()) === 0 && (await p.locator('[data-ts-row][data-changed]').count()) === 0)
    ok('저장 안내 톡 0.25초', /pop.* 0\.25s/.test(await anim(okBox)), await anim(okBox))
    await shot(p, '6-saved', okBox)

    // ── 실제 저장된 값 ──
    const a1 = await att(tid(1)), a2 = await att(tid(2)), a3 = await att(tid(3)), a4 = await att(tid(4)), a5 = await att(tid(5)), a6 = await att(tid(6)), a7 = await att(tid(7))
    ok('가653 그제: 보정 09:30~20:00 (원래 기록 그대로)', same(a1.adj_in, at(d2, '09:30')) && same(a1.adj_out, at(d2, '20:00')) && same(a1.clock_in, at(d2, '10:00')) && same(a1.clock_out, at(d2, '19:00')), `${a1.adj_in} ${a1.adj_out}`)
    ok('나653 그제: 보정 10:00~19:00', same(a2.adj_in, at(d2, '10:00')) && same(a2.adj_out, at(d2, '19:00')))
    ok('다653 어제: 10:00~19:00 · 휴게 30 · 추가 5,000 · 메모', same(a5.adj_in, at(d1, '10:00')) && same(a5.adj_out, at(d1, '19:00')) && a5.break_override === 30 && a5.extra_pay === 5000 && a5.note === '현장 정리', `${a5.break_override} ${a5.extra_pay} ${a5.note}`)
    ok('다653 오늘: 출근만 고침 · 종료는 근무 중 그대로', a6.clock_out == null && a6.adj_out == null && kst(a6.adj_in ?? a6.clock_in) === newIn)
    ok('안 고친 줄 그대로 (가653 어제)', a3.adj_in == null && a3.adj_out == null && a3.note == null)
    ok('지급 완료 줄 그대로', a4.adj_in == null && a4.adj_out == null && a4.paid === true)
    ok('다른 회사 기록: 끼워 넣어도 안 바뀜', a7.adj_in == null && a7.adj_out == null && a7.note == null)
    // 알림: 한 사람에게 한 번 (여러 날이면 줄로)
    const msgs = (u) => rest(`messages?thread_user_id=eq.${u}`).then((r) => (r ?? []).filter((m) => m.company_id === CO(1) && /근무 시각 고침/.test(m.body ?? '')))
    const m1 = await msgs(N1), m2 = await msgs(N2), m3 = await msgs(N3)
    ok('알림: 가653·나653 한 번씩', m1.length === 1 && m2.length === 1, `${m1.length}/${m2.length}`)
    ok('알림: 다653은 두 날을 한 번에 (줄 2개)', m3.length === 1 && (m3[0].body.match(/근무 · /g) ?? []).length === 2, m3[0]?.body?.replace(/\n/g, ' / ').slice(0, 160))
    ok('다른 회사 문의함엔 안 남김', ((await rest(`messages?thread_user_id=eq.${N1}`)) ?? []).filter((m) => m.company_id === CO(2)).length === 0)

    // ── 새로 열어도 저장된 값 ──
    await p.reload({ waitUntil: 'networkidle' })
    await p.locator('[data-ts]').waitFor()
    ok('새로고침: 가653 09:30~20:00 · ‘고친 기록’', (await val(1, 'in')) === '09:30' && (await val(1, 'out')) === '20:00' && /고친 기록/.test(await row(1).innerText()))
    ok('새로고침: 금액 95,000원 (정산과 같은 계산)', /95,000원/.test(await row(1).locator('[data-ts-pay]').innerText()))
    ok('뒤로: 출석 체크 탭으로', /tab=att/.test(await p.locator('[data-ts-back]').getAttribute('href')) && !/view=sheet/.test(await p.locator('[data-ts-back]').getAttribute('href')))

    // ── 다른 회사 대표: 이 공고 표 화면 안 열림 ──
    const y = await page(Y, { company: CO(2) })
    const res = await y.goto(`${D}/admin/jobs/${J1}?tab=att&view=sheet`, { waitUntil: 'networkidle' })
    ok('다른 회사: 표 화면 안 열림', (await y.locator('[data-ts]').count()) === 0 && (await y.locator('[data-ts-row]').count()) === 0, String(res?.status()))
    // 자기 회사 공고에서는 자기 기록만
    await y.goto(`${D}/admin/jobs/${J2}?tab=att&view=sheet`, { waitUntil: 'networkidle' })
    ok('자기 회사 공고: 자기 기록 1줄만', (await y.locator('[data-ts-row]').count()) === 1 && (await y.locator(`[data-ts-row="${tid(7)}"]`).count()) === 1)

    // ── 움직임 줄이기 ──
    const r = await page(M, { company: CO(1), reduce: true })
    await r.goto(`${D}/admin/jobs/${J1}?tab=att&view=sheet&date=${d1}`, { waitUntil: 'networkidle' })
    await r.locator(`[data-ts-row="${tid(3)}"] [data-ts-in]`).fill('0900')
    ok('움직임 줄이기: 저장 줄·숫자 그냥 보임', /^none/.test(await anim(r.locator('[data-ts-bar]'))) && /^none/.test(await anim(r.locator('[data-ts-count]'))), `${await anim(r.locator('[data-ts-bar]'))}`)
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외', e.message.slice(0, 300))
  } finally {
    await b.close()
    // ── 정리 ──
    for (const u of [N1, N2, N3]) await rest(`messages?thread_user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const id of made.att) await rest(`attendance?id=eq.${id}`, 'DELETE').catch(() => {})
    for (const id of made.app) await rest(`applications?id=eq.${id}`, 'DELETE').catch(() => {})
    for (const id of made.job) await rest(`jobs?id=eq.${id}`, 'DELETE').catch(() => {})
    for (const u of [M, Y]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N1, N2, N3, M, Y]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (let i = 1; i <= 2; i++) await rest(`companies?id=eq.${CO(i)}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch653: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
