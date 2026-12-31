// ✏️ 정기 개선 2026-12-31 10:35 새 파일
// 기능(관리자 현장 운영 · 정산) · 정산 탭 '지급 전 확인' — '🎌 공휴일 근무 n건 · 가산 안 넣음' (그 회사 설정이 5인 이상일 때만 · 지급 전 · 추가지급 0원 · 출퇴근 다 찍힌 근무)
//   둘째 줄 첫 사람 · M/D 공휴일 이름 (외 n건) · ≈ 가산 어림(시급만) → 누르면 출퇴근 탭 그 사람 기록 칸(&fix=) · 회사 사이 자료 분리
// 디자인 · 가입 폼 휴대폰 키보드 '다음'(Enter)으로 다음 칸 (enterkeyhint=next · 마지막 칸은 그대로 보내기 · 한글 조합 중 무시 · 테두리 0.3s · 움직임 줄이기면 없음)
// 360px 옆으로 넘침 없음 · 급여 계산 규칙·서버 값은 그대로
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 4줄은 batch714와 같은 로그인 도우미
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)
const X = 'aaaaaaaa-0000-4000-8000-000000007152' // 남의715 대표
const wk = (n) => `bbbbbbbb-0000-4000-8000-00000000715${n}`
const WK = [1, 2, 3, 4, 5].map(wk) // 근무자 (휴대폰 없음)
const co = (n) => `99999999-0000-4000-8000-00000000715${n}`
const C5 = co(1) // 5인 이상
const CN = co(2) // 5인 미만 (같은 대표)
const CX = co(3) // 소속 안 된 회사 (5인 이상)
const jb = (n) => `cccccccc-0000-4000-8000-00000000715${n}`
const JP = jb(1) // 휴일715 · 지난 공휴일 시급
const JD = jb(2) // 휴일715 · 지난 공휴일 일당
const JH = jb(3) // 휴일715 · 공휴일 아닌 날
const JC = jb(4) // 쉼715 (5인 미만) · 지난 공휴일
const JX = jb(5) // 남의715 · 지난 공휴일
const JOBS = [JP, JD, JH, JC, JX]
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const FIXED = { '01-01': '신정', '03-01': '삼일절', '05-05': '어린이날', '06-06': '현충일', '08-15': '광복절', '10-03': '개천절', '10-09': '한글날', '12-25': '성탄절' }
const ymd = (d) => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10)
const hol = (s) => FIXED[s.slice(5)] ?? null
const md = (s) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`
const won = (n) => `${n.toLocaleString('ko-KR')}원`

;(async () => {
  let PAST = null
  for (let d = 1; d <= 120 && !PAST; d++) if (hol(ymd(-d))) PAST = { date: ymd(-d), name: hol(ymd(-d)), d }
  let PLAIN = null
  for (let d = PAST.d + 1; d <= PAST.d + 10 && !PLAIN; d++) if (!hol(ymd(-d))) PLAIN = ymd(-d)
  console.log(`(오늘 ${ymd(0)} · 지난 공휴일 ${PAST.date} ${PAST.name} · 평일 ${PLAIN})`)
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
  for (const [id, name, code, five] of [[C5, '휴일715', 'HD7151ZQ', true], [CN, '쉼715', 'HD7152ZQ', false], [CX, '남의715', 'HD7153ZQ', true]]) {
    await rest('companies', 'POST', { ...c1, id, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at, workplace_5plus: five })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표715', phone: null, is_super: false, active: true })
  await rest('users', 'POST', { ...ua, id: X, name: '남대표715', phone: null, is_super: false, active: true })
  const WN = ['가휴일715', '나휴일715', '다휴일715', '라휴일715', '마휴일715']
  const UR = {}
  for (const [i, u] of WK.entries()) { UR[u] = { ...uw, id: u, name: WN[i], phone: null, emergency_phone: null, bank_account: null }; await rest('users', 'POST', UR[u]) }
  for (const c of [C5, CN]) await rest('company_members', 'POST', { company_id: c, user_id: O, role: 'owner', created_at: at })
  await rest('company_members', 'POST', { company_id: CX, user_id: X, role: 'owner', created_at: at })
  const JR = {}
  const job = (id, company_id, title, date, extra) => rest('jobs', 'POST', (JR[id] = { ...base, id, company_id, title, status: 'closed', start_date: date, end_date: date, meeting_point: '정문 앞', manager_phone: null, manager_name: null, hourly_wage: 12000, premium_enabled: false, start_time: '09:00:00', end_time: '18:00:00', break_minutes: 60, created_at: at, applications: [], conditions: [], ...extra }))
  await job(JP, C5, '지난715 시급', PAST.date)
  await job(JD, C5, '지난715 일당', PAST.date, { pay_type: 'daily', daily_wage: 150000 })
  await job(JH, C5, '평일715 시급', PLAIN)
  await job(JC, CN, '쉼715 시급', PAST.date)
  await job(JX, CX, '남의715 시급', PAST.date)
  let seq = 10
  const rid = () => `dddddddd-0000-4000-8000-0000007150${seq++}`
  const app = (job_id, company_id, user_id) => rest('applications', 'POST', { id: rid(), job: JR[job_id], user: UR[user_id], job_id, company_id, user_id, status: 'approved', available_dates: null, message: null, position: null, admin_memo: null, created_at: at, decided_at: at })
  for (const u of WK.slice(0, 4)) await app(JP, C5, u)
  await app(JD, C5, WK[0])
  await app(JH, C5, WK[0])
  await app(JC, CN, WK[0])
  await app(JX, CX, WK[4])
  // 기록: 가·나 09~18 (휴게 60분 빼고 8시간) 지급 전 추가지급 0 → 2건 · 다 추가지급 50,000원 → 안 셈 · 라 지급 완료 → 안 셈
  const AT = {}
  const att = (key, job_id, company_id, user_id, date, extra = {}) => rest('attendance', 'POST', { id: (AT[key] = rid()), job: JR[job_id], user: UR[user_id], adj_in: null, adj_out: null, sched_start: null, sched_end: null, ot_minutes: null, ot_status: null, break_override: null, note: null, job_id, company_id, user_id, work_date: date, clock_in: kst(date, '09:00'), clock_out: kst(date, '18:00'), extra_pay: 0, deduction: 0, paid: false, paid_at: null, confirmed: true, created_at: at, ...extra })
  await att('ga', JP, C5, WK[0], PAST.date)
  await att('na', JP, C5, WK[1], PAST.date)
  await att('da', JP, C5, WK[2], PAST.date, { extra_pay: 50000 })
  await att('ra', JP, C5, WK[3], PAST.date, { paid: true, paid_at: at })
  await att('dd', JD, C5, WK[0], PAST.date)
  await att('hh', JH, C5, WK[0], PLAIN)
  await att('cc', JC, CN, WK[0], PAST.date)
  await att('xx', JX, CX, WK[4], PAST.date)

  const b = await chromium.launch()
  const errs = []
  const page = async (company, who = O, { reduce = false, width = 360, guest = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (!guest) await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const payTab = async (p, jobId) => {
    const r = await p.goto(`${D}/admin/jobs/${jobId}?tab=pay`, { waitUntil: 'networkidle' })
    await p.waitForTimeout(400)
    return r?.status()
  }
  const box = (p) => p.locator('[data-pay-holiday]')
  try {
    // ── 1. 5인 이상 · 시급 공고 · 공휴일 근무 2건 (가·나) ──
    {
      const p = await page(C5)
      await payTab(p, JP)
      const bx = box(p)
      ok('정산 탭에 공휴일 근무 상자 (2건 · 추가지급 있음·지급 완료는 안 셈)', (await bx.count()) === 1 && (await bx.getAttribute('data-pay-holiday')) === '2', String(await bx.getAttribute('data-pay-holiday').catch(() => null)))
      const t = sp(await bx.innerText().catch(() => ''))
      ok('윗줄 "공휴일 근무 2건 · 가산 안 넣음 · 확인 ›"', t.includes('공휴일 근무 2건 · 가산 안 넣음') && t.includes('확인 ›'), t)
      ok(`둘째 줄 첫 사람 · ${md(PAST.date)} ${PAST.name} (외 1건)`, t.includes(`가휴일715 · ${md(PAST.date)} ${PAST.name} (외 1건)`), t)
      const want = Math.floor(480 * (12000 / 60) * 0.5)
      ok(`가산 어림 ≈ ${won(want)} (8시간 × 시급 × 50%)`, t.includes(`≈ ${won(want)}`) && (await p.locator('[data-pay-holiday-top]').getAttribute('data-pay-holiday-top')) === String(want), t)
      ok('"앱이 휴일 가산을 더하지 않아요" 안내', t.includes('앱이 휴일 가산을 더하지 않아요'))
      const href = await bx.getAttribute('href')
      ok('누르면 출퇴근 탭 그 사람 기록 칸 (&fix=·#att-)', href === `/admin/jobs/${JP}?tab=att&date=${PAST.date}&fix=${WK[0]}&from=pay#att-${WK[0]}`, href)
      ok('지급 전 확인 버튼 수에 들어감', Number(await p.locator('[data-pay-sit="check"]').getAttribute('data-pay-sit-n')) >= 2)
      ok('상자 떠오름 0.25s', (await anim(bx)).startsWith('rise 0.25s'), await anim(bx))
      ok('360px 옆으로 넘침 없음', await noSide(p))
      const [w1, w2] = await bx.evaluate((e) => [e.getBoundingClientRect().right, innerWidth])
      ok('상자가 화면 안', w1 <= w2 + 0.5, `${w1}/${w2}`)
      if (SHOTS) await bx.screenshot({ path: `${SHOTS}/pay-holiday.png` })
      // 누르면 → 그 사람 기록 칸 열림 + 기존 '추가지급에 넣기'
      await bx.click()
      await p.waitForURL(/tab=att/)
      await p.waitForTimeout(600)
      ok('출퇴근 탭으로 (fix=가)', p.url().includes(`fix=${WK[0]}`), p.url())
      ok('기록 칸 열림 + 휴일 가산 넣기 줄', (await p.locator('[data-att-edit="open"] [data-holiday-fill]').count()) > 0)
      const srv = (await rest(`attendance?id=eq.${AT.ga}`))?.[0]
      ok('서버 값 그대로 (추가지급 0)', srv && Number(srv.extra_pay) === 0, String(srv?.extra_pay))
      await p.context().close()
    }
    // ── 2. 일당 공고: 건수만 · 어림 없음 ──
    {
      const p = await page(C5)
      await payTab(p, JD)
      const bx = box(p)
      const t = sp(await bx.innerText().catch(() => ''))
      ok('일당 공고도 상자 (1건 · 외 없음)', (await bx.getAttribute('data-pay-holiday').catch(() => null)) === '1' && !t.includes('(외'), t)
      ok('일당은 ≈ 어림 안 보임', !t.includes('≈') && (await p.locator('[data-pay-holiday-top]').getAttribute('data-pay-holiday-top')) === '0', t)
      await p.context().close()
    }
    // ── 3. 공휴일 아닌 날 · 5인 미만 회사: 상자 없음 ──
    {
      const p = await page(C5)
      await payTab(p, JH)
      ok('공휴일 아닌 날은 상자 없음', (await box(p).count()) === 0)
      await p.context().close()
      const q = await page(CN)
      await payTab(q, JC)
      ok('5인 미만 회사는 상자 없음', (await box(q).count()) === 0)
      ok('5인 미만 회사 정산 탭은 그대로 열림', (await q.locator('[data-pay-sit="check"], [data-pay-sit-empty="check"]').count()) > 0)
      await q.context().close()
    }
    // ── 4. 회사 사이 자료 분리 ──
    {
      const p = await page(C5)
      const st = await payTab(p, JX)
      const body = await p.locator('body').innerText()
      ok('남의 회사 공고 정산 탭: 상자·이름 안 보임', (await box(p).count()) === 0 && !body.includes('마휴일715'), String(st))
      await p.context().close()
      const q = await page(CN)
      await payTab(q, JP)
      const body2 = await q.locator('body').innerText()
      ok('같은 대표라도 다른 회사(쉼715)로 고르면 휴일715 공고 상자 안 보임', (await box(q).count()) === 0 && !body2.includes('가휴일715'))
      await q.context().close()
      const x = await page(CX, X)
      await payTab(x, JX)
      ok('대조: 남의715 대표는 자기 공고 상자 봄 (1건)', (await box(x).getAttribute('data-pay-holiday').catch(() => null)) === '1')
      await x.context().close()
    }
    // ── 5. 추가지급을 넣거나 지급하면 줄어듦 ──
    {
      await rest(`attendance?id=eq.${AT.ga}`, 'PATCH', { extra_pay: 48000 })
      const p = await page(C5)
      await payTab(p, JP)
      const t = sp(await box(p).innerText().catch(() => ''))
      ok('가에게 추가지급을 넣으면 1건 · 나만', (await box(p).getAttribute('data-pay-holiday').catch(() => null)) === '1' && t.includes('나휴일715') && !t.includes('가휴일715'), t)
      await rest(`attendance?id=eq.${AT.na}`, 'PATCH', { paid: true, paid_at: at })
      await payTab(p, JP)
      ok('나까지 지급 완료면 상자 없음', (await box(p).count()) === 0)
      await p.context().close()
      await rest(`attendance?id=eq.${AT.ga}`, 'PATCH', { extra_pay: 0 })
      await rest(`attendance?id=eq.${AT.na}`, 'PATCH', { paid: false, paid_at: null })
    }
    // ── 6. 움직임 줄이기 ──
    {
      const p = await page(C5, O, { reduce: true })
      await payTab(p, JP)
      ok('움직임 줄이기: 상자 떠오름 없음', (await anim(box(p))).startsWith('none'), await anim(box(p)))
      await p.context().close()
    }

    // ── 7. 가입 폼: 키보드 '다음'(Enter)으로 다음 칸 ──
    {
      const p = await page(null, null, { guest: true })
      await p.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(400)
      const name = p.locator('form #name')
      ok('이름 칸 enterkeyhint="next"', (await name.getAttribute('enterkeyhint')) === 'next')
      // 다음에 보이는 칸 (숨은·접힌·체크·파일·tabIndex -1 빼고)
      const order = await p.evaluate(() => {
        const SKIP = new Set(['hidden', 'checkbox', 'radio', 'file', 'submit', 'button', 'reset', 'range', 'color', 'image'])
        const f = document.querySelector('#name').form
        return Array.from(f.querySelectorAll('input, select, textarea')).filter((el) => !el.disabled && el.tabIndex >= 0 && !(el.tagName === 'INPUT' && (SKIP.has(el.type) || el.readOnly)) && !el.closest('[aria-hidden="true"], [inert]') && el.getClientRects().length > 0).map((el) => el.id || el.name)
      })
      const iName = order.indexOf('name')
      const url0 = p.url()
      await name.fill('테스트')
      await name.press('Enter')
      await p.waitForTimeout(120)
      const act = await p.evaluate(() => ({ id: document.activeElement?.id || document.activeElement?.getAttribute('name'), land: document.activeElement?.hasAttribute('data-enter-land'), anim: getComputedStyle(document.activeElement).animationName }))
      ok(`Enter → 다음 칸(${order[iName + 1]})으로`, act.id === order[iName + 1], `${act.id}`)
      ok('보내지 않음 (주소 그대로 · 이름 그대로)', p.url() === url0 && (await name.inputValue()) === '테스트')
      ok('옮겨 간 칸 테두리 한 번 (flash-ring)', act.land === true && act.anim === 'flash-ring', JSON.stringify(act))
      await p.waitForTimeout(500)
      ok('0.4초 뒤 표시 지움', !(await p.evaluate(() => document.activeElement?.hasAttribute('data-enter-land'))))
      ok('자동 막이 칸(website)은 순서에 없음', !order.includes('website'))
      // 휴대폰 → 다음 칸 (비밀번호)
      const iPhone = order.indexOf('phone')
      if (iPhone >= 0) {
        await p.locator('form #phone').fill('010')
        await p.locator('form #phone').press('Enter')
        await p.waitForTimeout(120)
        const id2 = await p.evaluate(() => document.activeElement?.id || document.activeElement?.getAttribute('name'))
        ok(`휴대폰 칸 Enter → ${order[iPhone + 1]}`, id2 === order[iPhone + 1], id2)
      }
      // 한글 조합 중 Enter는 그대로 (칸 안 옮김)
      await name.focus()
      const stay = await p.evaluate(() => {
        const el = document.querySelector('form #name')
        const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true, isComposing: true })
        el.dispatchEvent(ev)
        return { same: document.activeElement === el, prevented: ev.defaultPrevented }
      })
      ok('한글 조합 중 Enter는 칸 안 옮김', stay.same && !stay.prevented, JSON.stringify(stay))
      // 마지막 칸: '다음' 표시 없음 · Enter 막지 않음
      const last = order[order.length - 1]
      const lastInfo = await p.evaluate((id) => {
        const el = document.getElementById(id) || document.querySelector(`form [name="${id}"]`)
        if (!(el instanceof HTMLInputElement)) return { input: false }
        el.focus()
        const ev = new KeyboardEvent('keydown', { key: 'Enter', bubbles: true, cancelable: true })
        el.dispatchEvent(ev)
        return { input: true, hint: el.getAttribute('enterkeyhint'), prevented: ev.defaultPrevented }
      }, last)
      ok(`마지막 칸(${last})은 '다음' 표시 없음 · Enter 그대로`, !lastInfo.input || (lastInfo.hint !== 'next' && !lastInfo.prevented), JSON.stringify(lastInfo))
      ok('가입 화면 360px 옆으로 넘침 없음', await noSide(p))
      await p.context().close()
    }
    // 움직임 줄이기: 칸은 옮기되 테두리 움직임 없음
    {
      const p = await page(null, null, { guest: true, reduce: true })
      await p.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
      await p.locator('form #name').press('Enter')
      await p.waitForTimeout(120)
      const act = await p.evaluate(() => ({ id: document.activeElement?.id, inline: document.activeElement?.style.animation, anim: getComputedStyle(document.activeElement).animationName }))
      ok('움직임 줄이기: 칸은 옮기고 테두리 움직임 없음', act.id && act.id !== 'name' && !act.inline && act.anim === 'none', JSON.stringify(act))
      await p.context().close()
    }
    // 업체 가입·회사 시작 폼도 같은 동작 · 로그인 폼은 그대로
    {
      const p = await page(null, null, { guest: true })
      await p.goto(`${D}/signup?type=vendor`, { waitUntil: 'networkidle' })
      const biz = p.locator('form #biz_name')
      ok('업체 가입: 상호 칸 enterkeyhint="next"', (await biz.getAttribute('enterkeyhint')) === 'next')
      await biz.press('Enter')
      await p.waitForTimeout(120)
      ok('업체 가입: Enter → 다음 칸', (await p.evaluate(() => document.activeElement?.id)) !== 'biz_name')
      await p.goto(`${D}/start`, { waitUntil: 'networkidle' })
      const cn = p.locator('form #company_name')
      if (await cn.count()) {
        ok('회사 시작: 회사 이름 칸 enterkeyhint="next"', (await cn.getAttribute('enterkeyhint')) === 'next')
        await cn.press('Enter')
        await p.waitForTimeout(120)
        ok('회사 시작: Enter → 다음 칸 · 보내지 않음', (await p.evaluate(() => document.activeElement?.id)) !== 'company_name' && p.url().endsWith('/start'))
      } else ok('회사 시작 폼 보임', false)
      await p.goto(`${D}/login`, { waitUntil: 'networkidle' })
      ok('로그인 폼은 그대로 (다음 표시 안 붙임)', (await p.locator('form [data-enter-next]').count()) === 0 && (await p.locator('[data-enter-next-form]').count()) === 0)
      await p.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('실행 오류 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const j of JOBS) {
      await rest(`attendance?job_id=eq.${j}`, 'DELETE')
      await rest(`applications?job_id=eq.${j}`, 'DELETE')
      await rest(`jobs?id=eq.${j}`, 'DELETE')
    }
    for (const c of [C5, CN, CX]) await rest(`company_members?company_id=eq.${c}`, 'DELETE')
    for (const u of [O, X, ...WK]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of [C5, CN, CX]) await rest(`companies?id=eq.${c}`, 'DELETE')
    console.log(fails ? `FAIL ${fails}` : 'ALL PASS')
    process.exit(fails ? 1 : 0)
  }
})()
