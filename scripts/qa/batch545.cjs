// 묶음 545 (정기 개선 2026-12-12 14:35 KST)
// · 큰 금액 칸 글자 맞춤 (numFit): 주간 근무 '예상 인건비'·'주휴수당' 두 칸, 공고 정산 탭 '실수령 합계'·'남은 지급'
//   7자리부터 한 단계씩 작게 → 360px에서 '1,014,8..'처럼 잘리지 않음 · 6자리 이하는 예전 크기 그대로 (text-[22px] / text-lg)
// · 긴급 투입 QR (관리자): 못 만들 때 이유별 안내 — 아직 전(D-n · '행사 날에 열면 QR이 생겨요' → 지원자 보기)
//   / 끝난 행사(→ 정산 보기) / 취소된 공고(→ 공고로) / 임시저장(→ 공고 고치기) · 머리 줄은 오늘이 행사 날이 아니면 행사 날짜
//   행사 날 · 진행 중이면 예전 그대로 QR (이유 카드 없음)
// · 회사 분리: 다른 회사 관리자는 이 공고 QR 화면(이유 카드 포함)을 못 엶 · 자기 회사 공고는 이유 카드가 보임 (대조)
// · 360px 옆으로 안 밀림 · 움직임 줄이기면 아이콘·D-n 움직임 없음 · 자바스크립트 오류 없음
// node scripts/qa/batch545.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5450000 + n).toString(16).padStart(12, '0')}`
const W2 = id('bbbbbbbb', 2), W3 = id('bbbbbbbb', 3), W4 = id('bbbbbbbb', 4)
const C2 = id('99999999', 1), A2 = id('aaaaaaaa', 1), K2 = id('cccccccc', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kHM = (t = Date.now()) => new Date(t + 9 * 3600e3).toISOString().slice(11, 16)
const WD = ['일', '월', '화', '수', '목', '금', '토']
const fmtDate = (s) => { const [y, m, d] = s.split('-').map(Number); return `${m}/${d}(${WD[new Date(Date.UTC(y, m - 1, d)).getUTCDay()]})` }
// src/lib/numFit.ts 와 같은 표
const fit = (digits, size) =>
  size === 'tile'
    ? digits <= 6 ? 'text-[22px]' : digits === 7 ? 'text-[19px]' : digits === 8 ? 'text-[17px]' : digits === 9 ? 'text-[15px]' : 'text-[13px]'
    : digits <= 6 ? 'text-lg' : digits === 7 ? 'text-[15px]' : digits === 8 ? 'text-[13px]' : 'text-xs'

;(async () => {
  // 자정 앞뒤면 '오늘'이 테스트 중에 바뀜 → 넘어갈 때까지 기다림
  while (kHM() >= '23:50' || kHM() < '00:05') await new Promise((r) => setTimeout(r, 15000))
  const today = kday(0), yesterday = kday(-1)
  const at = new Date(Date.now() - 10 * 60e3).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const keep = { start_date: base.start_date, end_date: base.end_date, start_time: base.start_time, end_time: base.end_time, status: base.status, hourly_wage: base.hourly_wage, pay_type: base.pay_type }
  const C1 = base.company_id
  const { applications: _a, attendance: _t, ...jb } = base
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const [wApp] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [wAtt] = await rest(`attendance?user_id=eq.${W}`)
  // J: 어제~오늘 (오늘이 행사 날 · 진행 중) · 시급을 크게 (큰 금액 칸 확인용 — 계산 규칙은 그대로, 값만 큼)
  await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: yesterday, end_date: today, start_time: '09:00:00', end_time: '18:00:00', status: 'open', pay_type: 'hourly', hourly_wage: 900000 })
  const people = [[W2, '큰금액오사오', '01054500002'], [W3, '큰금액둘545', '01054500003'], [W4, '큰금액셋545', '01054500004']]
  let n = 0
  for (const [u, name, phone] of people) {
    n++
    await rest('users', 'POST', { ...ub, id: u, name, phone, created_at: at })
    await rest('applications', 'POST', { ...wApp, id: id('eeeeeeee', n), job_id: J, user_id: u, company_id: C1, status: 'approved', available_dates: null, position: null, message: '', created_at: at, decided_at: at })
    // 어제 09:00~13:00 (4시간) 일하고 퇴근 · 아직 지급 전
    await rest('attendance', 'POST', { ...wAtt, id: id('dddddddd', n), user_id: u, job_id: J, company_id: C1, work_date: yesterday, clock_in: `${yesterday}T09:00:00+09:00`, clock_out: `${yesterday}T13:00:00+09:00`, adj_in: null, adj_out: null, paid: false, paid_at: null })
  }
  // 다른 회사 C2 (관리자 A2) · C2의 앞으로 할 공고 K2
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째회사오사오', verified: true, seal_image: null, join_code: 'ZZZZ5451', created_at: at })
  await rest('users', 'POST', { ...ua, id: A2, name: '둘째관리자545', phone: '01054500099', is_super: false, created_at: at })
  await rest('company_members', 'POST', { company_id: C2, user_id: A2, role: 'owner', created_at: at })
  await rest('jobs', 'POST', { ...jb, id: K2, company_id: C2, company: { company_name: '둘째회사오사오' }, title: '둘째회사 행사545', start_date: kday(5), end_date: kday(5), status: 'open', created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const open = async (p, path) => { const r = await p.goto(D + path); await p.waitForLoadState('networkidle').catch(() => {}); return r }
  // 숫자가 다 올라간 뒤(countUp) 칸마다: 자릿수 · 글자 크기 클래스 · 잘림
  const cells = async (p, sel) => {
    let prev = ''
    for (let i = 0; i < 20; i++) {
      const cur = await p.locator(sel).evaluateAll((els) => els.map((e) => e.textContent).join('|')).catch(() => '')
      if (cur && cur === prev) break
      prev = cur
      await p.waitForTimeout(250)
    }
    return p.locator(sel).evaluateAll((els) =>
      els.map((e) => {
        const num = (e.textContent ?? '').replace(/[^0-9]/g, '')
        return { text: (e.textContent ?? '').trim(), digits: num.replace(/^0+(?=\d)/, '').length, cls: e.className, cut: e.scrollWidth > e.clientWidth + 0.5 }
      }),
    )
  }
  const has = (cls, want) => cls.split(/\s+/).includes(want)

  try {
    // ── 1. 정산 탭: 큰 금액 (3명 × 4시간 × 시급 90만 원 → 8자리)
    const a = await mk(A)
    await open(a, `/admin/jobs/${J}?tab=pay`)
    await a.locator('[data-pay-summary]').waitFor({ timeout: 15000 }).catch(() => {})
    const pay = await cells(a, '[data-pay-summary] [data-num-fit]')
    ok("정산 탭: '실수령 합계'·'남은 지급' 두 칸에 글자 맞춤", pay.length === 2, JSON.stringify(pay))
    ok('큰 금액(7자리 이상)이면 작은 글자 · 360px에서 안 잘림', pay.length === 2 && pay.every((c) => c.digits >= 7 && has(c.cls, fit(c.digits, 'cell')) && !has(c.cls, 'text-lg') && has(c.cls, 'sm:text-lg') && !c.cut), JSON.stringify(pay))
    ok('정산 탭 옆으로 안 밀림', await noSide(a))
    if (SHOTS) await a.locator('[data-pay-summary]').screenshot({ path: `${SHOTS}/545-pay-big.png` }).catch(() => {})

    // ── 2. 주간 근무: '예상 인건비' 칸 (확정 인원 × 이 주 날짜 × 시급 90만 원 → 9자리 이상)
    await open(a, '/admin/weekly')
    await a.locator('[data-weekly-tiles]').waitFor({ timeout: 15000 }).catch(() => {})
    const wk = await cells(a, '[data-weekly-tiles] [data-num-fit]')
    const labor = wk[0]
    ok("주간 근무: '예상 인건비'·'주휴수당' 두 칸에 글자 맞춤", wk.length === 2, JSON.stringify(wk))
    ok('예상 인건비 큰 금액 → 자릿수에 맞는 작은 글자 · 안 잘림', !!labor && labor.digits >= 7 && has(labor.cls, fit(labor.digits, 'tile')) && !has(labor.cls, 'text-[22px]') && has(labor.cls, 'sm:text-[22px]') && !labor.cut, JSON.stringify(labor))
    ok('주휴수당 칸도 표대로 · 안 잘림', !!wk[1] && has(wk[1].cls, fit(wk[1].digits, 'tile')) && !wk[1].cut, JSON.stringify(wk[1]))
    ok('주간 근무 옆으로 안 밀림', await noSide(a))
    if (SHOTS) await a.locator('[data-weekly-tiles]').screenshot({ path: `${SHOTS}/545-weekly-big.png` }).catch(() => {})

    // ── 3. 작은 금액은 예전 크기 그대로 (시급 1만 원대 → 6자리 이하)
    await rest(`jobs?id=eq.${J}`, 'PATCH', { hourly_wage: 10320 })
    await open(a, `/admin/jobs/${J}?tab=pay`)
    await a.locator('[data-pay-summary]').waitFor({ timeout: 15000 }).catch(() => {})
    const small = await cells(a, '[data-pay-summary] [data-num-fit]')
    ok("작은 금액: 정산 탭 두 칸 예전 그대로 'text-lg'", small.length === 2 && small.every((c) => c.digits <= 6 && has(c.cls, 'text-lg') && !c.cls.includes('sm:text-lg')), JSON.stringify(small))

    // ── 4. 긴급 투입 QR: 행사 날 · 진행 중 → 예전 그대로 QR (이유 카드 없음)
    const qr = (p) => open(p, `/admin/jobs/${J}/qr`)
    await qr(a)
    ok('행사 날: QR 그대로 · 이유 카드 없음 · 머리 줄은 오늘 날짜', (await a.locator('[data-qr-big-open]').count()) === 1 && (await a.locator('[data-qr-why]').count()) === 0 && one(await a.locator('[data-qr-date]').innerText().catch(() => '')).startsWith(fmtDate(today)) && (await a.locator('[data-qr-dday]').count()) === 0, one(await a.locator('[data-qr-date]').innerText().catch(() => '')))

    // ── 5. 아직 전 (3일 뒤 하루 행사)
    const fut = kday(3)
    await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: fut, end_date: fut, status: 'open' })
    await qr(a)
    const why = a.locator('[data-qr-why]')
    ok("아직 전: '행사 날에 열면 QR이 생겨요' · QR 없음", (await why.getAttribute('data-qr-why').catch(() => '')) === 'future' && one(await why.innerText().catch(() => '')).includes('행사 날에 열면 QR이 생겨요') && (await a.locator('[data-qr-big-open]').count()) === 0, one(await why.innerText().catch(() => '')))
    ok(`아직 전: 설명에 행사 날짜(${fmtDate(fut)})`, one(await why.innerText().catch(() => '')).includes(`${fmtDate(fut)} 행사 날에 이 화면을 다시 열어 주세요`))
    const head = one(await a.locator('[data-qr-date]').innerText().catch(() => ''))
    ok(`머리 줄: 오늘(${fmtDate(today)}) 대신 행사 날짜 ${fmtDate(fut)} + 'D-3'`, head.startsWith(fmtDate(fut)) && !head.includes(fmtDate(today)) && one(await a.locator('[data-qr-dday]').innerText().catch(() => '')) === 'D-3', head)
    ok("다음에 할 일: '지원자 보기' → 지원자 탭", (await a.locator('[data-qr-next="future"]').getAttribute('href').catch(() => '')) === `/admin/jobs/${J}?tab=apps` && one(await a.locator('[data-qr-next]').innerText().catch(() => '')) === '지원자 보기')
    ok('합류한 사람 칸 없음 (QR이 없을 때 예전 그대로)', (await a.locator('[data-qr-joined-count]').count()) === 0)
    ok('아직 전 화면 옆으로 안 밀림', await noSide(a))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/545-qr-future.png`, fullPage: true }).catch(() => {})
    // 여러 날 행사: 머리 줄은 'M/D ~ M/D'
    await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: kday(2), end_date: kday(4) })
    await qr(a)
    const head2 = one(await a.locator('[data-qr-date]').innerText().catch(() => ''))
    ok(`여러 날 행사: 머리 줄 '${fmtDate(kday(2))} ~ ${fmtDate(kday(4))}' + D-2`, head2.startsWith(`${fmtDate(kday(2))} ~ ${fmtDate(kday(4))}`) && one(await a.locator('[data-qr-dday]').innerText().catch(() => '')) === 'D-2', head2)
    await open(a, `/admin/jobs/${J}?tab=apps`)
    await qr(a)
    await a.locator('[data-qr-next="future"]').click()
    await a.waitForURL((u) => /tab=apps/.test(String(u)), { timeout: 10000 }).catch(() => {})
    ok("'지원자 보기' 누르면 공고 지원자 탭", /\/admin\/jobs\/[^/]+\?tab=apps/.test(a.url()), a.url())

    // ── 6. 끝난 행사: 지난날 (모집중으로 남아 있어도) · '종료'로 바꾼 행사
    await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: kday(-3), end_date: kday(-2), status: 'open' })
    await qr(a)
    ok("지난 행사: '끝난 행사예요' → '정산 보기'(정산 탭) · D-n 없음", (await why.getAttribute('data-qr-why').catch(() => '')) === 'ended' && one(await why.innerText().catch(() => '')).includes('끝난 행사예요') && (await a.locator('[data-qr-next="ended"]').getAttribute('href').catch(() => '')) === `/admin/jobs/${J}?tab=pay` && (await a.locator('[data-qr-dday]').count()) === 0)
    ok(`지난 행사: 머리 줄은 행사 날짜 ${fmtDate(kday(-3))} ~`, one(await a.locator('[data-qr-date]').innerText().catch(() => '')).startsWith(`${fmtDate(kday(-3))} ~ ${fmtDate(kday(-2))}`))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/545-qr-ended.png`, fullPage: true }).catch(() => {})
    await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, status: 'done' })
    await qr(a)
    ok("오늘 행사지만 '종료'로 바꿈: '끝난 행사예요' · QR 없음 · 머리 줄 오늘", (await why.getAttribute('data-qr-why').catch(() => '')) === 'ended' && (await a.locator('[data-qr-big-open]').count()) === 0 && one(await a.locator('[data-qr-date]').innerText().catch(() => '')).startsWith(fmtDate(today)))

    // ── 7. 취소된 공고 (미래여도 취소가 먼저)
    await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: fut, end_date: fut, status: 'cancelled' })
    await qr(a)
    ok("취소된 공고: '취소된 공고예요' → '공고로 돌아가기' · D-n 없음", (await why.getAttribute('data-qr-why').catch(() => '')) === 'cancelled' && one(await why.innerText().catch(() => '')).includes('취소된 공고예요') && (await a.locator('[data-qr-next="cancelled"]').getAttribute('href').catch(() => '')) === `/admin/jobs/${J}` && (await a.locator('[data-qr-dday]').count()) === 0)

    // ── 8. 임시저장 (오늘이어도 QR 없음)
    await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: today, end_date: today, status: 'draft' })
    await qr(a)
    ok("임시저장: '임시저장한 공고예요' + '모집중'으로 올리라는 설명 → '공고 고치기'", (await why.getAttribute('data-qr-why').catch(() => '')) === 'draft' && one(await why.innerText().catch(() => '')).includes('임시저장한 공고예요') && one(await why.innerText().catch(() => '')).includes("'모집중'으로 올리면") && (await a.locator('[data-qr-next="draft"]').getAttribute('href').catch(() => '')) === `/admin/jobs/${J}/edit` && (await a.locator('[data-qr-big-open]').count()) === 0)
    ok('임시저장 화면 옆으로 안 밀림', await noSide(a))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/545-qr-draft.png`, fullPage: true }).catch(() => {})

    // ── 9. 움직임 줄이기: 아이콘·D-n 움직임 없음
    await rest(`jobs?id=eq.${J}`, 'PATCH', { start_date: fut, end_date: fut, status: 'open' })
    const r = await mk(A, { reducedMotion: 'reduce' })
    await qr(r)
    const anim = await r.evaluate(() => [document.querySelector('[data-qr-why] > span'), document.querySelector('[data-qr-dday]')].map((e) => (e ? getComputedStyle(e).animationName : 'missing')))
    ok('움직임 줄이기: 아이콘·D-n 움직임 없음', anim.every((x) => x === 'none'), JSON.stringify(anim))
    await qr(a)
    const animOn = await a.evaluate(() => getComputedStyle(document.querySelector('[data-qr-why] > span')).animationName).catch(() => 'missing')
    ok('보통 때는 아이콘이 톡 (pop)', animOn === 'pop', animOn)

    // ── 10. 회사 분리: C2 관리자는 이 공고 QR 화면을 못 엶 · 자기 회사 공고는 이유 카드 (대조)
    const c = await mk(A2, { company: C2 })
    const res = await open(c, `/admin/jobs/${J}/qr`)
    const ctext = one(await c.locator('body').innerText().catch(() => ''))
    ok('다른 회사 관리자: 우리 공고 QR 화면·이유 카드 없음', (await c.locator('[data-qr-why]').count()) === 0 && !ctext.includes(base.title), String(res?.status()))
    await open(c, `/admin/jobs/${K2}/qr`)
    ok("대조: C2 관리자는 자기 공고(5일 뒤)에 '아직 전' 카드 + D-5", (await c.locator('[data-qr-why]').getAttribute('data-qr-why').catch(() => '')) === 'future' && one(await c.locator('[data-qr-dday]').innerText().catch(() => '')) === 'D-5' && one(await c.locator('.print-sheet h1').innerText().catch(() => '')) === '둘째회사 행사545')
    const aRes = await open(a, `/admin/jobs/${K2}/qr`)
    ok('우리 회사 관리자는 C2 공고 QR 이유 카드를 못 봄', (await a.locator('[data-qr-why]').count()) === 0 && !one(await a.locator('body').innerText().catch(() => '')).includes('둘째회사 행사545'), String(aRes?.status()))

    ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    await rest(`jobs?id=eq.${J}`, 'PATCH', keep).catch(() => {})
    for (let i = 1; i <= people.length; i++) {
      await rest(`applications?id=eq.${id('eeeeeeee', i)}`, 'DELETE').catch(() => {})
      await rest(`attendance?id=eq.${id('dddddddd', i)}`, 'DELETE').catch(() => {})
    }
    for (const u of [W2, W3, W4, A2]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`jobs?id=eq.${K2}`, 'DELETE').catch(() => {})
    await rest(`company_members?user_id=eq.${A2}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
