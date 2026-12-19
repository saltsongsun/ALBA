// 묶음 597 (정기 개선 2026-12-18 21:35 KST)
// 기능 · 공고 쓰기·고치기 '같은 날 다른 행사' (여러 회사를 맡은 관리자 · 같은 날 공고를 두 번 올리거나 같은 사람이 두 곳에 겹치지 않게)
//   고른 날짜에 이미 있는 이 회사 공고 + 내가 대표·관리자로 있는 다른 회사 행사 (짧은 이름 · 날짜·시간 · 확정 n명)
//   새 공고 시간과 겹치면 '시간 겹침 n' · 겹치는 것 먼저 · 시간 띠(새 공고 · 그 행사 · 겹침)
//   다른 회사 임시 저장·취소 공고는 빼고 · 고치는 공고 자신은 뺌 · 날짜를 바꾸면 사라짐
// 디자인 · 새 공고 날짜 칩(오늘·내일·토·일)에 이미 행사가 있는 날 점 · 카드 0.25초 내려옴 · 움직임 줄이기면 없음
// 자료 분리 점검 43:
//   이 회사만 맡은 관리자 · 최고 관리자(소속 아닌 회사)에겐 다른 회사 공고가 화면 글에도 없음 · 셋째 회사(소속 아님)는 누구에게도 없음
// node scripts/qa/batch597.cjs <default 앱> <default 가짜> <shots>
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x5970000 + n).toString(16).padStart(12, '0')}`
// C2: N이 함께 맡은 둘째 회사 · C3: N이 맡지 않은 셋째 회사 · N: C1·C2 관리자 · K: C1만
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [N, K] = [1, 2].map((n) => id('aaaaaaaa', n))
const [P, Q] = [1, 2].map((n) => id('bbbbbbbb', n))
const [JC1, JB, JD, JE, JF, JG] = [1, 2, 3, 4, 5, 6].map((n) => id('cccccccc', n))
const APPS = [1, 2, 3].map((n) => id('11111111', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const T1 = addDays(today, 1)
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  for (const [co, name, code] of [[C2, '주식회사 둘째597', 'ZZZZ5971'], [C3, '셋째597', 'ZZZZ5972']]) {
    await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  for (const [uid, name, phone] of [[N, '두회사597', '01059700001'], [K, '한회사597', '01059700002']]) {
    await rest('users', 'POST', { ...ua, id: uid, name, phone, is_super: false })
  }
  for (const [co, uid, role] of [[C1, N, 'admin'], [C2, N, 'owner'], [C1, K, 'admin']]) await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  const userRow = {}
  for (const [uid, name, phone] of [[P, '구칠가', '01059700011'], [Q, '구칠나', '01059700012']]) {
    userRow[uid] = { ...uw, id: uid, name, phone, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], birth_date: '1999-05-05', member_type: 'worker', photo_at: null, created_at: at }
    await rest('users', 'POST', userRow[uid])
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
  // 내일: C1 이회사(10~14 · 확정 2) · C2 둘째(내일~모레 13~18) · C2 임시 저장 · C2 취소 · C3 셋째 · 10일 뒤: C1 임시 저장 (이 회사 것은 보임)
  for (const [jid, co, cname, title, status, start, end, st, et] of [
    [JC1, C1, '주식회사 테스트', '이회사 행사597', 'open', T1, T1, '10:00', '14:00'],
    [JB, C2, '주식회사 둘째597', '둘째 행사597', 'open', T1, addDays(today, 2), '13:00', '18:00'],
    [JD, C2, '주식회사 둘째597', '둘째 임시597', 'draft', T1, T1, '09:00', '18:00'],
    [JE, C2, '주식회사 둘째597', '둘째 취소597', 'cancelled', T1, T1, '09:00', '18:00'],
    [JF, C3, '셋째597', '셋째 행사597', 'open', T1, T1, '09:00', '18:00'],
    [JG, C1, '주식회사 테스트', '이회사 임시597', 'draft', addDays(today, 10), addDays(today, 10), '09:00', '18:00'],
  ]) {
    await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: cname }, title, status, start_date: start, end_date: end, start_time: `${st}:00`, end_time: `${et}:00`, headcount: 3, pay_day: null, required_docs: [], applications: [], attendance: [], created_at: at })
  }
  const [fc1] = await rest(`jobs?id=eq.${JC1}`)
  const [ff] = await rest(`jobs?id=eq.${JF}`)
  for (const [aid, jid, co, uid, full] of [[APPS[0], JC1, C1, P, fc1], [APPS[1], JC1, C1, Q, fc1], [APPS[2], JF, C3, P, ff]]) {
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: userRow[uid] })
  }

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, wide = false } = {}) => {
    const ctx = await b.newContext(wide ? { viewport: { width: 1280, height: 900 }, locale: 'ko-KR' } : { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const card = (p) =>
    p.evaluate(() => {
      const c = document.querySelector('[data-same-day]')
      if (!c) return null
      return {
        n: c.getAttribute('data-same-day'),
        clash: c.getAttribute('data-same-day-clash'),
        head: (c.querySelector('p')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
        rows: [...c.querySelectorAll('[data-same-day-job]')].map((r) => ({
          id: r.getAttribute('data-same-day-job'),
          co: (r.querySelector('[data-same-day-co]')?.textContent ?? '').trim(),
          own: r.hasAttribute('data-own'),
          clash: r.hasAttribute('data-clash'),
          text: r.textContent.replace(/\s+/g, ' ').trim(),
          bars: r.querySelectorAll('[data-same-day-bar] > span').length,
        })),
        text: c.textContent.replace(/\s+/g, ' ').trim(),
        anim: getComputedStyle(c).animationName,
        w: c.getBoundingClientRect().width,
      }
    })
  const setTime = async (p, st, et) => {
    await p.fill('input[name=start_time]', st)
    await p.fill('input[name=end_time]', et)
    await p.waitForTimeout(350)
  }

  try {
    // ── 1. N(C1·C2 관리자) · 지금 C1 · 새 공고 ──
    const n1 = await mk(N, { company: C1 })
    await n1.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    const html1 = await n1.content()
    ok('N(C1): 날짜를 고르기 전엔 같은 날 카드 없음', !(await card(n1)))
    const busy = await n1.locator('[data-quick-date="tomorrow"]').getAttribute('data-quick-busy')
    ok("N(C1): '내일' 칩에 행사 점 (이 회사 + 둘째 회사 = 2개 이상)", Number(busy) >= 2 && (await n1.locator('[data-quick-date="tomorrow"] [data-quick-dot]').count()) === 1, String(busy))
    ok("N(C1): '내일' 칩 제목 '이날 행사 n개'", /^이날 행사 \d+개$/.test((await n1.locator('[data-quick-date="tomorrow"]').getAttribute('title')) ?? ''))
    // (다른 회사 임시 저장 공고는 예전부터 있는 '내 다른 회사 공고로 시작' 목록에 나올 수 있어 여기선 셋째·취소만 봄 · 카드에 안 나오는 건 아래에서 확인)
    ok('N(C1): 화면 글에 셋째 회사(소속 아님)·다른 회사 취소 공고 없음', !html1.includes('셋째 행사597') && !html1.includes('둘째 취소597'), ['셋째 행사597', '둘째 임시597', '둘째 취소597'].filter((t) => html1.includes(t)).join(','))
    await n1.click('[data-quick-date="tomorrow"]')
    await n1.waitForSelector('[data-same-day]', { timeout: 5000 })
    await n1.waitForTimeout(400)
    let c = await card(n1)
    const mine = (c?.rows ?? []).filter((r) => /597/.test(r.text))
    ok('N(C1): 내일 → 이 회사 + 둘째 회사 두 행 (셋째·임시·취소 없음)', mine.length === 2 && mine.some((r) => r.id === JC1) && mine.some((r) => r.id === JB) && !/셋째|임시597|취소597/.test(c.text), JSON.stringify(c?.rows?.map((r) => r.text)))
    const rc1 = c.rows.find((r) => r.id === JC1)
    const rb = c.rows.find((r) => r.id === JB)
    ok("N(C1): 이 회사 행 '이 회사' 칩 · '10:00~14:00 · 확정 2명'", rc1?.own && rc1.co === '이 회사' && /10:00~14:00 · 확정 2명/.test(rc1.text), rc1?.text)
    ok("N(C1): 둘째 회사 행은 짧은 이름 '둘째597' · 이틀 '~M/D'", rb && !rb.own && rb.co === '둘째597' && rb.text.includes(`~${md(addDays(today, 2))} 13:00~18:00`), rb?.text)
    ok("N(C1): 기본 시간 09:00~18:00 → 둘 다 '시간 겹침' + 머리 '시간 겹침 n'", rc1?.clash && rb?.clash && /시간 겹침 \d+/.test(c.head), c.head)
    ok("N(C1): 겹치면 '같은 사람을 두 곳에 확정하지 않게' 안내 + 띠 범례 '새 공고 · 그 행사 · 겹침'", c.text.includes('같은 사람을 두 곳에 확정하지 않게 봐 주세요') && /새 공고.*그 행사.*겹침/.test(c.text))
    ok('N(C1): 행마다 시간 띠 (새 공고 · 그 행사 · 겹침 조각)', rc1?.bars >= 3 && rb?.bars >= 3, `${rc1?.bars}/${rb?.bars}`)
    ok('N(C1): 카드 0.25초 내려옴 (움직임 있음)', c.anim !== 'none', c.anim)
    ok('N(C1): 360px 옆으로 밀리지 않음', await noSide(n1))
    if (SHOTS) {
      await n1.evaluate(() => document.querySelector('[data-quick-date="tomorrow"]').scrollIntoView({ block: 'start' }))
      await n1.evaluate(() => scrollBy(0, -90))
      await n1.waitForTimeout(400)
      await n1.screenshot({ path: `${SHOTS}/597-same-day.png` })
      await n1.locator('[data-same-day]').screenshot({ path: `${SHOTS}/597-same-day-card.png` })
    }
    // 시간을 15:00~17:00 → 둘째(13~18)만 겹침 · 겹치는 것이 먼저
    await setTime(n1, '15:00', '17:00')
    c = await card(n1)
    const o1 = c.rows.filter((r) => /597/.test(r.text))
    ok("N(C1): 15:00~17:00 → 둘째만 '시간 겹침' · 겹치는 행이 먼저", o1[0]?.id === JB && o1[0].clash && !c.rows.find((r) => r.id === JC1)?.clash, JSON.stringify(o1.map((r) => [r.co, r.clash])))
    // 밤샘 22:00~11:00 → 이 회사(10~14)와 10~11 겹침 · 둘째(13~18)는 안 겹침
    await setTime(n1, '22:00', '11:00')
    c = await card(n1)
    ok('N(C1): 밤샘 22:00~11:00 → 이 회사만 겹침 (다음날 아침 조각)', c.rows.find((r) => r.id === JC1)?.clash && !c.rows.find((r) => r.id === JB)?.clash)
    // 19:00~22:00 → 겹침 없음: 배지·범례 '겹침'·안내 없음
    await setTime(n1, '19:00', '22:00')
    c = await card(n1)
    const anyClash597 = c.rows.filter((r) => /597/.test(r.text)).some((r) => r.clash)
    ok("N(C1): 19:00~22:00 → 597 행 겹침 없음", !anyClash597)
    // 10일 뒤로 바꾸면 이 회사 임시 저장 공고만 (임시저장 글씨) · 내일 행사는 사라짐
    await n1.fill('input[name=start_date]', addDays(today, 10))
    await n1.waitForTimeout(400)
    c = await card(n1)
    ok("N(C1): 10일 뒤 → 이 회사 임시 저장 공고 '임시저장' · 내일 행사 없음", c && c.rows.some((r) => r.id === JG && r.own && r.text.includes('임시저장')) && !c.rows.some((r) => r.id === JC1 || r.id === JB), JSON.stringify(c?.rows?.map((r) => r.text)))
    // 행사 없는 날 → 카드 없음
    await n1.fill('input[name=start_date]', addDays(today, 40))
    await n1.waitForTimeout(400)
    ok('N(C1): 행사 없는 날 → 카드 사라짐', !(await card(n1)))

    // ── 2. N · 공고 고치기(JC1) → 자신은 빼고 둘째 · 범례 '이 공고' ──
    const n2 = await mk(N, { company: C1 })
    await n2.goto(`${D}/admin/jobs/${JC1}/edit?open=schedule`, { waitUntil: 'networkidle' })
    await n2.waitForSelector('[data-same-day]', { timeout: 5000 }).catch(() => {})
    c = await card(n2)
    ok("N(C1) 고치기: 자신 빼고 둘째 행 · 범례 '이 공고'", c && c.rows.some((r) => r.id === JB) && !c.rows.some((r) => r.id === JC1) && c.text.includes('이 공고'), JSON.stringify(c?.rows?.map((r) => r.text)))
    ok("N(C1) 고치기: 공고 시간 10:00~14:00 → 둘째(13~18)와 겹침", c?.rows.find((r) => r.id === JB)?.clash)

    // ── 3. N · 지금 C2 → 둘째가 '이 회사' · C1은 '테스트' · C2 임시 저장은 이 회사 것이라 보임 · 취소·셋째 없음 ──
    const n3 = await mk(N, { company: C2 })
    await n3.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    const html3 = await n3.content()
    await n3.click('[data-quick-date="tomorrow"]')
    await n3.waitForSelector('[data-same-day]', { timeout: 5000 })
    c = await card(n3)
    ok("N(C2): 둘째 '이 회사' · 테스트 '테스트' · 둘째 임시 저장 '임시저장'", c.rows.find((r) => r.id === JB)?.co === '이 회사' && c.rows.find((r) => r.id === JC1)?.co === '테스트' && c.rows.some((r) => r.id === JD && r.text.includes('임시저장')), JSON.stringify(c.rows.map((r) => [r.co, r.text])))
    ok("N(C2): 머리 '· 이 회사 n' · 3개 넘으면 '외 n개'", /· 이 회사 \d+/.test(c.head) && (c.rows.length <= 3) && (Number(c.n) <= 3 || c.text.includes(`외 ${Number(c.n) - 3}개`)), `${c.head} / ${c.n}`)
    ok('N(C2): 취소·셋째 회사 공고는 화면 글에도 없음', !html3.includes('둘째 취소597') && !html3.includes('셋째 행사597'))

    // ── 4. 자료 분리: K(C1만) · A(최고 관리자, C2·C3 소속 아님) ──
    const k1 = await mk(K, { company: C1 })
    await k1.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    const htmlK = await k1.content()
    ok('K(C1만): 화면 글에 둘째·셋째 회사 공고 없음', !/둘째 행사597|둘째 임시597|셋째 행사597|둘째597/.test(htmlK))
    await k1.click('[data-quick-date="tomorrow"]')
    await k1.waitForSelector('[data-same-day]', { timeout: 5000 })
    c = await card(k1)
    ok('K(C1만): 내일 → 이 회사 행만 (다른 회사 행 없음)', c.rows.every((r) => r.own) && c.rows.some((r) => r.id === JC1), JSON.stringify(c.rows.map((r) => r.co)))
    const a1 = await mk(A, { company: C1 })
    await a1.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    const htmlA = await a1.content()
    ok('A(최고 관리자 · C1): 소속 아닌 둘째·셋째 회사 공고 없음', !/둘째 행사597|둘째 임시597|셋째 행사597/.test(htmlA))
    // 고치기 화면도 같은 기준
    const k2 = await mk(K, { company: C1 })
    await k2.goto(`${D}/admin/jobs/${JC1}/edit`, { waitUntil: 'networkidle' })
    ok('K(C1만) 고치기: 둘째 회사 공고 없음', !/둘째 행사597|둘째597/.test(await k2.content()))

    // ── 5. 움직임 줄이기 · 넓은 화면 ──
    const r1 = await mk(N, { company: C1, reduce: true })
    await r1.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    await r1.click('[data-quick-date="tomorrow"]')
    await r1.waitForSelector('[data-same-day]', { timeout: 5000 })
    const anim = await r1.evaluate(() => {
      const c = document.querySelector('[data-same-day]')
      return [getComputedStyle(c).animationName, ...[...c.querySelectorAll('[data-same-day-bar] > span')].map((s) => getComputedStyle(s).animationName)]
    })
    ok('움직임 줄이기: 카드·띠 움직임 없음', anim.every((x) => x === 'none'), anim.join(','))
    const w1 = await mk(N, { company: C1, wide: true })
    await w1.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
    await w1.click('[data-quick-date="tomorrow"]')
    await w1.waitForSelector('[data-same-day]', { timeout: 5000 })
    c = await card(w1)
    const formW = await w1.evaluate(() => document.querySelector('[data-same-day]').closest('.grid').getBoundingClientRect().width)
    ok('넓은 화면: 카드가 한 줄 전체 (일정 칸 폭)', c && c.w > formW * 0.9, `${c?.w}/${formW}`)
    ok('넓은 화면: 옆으로 밀리지 않음', await noSide(w1))

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    fails++
    console.log('FAIL  예외 ' + e.message)
  } finally {
    await b.close()
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})()
