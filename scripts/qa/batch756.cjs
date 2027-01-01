// ✏️ 정기 개선 2027-01-02 04:35 새 파일
// 묶음 756 · 정산 화면 '12월분 신고' (월초에 지난달 신고 기한을 놓치지 않게)
//   · 이번 달(1월)을 볼 때 지난달(12월)에 이 회사가 지급한 돈이 있으면 한 칸: 원천세 1/10 · 근로내용확인신고 1/15 · 일용근로소득 지급명세 1/31 + D-n
//   · 지난달 파일을 받은 기록(이 회사 것 · 그 달 것만)이 있으면 그 줄 '✓ 받음' · 다른 회사·다른 달 기록은 안 셈
//   · 다른 달을 볼 때 · 다른 회사 관리자에겐 칸 없음 · 누르면 12월 화면의 '신고자료 내려받기' 칸으로 (가운데 + 반짝)
//   · 카드 0.25초 올라옴 · 움직임 줄이기면 없음 · 360px 옆으로 안 밀림 · 테스트 자료는 끝나고 지움
// node scripts/qa/batch756.cjs <앱> <가짜 DB> <shots>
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

const CO2 = '99999999-0000-4000-8000-000000007562' // 둘째756 (N756만 관리자)
const N756 = 'aaaaaaaa-0000-4000-8000-000000007561'
const ATT = 'eeeeeeee-0000-4000-8000-000000007561'
const AUD = (i) => `dddddddd-0000-4000-8000-00000000756${i}`
const kst = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Seoul' }).format(new Date())

