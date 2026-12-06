// 묶음 500 (정기 개선 2026-12-06 20:35 KST)
// 기능 · 홈 '오늘 그다음 근무': 오늘 근무가 두 곳 이상이면 (예: 낮엔 A회사, 밤엔 B회사) 위 오늘 근무 카드 밑에 한 줄
//   회사 첫 글자 · 'HH:MM 시작' · 다른 회사면 부르는 이름(주식회사 빼고) · 공고 이름 · 여럿이면 '외 n건' · 누르면 내 근무의 오늘 근무로
//   아직 시작 기록이 없고 시간이 남은 내 확정 근무만 — 지원만 한 근무 · 오늘을 안 고른 여러 날 행사 · 마친 근무 · 기록 없이 지난 근무 · 남의 근무는 안 셈
//   0.25초 동안 살짝 내려오며 나타남 (움직임 줄이기면 없음) · 360px 안에
// 디자인 · 글자 크게 보기: 할 일 문장이 '…'로 잘리지 않고 두 줄까지 (내 근무 할 일 카드 · 홈 오늘 근무 카드 · 공고 아래 지원 바)
//   문의 목록 · 공고 회사 줄: 회사 이름이 칩에 밀려 잘리면 칩이 아랫줄로 — 보통 글자 크기에서는 그대로 한 줄
// node scripts/qa/batch500.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const OTHER = 'bbbbbbbb-0000-4000-8000-000000500099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5000000 + n).toString(16).padStart(12, '0')}`
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [JB, JC, JD, JE, JF, JH, JI, JK] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('cccccccc', n))
const [PB, PC, PD, PE, PF, PH, PI] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('11111111', n))
const TE = id('22222222', 1)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const kstNow = new Date(Date.now() + 9 * 3600e3)
const today = kstNow.toISOString().slice(0, 10)
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`
// 다음 근무 시작: 지금부터 1시간 뒤 (10분 단위) · 끝 23:59 — 밤 늦게(22:40 이후) 돌면 기능 부분은 건너뜀 (시간이 남은 근무를 만들 수 없음)
const nowMin = kstNow.getUTCHours() * 60 + kstNow.getUTCMinutes()
const S = Math.ceil((nowMin + 60) / 10) * 10
const lateNight = S + 10 > 23 * 60 + 50
// 글자가 잘리지 않고 다 보이는지 (옆으로도 아래로도 넘치지 않음)
const fits = (loc) => loc.evaluate((el) => el.scrollWidth <= el.clientWidth + 1 && el.scrollHeight <= el.clientHeight + 1).catch(() => false)
const lines = (loc) => loc.evaluate((el) => Math.round(el.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight || '20'))).catch(() => 0)
const ws = (loc) => loc.evaluate((el) => getComputedStyle(el).whiteSpace).catch(() => '?')
const fw = (loc) => loc.evaluate((el) => getComputedStyle(el).flexWrap).catch(() => '?')

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [att0] = (await rest(`attendance?user_id=eq.${W}`)) ?? []
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const sec = (base.start_time ?? '').length > 5 ? ':00' : ''
  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false, big = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript((lg) => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)); if (lg) localStorage.setItem('text-size', 'lg'); else localStorage.removeItem('text-size') } catch {} }, big)
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }
  const job = async (jid, co, cname, extra) => {
    await rest('jobs', 'POST', { ...jb, ...extra, id: jid, company_id: co, company: { company_name: cname }, title: extra.title ?? `${cname} 행사`, conditions: [], applications: [], attendance: [], created_at: at })
    return (await rest(`jobs?id=eq.${jid}`))[0]
  }
  const app = async (aid, jid, co, uid, status, dates = null) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: uid, status, available_dates: dates, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: uid, name: uid === W ? '근무자' : '남500', phone: '01050009999' } })
  }
  const t = (m) => hm(m) + sec
  const home = async (p) => {
    await p.goto(`${D}/`, { waitUntil: 'networkidle' })
    await p.locator('[data-today-hero]').first().waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(500)
  }
  const nextRow = (p) => p.locator('[data-today-next]')

  try {
    await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째500', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5001', created_at: at })
    await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째500', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5002', created_at: at })

    // ── A. 홈 '오늘 그다음 근무' ──
    if (lateNight) {
      console.log(`SKIP  기능 부분: 지금 ${hm(nowMin)} — 오늘 시간이 남은 근무를 만들 수 없음 (밤 10시 40분 이후)`)
    } else {
      const w = await mk(W)
      await home(w)
      ok('오늘 근무가 한 곳이면 그다음 줄 없음', (await nextRow(w).count()) === 0)

      const todayOnly = { start_date: today, end_date: today, status: 'open' }
      // 그다음 근무: 다른 회사(C2) 오늘 S 시작
      await job(JB, C2, '주식회사 둘째500', { ...todayOnly, title: '야간 주차 안내500', start_time: t(S), end_time: '23:59' + sec })
      await app(PB, JB, C2, W, 'approved')
      // 빠지는 것들: 지원만 · 오늘 안 고름 · 마친 근무 · 기록 없이 지난 근무 · 남의 근무
      await job(JD, C3, '셋째500', { ...todayOnly, start_time: t(S - 30), end_time: '23:59' + sec, title: '지원만500' })
      await app(PD, JD, C3, W, 'applied')
      await job(JE, C3, '셋째500', { start_date: today, end_date: addDays(today, 1), status: 'open', start_time: t(S - 20), end_time: '23:59' + sec, title: '내일만500' })
      await app(PE, JE, C3, W, 'approved', [addDays(today, 1)])
      await job(JF, C3, '셋째500', { ...todayOnly, start_time: t(S - 10), end_time: '23:59' + sec, title: '마침500' })
      await app(PF, JF, C3, W, 'approved')
      await rest('attendance', 'POST', { ...att0, id: TE, job_id: JF, company_id: C3, work_date: today, clock_in: new Date(Date.now() - 50 * 60e3).toISOString(), clock_out: new Date(Date.now() - 10 * 60e3).toISOString() })
      await job(JH, C3, '셋째500', { ...todayOnly, start_time: '00:10' + sec, end_time: '00:20' + sec, title: '지난500' })
      await app(PH, JH, C3, W, 'approved')
      await job(JI, C3, '셋째500', { ...todayOnly, start_time: t(S - 40), end_time: '23:59' + sec, title: '남의500' })
      await app(PI, JI, C3, OTHER, 'approved')

      await home(w)
      const row = nextRow(w)
      ok('오늘 근무가 두 곳이면 위 카드 밑에 그다음 줄', (await row.count()) === 1)
      const txt = one(await row.innerText().catch(() => ''))
      ok(`  'HH:MM 시작' — ${hm(S)} 시작 (지원만·오늘 안 고름·마친·지난·남의 근무는 안 셈)`, txt.includes(`오늘 그다음 근무 · ${hm(S)} 시작`), txt)
      ok("  다른 회사면 부르는 이름 '둘째500 ·' (주식회사 빼고) + 공고 이름", txt.includes('둘째500 · 야간 주차 안내500') && !txt.includes('주식회사'), txt)
      ok("  하나뿐이면 '외 n건' 없음", (await row.locator('[data-today-next-more]').count()) === 0)
      ok('  누르면 내 근무의 오늘 근무로', (await row.getAttribute('href')) === '/me#today-work')
      ok('  위 카드는 그대로 지금 근무(근무 중인 공고)', one(await w.locator('[data-today-hero]').innerText()).includes(base.title), await w.locator('[data-today-hero]').getAttribute('data-today-state'))
      const order = await w.evaluate(() => { const h = document.querySelector('[data-today-hero]'); const n = document.querySelector('[data-today-next]'); return !!(h && n && h.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) })
      ok('  오늘 근무 카드 바로 밑', order)
      const anim = await row.evaluate((el) => { const s = getComputedStyle(el); return `${s.animationName} ${s.animationDuration}` })
      ok('  나타날 때 살짝 내려옴 0.25초', anim === 'slide-down 0.25s', anim)
      ok('  360px 옆으로 안 밀림', await noSide(w))
      if (SHOTS) {
        await w.evaluate(() => scrollTo(0, 0))
        await w.screenshot({ path: `${SHOTS}/500-home-next.png` })
      }

      // 같은 회사(C1) 근무가 하나 더 (더 늦게 시작) → 이른 근무가 먼저 + '외 1건'
      await job(JC, C1, c1.company_name, { ...todayOnly, start_time: t(S + 10), end_time: '23:59' + sec, title: '마감 정리500' })
      await app(PC, JC, C1, W, 'approved')
      await home(w)
      const txt2 = one(await nextRow(w).innerText().catch(() => ''))
      ok("두 건이면 이른 근무가 먼저 + '외 1건'", txt2.includes(`${hm(S)} 시작`) && txt2.includes('야간 주차 안내500') && txt2.includes('외 1건'), txt2)
      // 이른 근무가 빠지면 같은 회사 근무 → 회사 이름 없이 공고 이름만
      await rest(`applications?id=eq.${PB}`, 'DELETE')
      await home(w)
      const r3 = nextRow(w)
      const txt3 = one(await r3.innerText().catch(() => ''))
      ok('같은 회사 근무면 회사 이름 없이 공고 이름만', txt3.includes(`${hm(S + 10)} 시작`) && txt3.includes('마감 정리500') && (await r3.locator('[data-today-next-co]').count()) === 0, txt3)
      // 누르면 내 근무의 오늘 근무 칸으로
      await r3.click()
      await w.waitForURL(/\/me#today-work$/, { timeout: 15000 }).catch(() => {})
      ok('  눌러서 내 근무 · 오늘 근무로 감', w.url().endsWith('/me#today-work'), w.url())
      await w.context().close()

      // 움직임 줄이기
      const rm = await mk(W, { reduce: true })
      await home(rm)
      const ra = await nextRow(rm).evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
      ok('움직임 줄이기: 그다음 줄 움직임 없음', ra === 'none', ra)
      await rm.context().close()
      await rest(`applications?id=eq.${PC}`, 'DELETE')
      const w2 = await mk(W)
      await home(w2)
      ok('그다음 근무가 없어지면 줄도 없음', (await nextRow(w2).count()) === 0)
      await w2.context().close()
    }

    // ── B. 글자 크게 보기: 할 일 문장이 잘리지 않음 ──
    const big = await mk(W, { big: true })
    await big.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('글자 크게 보기 켜짐', (await big.evaluate(() => document.documentElement.dataset.text)) === 'lg')
    const nagT = big.locator('[data-nag=account] [data-lg-wrap]').first()
    const nagT2 = big.locator('[data-nag=photo] [data-lg-wrap]').first()
    ok("내 근무 할 일 '급여 계좌를 등록해 주세요' 다 보임 (예전: '…주…'로 잘림)", (await nagT.count()) === 1 && (await fits(nagT)) && (await ws(nagT)) === 'normal', `${await ws(nagT)} ${await lines(nagT)}줄`)
    ok("  '얼굴 사진을 올려 주세요' 다 보임", (await nagT2.count()) === 1 && (await fits(nagT2)), `${await lines(nagT2)}줄`)
    ok('  두 줄까지만 (더 길면 두 줄에서 줄임)', (await nagT.evaluate((el) => getComputedStyle(el).webkitLineClamp)) === '2')
    ok('  360px 옆으로 안 밀림', await noSide(big))
    if (SHOTS) {
      await big.locator('[data-profile-nags]').first().scrollIntoViewIfNeeded().catch(() => {})
      await big.screenshot({ path: `${SHOTS}/500-lg-me.png` })
    }
    await big.goto(`${D}/`, { waitUntil: 'networkidle' })
    const lab = big.locator('[data-today-label]')
    ok("홈 오늘 근무 카드 '서명·근무 종료가 남았어요' 다 보임", (await lab.count()) === 1 && (await fits(lab)), one(await lab.innerText().catch(() => '')))
    const ttl = big.locator('[data-today-hero] [data-lg-wrap]').nth(1)
    // 아주 긴 공고 이름(경상남도 생활체육대축전 행사장 안내 스태프)은 두 줄에서 줄임 — 예전엔 한 줄에서 '경상남도 생활체…'
    ok('  공고 이름은 두 줄로 (예전: 한 줄에서 잘림)', (await lines(ttl)) === 2 && (await ttl.evaluate((el) => getComputedStyle(el).webkitLineClamp)) === '2', `${await lines(ttl)}줄`)
    const hello = big.locator('[data-hello-line]')
    ok("  인사 카드 상태 줄 '확정 n건 · 확정 대기 n건'이 잘리지 않음 (항목 단위로 두 줄까지)", (await hello.count()) === 1 && (await fits(hello)), one(await hello.innerText().catch(() => '')))
    ok('  360px 옆으로 안 밀림', await noSide(big))
    if (SHOTS) {
      await big.evaluate(() => scrollTo(0, 0))
      await big.screenshot({ path: `${SHOTS}/500-lg-home.png` })
    }
    await big.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    await big.locator('[data-chat-row=company]').first().waitFor({ timeout: 15000 }).catch(() => {})
    const coRow = big.locator('[data-chat-row=company]').first()
    const coName = coRow.locator('b').first()
    ok("문의 목록: 회사 이름 '주식회사 테스트'가 칩에 밀려 잘리지 않음", await fits(coName), one(await coName.innerText().catch(() => '')))
    ok('  칩은 넘치면 아랫줄로', (await fw(coRow.locator('[data-lg-wrap-row]'))) === 'wrap')
    ok('  360px 옆으로 안 밀림', await noSide(big))
    if (SHOTS) await big.screenshot({ path: `${SHOTS}/500-lg-chat.png` })

    // 공고 화면: 지원 전 아래 바 안내 · 회사 줄 (W가 아직 지원 안 한 내일 공고 · 사진 없음)
    await job(JK, C1, c1.company_name, { start_date: addDays(today, 3), end_date: addDays(today, 3), status: 'open', title: '연말 행사 안내 스태프500' })
    await big.goto(`${D}/jobs/${JK}`, { waitUntil: 'networkidle' })
    await big.locator('[data-sticky-apply=shown]').first().waitFor({ timeout: 15000 }).catch(() => {})
    const note = big.locator('[data-sticky-note] [data-lg-wrap]').first()
    ok("공고 아래 지원 바 '지원 전에 얼굴 사진 1장이 필요해요' 다 보임", (await note.count()) === 1 && (await fits(note)), one(await note.innerText().catch(() => '')))
    const line = big.locator('[data-company-line]').first()
    ok('  회사 줄: 회사 이름이 칩에 밀려 잘리지 않음', await fits(line.locator('span').first()), one(await line.innerText().catch(() => '')))
    ok('  회사 줄 칩은 넘치면 아랫줄로', (await fw(line)) === 'wrap')
    ok('  360px 옆으로 안 밀림', await noSide(big))
    if (SHOTS) await big.screenshot({ path: `${SHOTS}/500-lg-job.png` })
    await big.context().close()

    // 보통 글자 크기: 그대로 한 줄 (바뀐 것 없음)
    const n = await mk(W)
    await n.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const nn = n.locator('[data-nag=account] [data-lg-wrap]').first()
    ok('보통 글자: 할 일 제목은 그대로 한 줄', (await ws(nn)) === 'nowrap' && (await lines(nn)) === 1, await ws(nn))
    await n.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok('보통 글자: 홈 인사 카드 상태 줄은 그대로 한 줄', (await ws(n.locator('[data-hello-line]'))) === 'nowrap')
    await n.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    await n.locator('[data-chat-row=company]').first().waitFor({ timeout: 15000 }).catch(() => {})
    ok('보통 글자: 문의 목록 회사 줄은 그대로 한 줄', (await fw(n.locator('[data-chat-row=company] [data-lg-wrap-row]').first())) === 'nowrap')
    await n.context().close()
    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const jid of [JB, JC, JD, JE, JF, JH, JI, JK]) await rest(`jobs?id=eq.${jid}`, 'DELETE')
    for (const aid of [PB, PC, PD, PE, PF, PH, PI]) await rest(`applications?id=eq.${aid}`, 'DELETE')
    await rest(`attendance?id=eq.${TE}`, 'DELETE')
    for (const co of [C2, C3]) await rest(`companies?id=eq.${co}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