;(async () => {
  const today = kst()
  const thisM = today.slice(0, 7)
  const [yy, mm] = thisM.split('-').map(Number)
  const prev = new Date(Date.UTC(yy, mm - 2, 1)).toISOString().slice(0, 7)
  const pm = Number(prev.slice(5, 7))
  const dd = (d) => Math.round((Date.UTC(yy, mm - 1, d) - Date.parse(`${today}T00:00:00Z`)) / 86400000)
  const last = new Date(Date.UTC(yy, mm, 0)).getUTCDate()
  const b = await chromium.launch()
  const mk = async (uid, co, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {}
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: co, url: D }])
    const p = await ctx.newPage()
    return { ctx, p }
  }
  const anim = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); return { name: c.animationName, dur: parseFloat(c.animationDuration) || 0 } }).catch(() => ({ name: '', dur: -1 }))
  const still = (a) => a.name === 'none' || (a.dur >= 0 && a.dur <= 0.011)
  const card = (p) => p.locator('[data-prev-due]')
  const item = (p, k) => p.locator(`[data-prev-due-item="${k}"]`)
  const open = async (p, q = '') => {
    await p.goto(`${D}/admin/reports${q}`, { waitUntil: 'domcontentloaded' })
    await p.locator('[data-month-nav], [data-report-first]').first().waitFor({ timeout: 25000 }).catch(() => {})
    await p.locator('[data-prev-due]').waitFor({ timeout: 4000 }).catch(() => {})
    await p.waitForTimeout(300)
  }
  const cleanup = async () => {
    await rest(`attendance?id=eq.${ATT}`, 'DELETE').catch(() => {})
    for (let i = 1; i <= 5; i++) await rest(`audit_logs?id=eq.${AUD(i)}`, 'DELETE').catch(() => {})
    await rest(`company_members?user_id=eq.${N756}`, 'DELETE').catch(() => {})
    await rest(`users?id=eq.${N756}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${CO2}`, 'DELETE').catch(() => {})
  }
  try {
    await cleanup()
    // 준비: 지난달 20일 09~18시 근무 마침 (C1 · 공고 J · 근무자 W · 지급 전)
    const atts = await rest('attendance')
    const base = atts.find((a) => a.job_id === J && a.user_id === W)
    const day = `${prev}-20`
    await rest('attendance', 'POST', { ...base, id: ATT, company_id: C1, work_date: day, clock_in: new Date(`${day}T09:00:00+09:00`).toISOString(), clock_out: new Date(`${day}T18:00:00+09:00`).toISOString(), adj_in: null, adj_out: null, paid: false, paid_at: null })
    // 다른 회사(둘째756)와 그 회사만 맡은 관리자
    const [c1] = await rest(`companies?id=eq.${C1}`)
    const [ua] = await rest(`users?id=eq.${A}`)
    await rest('companies', 'POST', { ...c1, id: CO2, company_name: '둘째756', join_code: 'ZZZZ7562', seal_image: null, business_no: null, created_at: new Date().toISOString() })
    await rest('users', 'POST', { ...ua, id: N756, name: '둘째관리756', phone: null, is_super: false, active: true })
    await rest('company_members', 'POST', { company_id: CO2, user_id: N756, role: 'owner', created_at: new Date().toISOString() })
    // 다른 회사의 12월 근로내용확인신고 받은 기록 — C1 칸에는 안 세야 함
    await rest('audit_logs', 'POST', { id: AUD(1), company_id: CO2, actor_id: N756, action: 'export.employment', detail: `${prev} 1명 (주민번호 포함)`, created_at: new Date().toISOString() })
    // C1의 다른 달(지지난달) 일용근로소득 받은 기록 — 안 세야 함
    const prev2 = new Date(Date.UTC(yy, mm - 3, 1)).toISOString().slice(0, 7)
    await rest('audit_logs', 'POST', { id: AUD(2), company_id: C1, actor_id: A, action: 'export.daily_income', detail: `${prev2} 1명 (주민번호 포함)`, created_at: new Date().toISOString() })

    // ── ① 이번 달 화면 ──
    let { ctx, p } = await mk(A, C1)
    await open(p)
    ok(`이번 달(${thisM}) 화면에 '${pm}월분 신고' 칸 하나`, (await card(p).count()) === 1 && (await card(p).getAttribute('data-prev-due')) === prev)
    const head = sp(await card(p).locator('h2').textContent().catch(() => ''))
    ok(`제목 '${pm}월분 신고' · '${pm}월 자료 보기 ›'`, head === `${pm}월분 신고` && sp(await card(p).innerText().catch(() => '')).includes(`${pm}월 자료 보기 ›`), head)
    const keys = await p.locator('[data-prev-due-item]').evaluateAll((els) => els.map((e) => e.getAttribute('data-prev-due-item')))
    const want = [['tax', 10], ['employment', 15], ['daily', last]].filter(([, d]) => dd(d) >= 0).map(([k]) => k)
    ok('줄: 기한이 안 지난 것만 (원천세 · 근로내용확인신고 · 일용근로소득 지급명세)', JSON.stringify(keys) === JSON.stringify(want), JSON.stringify(keys))
    const tx = sp(await item(p, 'tax').innerText().catch(() => ''))
    if (dd(10) >= 0) ok(`원천세: '원천세 신고·납부 ${mm}/10까지' + ${dd(10) === 0 ? '오늘까지' : 'D-' + dd(10)}`, tx.includes('원천세 신고·납부') && tx.includes(`${mm}/10까지`) && (await item(p, 'tax').locator(`[data-prev-due-dday="${dd(10)}"]`).count()) === 1, tx)
    if (dd(15) >= 0) ok(`근로내용확인신고: 다른 회사가 받은 기록은 안 셈 → 아직 D-${dd(15)}`, (await item(p, 'employment').locator('[data-prev-due-done]').count()) === 0 && (await item(p, 'employment').locator(`[data-prev-due-dday="${dd(15)}"]`).count()) === 1, sp(await item(p, 'employment').innerText().catch(() => '')))
    ok('일용근로소득: 다른 달에 받은 기록은 안 셈 → 아직 D-n', (await item(p, 'daily').locator('[data-prev-due-done]').count()) === 0 && (await item(p, 'daily').locator('[data-prev-due-dday]').count()) === 1)
    const order = await p.evaluate(() => { const c = document.querySelector('[data-prev-due]'); const n = document.querySelector('[data-month-nav]'); return !!c && !!n && !!(c.compareDocumentPosition(n) & Node.DOCUMENT_POSITION_FOLLOWING) })
    ok('달 고르기 칸 위에 있음', order)
    const a1 = await anim(card(p))
    ok('카드 올라옴 0.25초 (rise)', a1.name.includes('rise') && Math.abs(a1.dur - 0.25) < 0.01, JSON.stringify(a1))
    const fit = await p.locator('[data-prev-due-item]').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
    ok('360px: 줄마다 한 줄 (높이 ≤ 28px)', fit.length > 0 && fit.every((h) => h <= 28), JSON.stringify(fit))
    const dates = await p.locator('[data-prev-due-item] > span:nth-child(2)').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().right)))
    ok('날짜 글자가 줄마다 같은 자리 (오른쪽 칸 너비 같음)', dates.length > 0 && dates.every((x) => Math.abs(x - dates[0]) <= 1), JSON.stringify(dates))
    ok('360px: 화면 옆으로 안 밀림', await noSide(p))
    if (SHOTS) {
      await card(p).scrollIntoViewIfNeeded().catch(() => {})
      await p.waitForTimeout(400)
      await card(p).screenshot({ path: `${SHOTS}/756-card.png` }).catch(() => {})
    }

    // ── ② 이 회사의 지난달 근로내용확인신고 파일을 받으면 '✓ 받음' ──
    await rest('audit_logs', 'POST', { id: AUD(3), company_id: C1, actor_id: A, action: 'export.employment', detail: `${prev} 1명 (주민번호 포함)`, created_at: new Date().toISOString() })
    await open(p)
    if (dd(15) >= 0) {
      ok("받은 뒤: 근로내용확인신고 줄 '✓ 받음' (D-n 대신)", (await item(p, 'employment').locator('[data-prev-due-done]').count()) === 1 && (await item(p, 'employment').locator('[data-prev-due-dday]').count()) === 0, sp(await item(p, 'employment').innerText().catch(() => '')))
      const ad = await anim(item(p, 'employment').locator('[data-prev-due-done]'))
      ok("'✓ 받음' 톡 0.25초", ad.name.includes('pop') && Math.abs(ad.dur - 0.25) < 0.01, JSON.stringify(ad))
    }
    ok('원천세·일용근로소득 줄은 그대로 D-n', (await item(p, 'daily').locator('[data-prev-due-dday]').count()) === 1 && (dd(10) < 0 || (await item(p, 'tax').locator('[data-prev-due-dday]').count()) === 1))
    if (SHOTS) {
      await card(p).scrollIntoViewIfNeeded().catch(() => {})
      await p.waitForTimeout(400)
      await card(p).screenshot({ path: `${SHOTS}/756-card-done.png` }).catch(() => {})
    }

    // ── ③ 다른 달을 볼 때는 칸 없음 ──
    await open(p, `?month=${prev}`)
    ok(`${pm}월 화면에는 칸 없음`, (await card(p).count()) === 0)
    await open(p, `?month=${prev2}`)
    ok('지지난달 화면에도 칸 없음', (await card(p).count()) === 0)

    // ── ④ 누르면 지난달 화면의 '신고자료 내려받기' 칸으로 ──
    await open(p)
    await card(p).scrollIntoViewIfNeeded().catch(() => {})
    await Promise.all([p.waitForURL(new RegExp(`month=${prev}&land=downloads`), { timeout: 20000 }).catch(() => {}), card(p).click()])
    ok(`누르면 주소 ?month=${prev}&land=downloads`, p.url().includes(`month=${prev}&land=downloads`), p.url())
    const sec = p.locator('#report-downloads')
    await sec.waitFor({ timeout: 20000 }).catch(() => {})
    const filled = await p.waitForFunction(() => document.getElementById('report-downloads')?.hasAttribute('data-filled'), null, { timeout: 3000 }).then(() => true).catch(() => false)
    ok("도착: '신고자료 내려받기' 칸 둘레 한 번 반짝 (data-filled → flash-ring)", filled)
    if (filled) {
      const af = await anim(sec)
      ok('반짝임 0.3초 (flash-ring)', af.name.includes('flash-ring') && Math.abs(af.dur - 0.3) < 0.01, JSON.stringify(af))
    }
    await p.waitForTimeout(700)
    const inView = await sec.evaluate((e) => { const r = e.getBoundingClientRect(); return r.top < window.innerHeight && r.bottom > 0 }).catch(() => false)
    ok('그 칸이 화면 안에 보임', inView)
    ok(`${pm}월 화면의 원천세 줄에도 D-n (같은 기한)`, dd(10) < 0 || (await p.locator(`[data-report-tax-due] [data-report-dday="${dd(10)}"]`).count()) === 1)
    ok('도착 뒤 360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) await sec.screenshot({ path: `${SHOTS}/756-land.png` }).catch(() => {})
    // 그냥 ?month= 로 열면 안 내려감 (data-landed 없음)
    await open(p, `?month=${prev}`)
    ok('land 없이 열면 그 칸으로 안 내려감', (await p.locator('#report-downloads[data-landed]').count()) === 0)
    await ctx.close()

    // ── ⑤ 움직임 줄이기 ──
    ;({ ctx, p } = await mk(A, C1, { reducedMotion: 'reduce' }))
    await open(p)
    ok('움직임 줄이기: 카드 올라옴 없음', still(await anim(card(p))), JSON.stringify(await anim(card(p))))
    await Promise.all([p.waitForURL(/land=downloads/, { timeout: 20000 }).catch(() => {}), card(p).click()])
    await p.locator('#report-downloads').waitFor({ timeout: 20000 }).catch(() => {})
    await p.waitForTimeout(150)
    const rf = await p.evaluate(() => { const e = document.getElementById('report-downloads'); if (!e) return null; const c = getComputedStyle(e); return { landed: e.hasAttribute('data-landed'), name: c.animationName, dur: parseFloat(c.animationDuration) || 0 } })
    ok('움직임 줄이기: 바로 그 칸으로 · 반짝임 없음', !!rf && rf.landed && (rf.name === 'none' || rf.dur <= 0.011), JSON.stringify(rf))
    await ctx.close()

    // ── ⑥ 다른 회사 관리자 (회사 간 자료 분리) ──
    ;({ ctx, p } = await mk(N756, CO2))
    await open(p)
    ok('다른 회사(둘째756) 관리자: 칸 없음 (그 회사는 지난달 지급 없음)', (await card(p).count()) === 0)
    const body = sp(await p.locator('main').innerText().catch(() => ''))
    ok("다른 회사 화면에 C1의 '12월분 신고'·금액 안 보임", !body.includes(`${pm}월분 신고`))
    await ctx.close()
    ;({ ctx, p } = await mk(N756, C1))
    await open(p)
    ok('쿠키를 C1로 바꿔도(그 회사 관리자 아님) C1 칸 안 보임', (await card(p).count()) === 0)
    await ctx.close()
  } catch (e) {
    ok('예외 없음', false, String(e && e.stack || e).slice(0, 300))
  } finally {
    await cleanup()
    await b.close()
    console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
    process.exit(fails ? 1 : 0)
  }
})()
