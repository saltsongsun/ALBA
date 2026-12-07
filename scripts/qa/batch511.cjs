// 묶음 511 (정기 개선 2026-12-08 05:35 KST)
// 기능 · 여러 회사 (근무자 휴대폰): '지난 근무'에 '2026년 회사별 합계' (여러 회사 일을 했고 '전체'로 볼 때만 · 접어 둠)
//   회사마다 실수령 · n일 · 세전 · 공제 · 받을 돈(지급 전) · 실수령 비율 막대 · 회사 줄을 누르면 그 회사 근무만 · '복사'로 글 (전체 회사 이름)
//   금액은 아래 공고 카드 금액을 그대로 더한 것 (계산 규칙은 그대로) · 오늘 근무 중(0일·0원) 공고는 안 셈 · 1~5월엔 지난해도
// 디자인: 펼치면 0.22초 내려오고 막대가 0.25초 차례로 자람 · › 가 90도 돎 (움직임 줄이기면 바로)
//   회사 칩은 부르는 이름만 화면에 ('주식회사'는 1px 안쪽 · 글자·길게 누르기는 전체 이름)
// 자료 분리: 다른 근무자의 합계에는 내 근무가 안 섞임 · 한 회사만 일한 근무자는 합계 칸 없음
// node scripts/qa/batch511.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5110000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), C3 = id('99999999', 2)
const N2 = '주식회사 오일공이행사기획', N3 = '해피행사오일공'
const W2 = id('bbbbbbbb', 1), SOLO = id('bbbbbbbb', 2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const num = (s) => Number(String(s ?? '').replace(/[^\d]/g, '') || NaN)
const wonOf = (s, label) => num((String(s).match(new RegExp(`${label}\\s*([\\d,]+)원`)) ?? [])[1])

;(async () => {
  const at = new Date(Date.now() - 60 * 864e5).toISOString()
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${base.company_id}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [att0] = await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: N2, verified: true, join_code: 'ZZZZ5111', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: N3, verified: true, join_code: 'ZZZZ5112', created_at: at })
  await rest('users', 'POST', { ...uw, id: W2, name: '다른근무자511', phone: '01051100001' })
  await rest('users', 'POST', { ...uw, id: SOLO, name: '한회사511', phone: '01051100002' })
  // 근무 기록: [공고 번호, 사람, 회사, 회사 이름, 며칠 전, 지급 끝?]
  const plan = [
    [1, W, C2, N2, -3, false],
    [2, W, C2, N2, -20, true],
    [3, W, C3, N3, -6, true],
    [4, W2, C2, N2, -4, false],
    [5, W2, C3, N3, -7, true],
    [6, SOLO, C2, N2, -5, true],
  ]
  const jobOf = {}
  for (const [n, uid, co, name, off, paid] of plan) {
    const jid = id('cccccccc', n)
    const j = { ...jb, id: jid, company_id: co, company: { company_name: name }, title: `회사별합계511 행사${n}`, status: 'open', start_date: kday(off), end_date: kday(off), applications: [], attendance: [], created_at: at }
    jobOf[n] = { jid, uid, co, off, paid }
    await rest('jobs', 'POST', j)
    await rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: jid, company_id: co, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: j, user: { id: uid, name: 'x', phone: '01000000000' } })
    await rest('attendance', 'POST', { ...att0, id: id('dddddddd', n), job_id: jid, user_id: uid, company_id: co, work_date: kday(off), clock_in: new Date(`${kday(off)}T09:00:00+09:00`).toISOString(), clock_out: new Date(`${kday(off)}T18:00:00+09:00`).toISOString(), paid, paid_at: paid ? at : null, adj_in: null, adj_out: null, job: j })
  }
  const thisYear = kday(0).slice(0, 4)
  const years = [thisYear, ...(Number(kday(0).slice(5, 7)) <= 5 ? [String(Number(thisYear) - 1)] : [])]

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    await ctx.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: D }).catch(() => {})
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  // 펼친 뒤 0.28초는 공통 규칙(globals.css details::details-content 높이·content-visibility 전환)이라 글자를 아직 못 읽음 → 줄 글자가 읽힐 때까지 기다림
  const openFold = async (p, f) => {
    for (let i = 0; i < 3; i++) {
      if (await f.evaluate((el) => el.open).catch(() => false)) break
      await f.locator('summary').click()
      await p.waitForFunction((el) => el.open, await f.elementHandle(), { timeout: 2000 }).catch(() => {})
    }
    await p.waitForFunction((el) => (el.querySelector('[data-year-co-row]')?.innerText ?? '').trim().length > 0, await f.elementHandle(), { timeout: 3000 }).catch(() => {})
  }
  // 공고 카드에 적힌 실수령 (위 카드와 같은 숫자인지 맞춰 봄)
  const cardNet = (p, n) => p.locator(`[data-history-job="${jobOf[n].jid}"] p.text-lg`).innerText().then(num, () => NaN)

  // ── 1. 회사 칩: 부르는 이름만 화면에
  const w = await mk(W)
  await w.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
  const chip2 = w.locator(`[data-history-companies] [data-history-co-name="오일공이행사기획"]`)
  await chip2.waitFor({ timeout: 15000 }).catch(() => {})
  const c2 = await chip2.evaluate((el) => ({ text: el.textContent, title: el.title, legal: [...el.querySelectorAll('[data-legal]')].map((s) => ({ t: s.textContent, w: s.getBoundingClientRect().width })), cut: el.scrollWidth > el.clientWidth + 1 })).catch(() => null)
  ok("회사 칩 '오일공이행사기획' 이름이 안 잘림 · '주식회사 '는 1px 안쪽", c2 && !c2.cut && c2.legal.length === 1 && c2.legal[0].t === '주식회사 ' && c2.legal[0].w <= 1.01, JSON.stringify(c2))
  ok('칩 글자·길게 누르기는 전체 이름', c2?.text === N2 && c2?.title === N2)
  const c3 = await w.locator(`[data-history-companies] [data-history-co-name="${N3}"]`).evaluate((el) => el.querySelectorAll('[data-legal]').length).catch(() => -1)
  ok("법인 표시 없는 '해피행사오일공'은 그대로 (숨긴 칸 없음)", c3 === 0)
  ok("'주식회사 테스트' 칩은 '테스트'만 화면에", (await w.locator('[data-history-companies] [data-history-co-name="테스트"]').count()) === 1)
  ok("'전체' 칩은 그대로", /^전체\s*\d+$/.test(one(await w.locator('[data-history-companies] a').first().innerText().catch(() => ''))))

  // ── 2. 올해 회사별 합계 (접힌 채)
  for (const y of years) {
    const exp = Object.entries(jobOf).filter(([, v]) => v.uid === W && kday(v.off).slice(0, 4) === y)
    if (!exp.length) continue
    const fold = w.locator(`[data-year-co="${y}"]`)
    ok(`'${y}년 회사별 합계' 칸이 있음 · 처음엔 접힘`, (await fold.count()) === 1 && !(await fold.evaluate((el) => el.open).catch(() => true)))
  }
  const fold = w.locator(`[data-year-co="${thisYear}"]`)
  const hasThis = Object.values(jobOf).some((v) => v.uid === W && kday(v.off).slice(0, 4) === thisYear)
  if (hasThis) {
    const sum = one(await fold.locator('summary').innerText().catch(() => ''))
    const cos = new Set(Object.values(jobOf).filter((v) => v.uid === W && kday(v.off).slice(0, 4) === thisYear).map((v) => v.co))
    ok(`접힌 줄: '${thisYear}년 회사별 합계 · ${cos.size}곳' + 합계 금액`, sum.startsWith(`${thisYear}년 회사별 합계 · ${cos.size}곳`) && /[\d,]+원/.test(sum), sum)
    // 오늘 근무 중인 '테스트' 공고(0일·0원)는 안 셈
    ok('오늘 근무 중(아직 0원) 회사는 안 셈', (await fold.locator('[data-year-co-name="테스트"]').count()) === 0)
    const sh = await fold.locator('summary').evaluate((el) => el.getBoundingClientRect().height).catch(() => 99)
    ok('접힌 줄은 한 줄 높이 (어색한 두 줄 없음)', sh <= 56, String(sh))
    // 앱 기본 접기 화살표(왼쪽 ›)는 숨기고 오른쪽 › 하나만 (화살표 두 개로 보이지 않게)
    const pre = await fold.locator('summary').evaluate((el) => getComputedStyle(el, '::before').display).catch(() => '?')
    ok('접기 화살표는 오른쪽 하나만 (기본 화살표 숨김)', pre === 'none', pre)
    ok('360px 옆으로 안 밀림 (접힌 채)', await noSide(w))
    if (SHOTS) {
      await w.locator('[data-history-companies]').scrollIntoViewIfNeeded().catch(() => {})
      await w.evaluate(() => scrollTo(0, 0))
      await w.waitForTimeout(300)
      await w.screenshot({ path: `${SHOTS}/511-history-top.png`, clip: { x: 0, y: 0, width: 360, height: 560 } }).catch(() => {})
    }

    // ── 3. 펼치기: 0.22초 내려옴 · 막대 0.25초 차례로 · › 돎
    await openFold(w, fold)
    const anim = await fold.evaluate((el) => {
      const box = el.querySelector(':scope > div')
      const bars = [...el.querySelectorAll('[data-year-co-bar]')].map((b) => ({ n: getComputedStyle(b).animationName, d: getComputedStyle(b).animationDuration, delay: getComputedStyle(b).animationDelay, w: b.style.width }))
      return { open: el.open, box: getComputedStyle(box).animationName, boxD: getComputedStyle(box).animationDuration, bars }
    }).catch(() => null)
    ok('펼치면 위에서 0.22초 내려옴', anim?.open && anim.box === 'slide-down' && anim.boxD === '0.22s', JSON.stringify(anim && { box: anim.box, d: anim.boxD }))
    ok('회사마다 막대가 0.25초 자람 · 차례로 (0.04초씩)', anim?.bars.length >= 2 && anim.bars.every((x) => x.n === 'grow' && x.d === '0.25s') && anim.bars[1].delay !== anim.bars[0].delay, JSON.stringify(anim?.bars))
    ok('가장 많이 받은 회사 막대는 꽉 참 (100%)', anim?.bars[0]?.w === '100%', anim?.bars[0]?.w)
    await w.waitForTimeout(450)
    // Tailwind 4의 rotate-90은 transform이 아니라 rotate 속성
    const rot = await fold.locator('summary [aria-hidden]').last().evaluate((el) => getComputedStyle(el).rotate).catch(() => 'none')
    ok('› 가 90도 돎', rot === '90deg', rot)

    // ── 4. 회사 줄 숫자 = 아래 공고 카드를 더한 것 · 세전 − 공제 = 실수령 · 받을 돈
    const rows = await fold.locator('[data-year-co-row]').evaluateAll((els) => els.map((e) => ({ id: e.getAttribute('data-year-co-row'), text: e.innerText.replace(/\s+/g, ' ').trim(), owed: e.querySelector('[data-year-co-owed]')?.textContent ?? null })))
    const expBy = {}
    for (const [n, v] of Object.entries(jobOf)) {
      if (v.uid !== W || kday(v.off).slice(0, 4) !== thisYear) continue
      const net = await cardNet(w, n)
      const e = (expBy[v.co] ??= { net: 0, owed: 0, days: 0 })
      e.net += net
      e.days += 1
      if (!v.paid) e.owed += net
    }
    const nets = rows.map((r) => num(r.text.match(/([\d,]+)원/)?.[1]))
    ok('회사 줄은 실수령 많은 순', nets.every((n, i) => i === 0 || nets[i - 1] >= n), nets.join(' ≥ '))
    for (const r of rows) {
      const e = expBy[r.id]
      const net = nets[rows.indexOf(r)], gross = wonOf(r.text, '세전'), ded = wonOf(r.text, '공제')
      ok(`'${r.text.slice(0, 12)}…' 실수령 = 공고 카드 합 · ${e?.days}일 · 세전 − 공제 = 실수령`, !!e && net === e.net && r.text.includes(`${e.days}일`) && gross - ded === net, `${r.text} | 기대 ${JSON.stringify(e)}`)
      ok(`'${r.text.slice(0, 12)}…' 받을 돈: 지급 전만`, e?.owed > 0 ? num(r.owed) === e.owed : r.owed === null, `${r.owed} | 기대 ${e?.owed}`)
    }
    const totalNet = num(one(await fold.locator('[data-year-co-net]').innerText()))
    ok('접힌 줄 합계 = 회사 줄 합', totalNet === nets.reduce((a, n) => a + n, 0), `${totalNet}`)
    const foot = one(await fold.locator('[data-year-co-total]').innerText())
    ok("아래 '합계 n일 · 세전 · 공제'", foot.startsWith(`합계 ${Object.values(expBy).reduce((a, e) => a + e.days, 0)}일`) && wonOf(foot, '세전') - wonOf(foot, '공제') === totalNet, foot)
    const nm = await fold.locator('[data-year-co-name="오일공이행사기획"]').evaluate((el) => ({ t: el.textContent, title: el.title, legal: el.querySelector('[data-legal]')?.getBoundingClientRect().width })).catch(() => null)
    ok("합계 줄 회사 이름도 부르는 이름만 화면에 ('주식회사'는 1px)", nm?.t === N2 && nm.title === N2 && nm.legal <= 1.01, JSON.stringify(nm))
    ok('360px 옆으로 안 밀림 (펼친 채)', await noSide(w))
    const wraps = await fold.locator('[data-year-co-row] > span:first-child').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
    ok('회사 이름·금액 줄은 한 줄', wraps.every((h) => h <= 26), wraps.join(','))
    if (SHOTS) {
      await fold.scrollIntoViewIfNeeded().catch(() => {})
      await w.evaluate(() => scrollBy(0, -90))
      await w.waitForTimeout(300)
      const box = await fold.boundingBox()
      if (box) await w.screenshot({ path: `${SHOTS}/511-year-co.png`, clip: { x: 0, y: Math.max(0, box.y - 12), width: 360, height: Math.min(560, box.height + 24) } }).catch(() => {})
    }

    // ── 5. 복사: 회사별 합계 글 (전체 회사 이름)
    await fold.locator('button', { hasText: '복사' }).click()
    await w.waitForTimeout(300)
    const clip = await w.evaluate(() => navigator.clipboard.readText()).catch(() => '')
    ok("복사: '년 회사별 합계' + 전체 회사 이름 + 합계 줄", clip.startsWith(`${thisYear}년 회사별 합계`) && clip.includes(`· ${N2}:`) && clip.includes(`· ${N3}:`) && clip.includes('받을 돈') && /\n합계: \d+일 · 실수령 [\d,]+원 · 세전 [\d,]+원 · 공제 [\d,]+원$/.test(clip), clip.replace(/\n/g, ' | '))

    // ── 6. 회사 줄을 누르면 그 회사 근무만 (합계 칸은 '전체'에서만)
    await fold.locator(`[data-year-co-row="${C2}"]`).click()
    await w.waitForURL((u) => u.searchParams.get('co') === C2, { timeout: 10000 }).catch(() => {})
    await w.waitForFunction((c) => document.querySelector('[data-history-companies] [aria-current=page]')?.getAttribute('href')?.includes(c), C2, { timeout: 8000 }).catch(() => {})
    ok('회사 줄 → 그 회사만 (칩 켜짐)', new URL(w.url()).searchParams.get('co') === C2 && (await w.locator('[data-history-companies] [aria-current=page] [data-history-co-name="오일공이행사기획"]').count()) === 1, w.url())
    ok('한 회사를 고르면 회사별 합계 칸 없음', (await w.locator('[data-year-co]').count()) === 0)
  }

  // ── 7. 움직임 줄이기: 내려옴·막대 없음 (바로)
  const r = await mk(W, { reduce: true })
  await r.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
  const rf = r.locator(`[data-year-co="${thisYear}"]`)
  if (hasThis) {
    await openFold(r, rf)
    // 앱 전체 규칙(움직임 줄이기면 모든 움직임 0.01ms)으로 바로 끝남 — 이름이 남아 있어도 길이가 0이면 움직임 없음
    const still = (cs) => cs.animationName === 'none' || parseFloat(cs.animationDuration) < 0.001
    const ra = await rf.evaluate((el) => {
      const f = (e) => { const cs = getComputedStyle(e); return { n: cs.animationName, d: cs.animationDuration } }
      return { box: f(el.querySelector(':scope > div')), bars: [...el.querySelectorAll('[data-year-co-bar]')].map(f) }
    }).catch(() => null)
    ok('움직임 줄이기: 내려옴·막대 자람 없음 (바로)', ra && still({ animationName: ra.box.n, animationDuration: ra.box.d }) && ra.bars.every((x) => still({ animationName: x.n, animationDuration: x.d })), JSON.stringify(ra))
  }

  // ── 8. 자료 분리: 다른 근무자 W2의 합계엔 W2 근무만 · 한 회사만 일한 근무자는 합계 칸·칩 없음
  const w2 = await mk(W2)
  await w2.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
  const f2 = w2.locator(`[data-year-co="${kday(-4).slice(0, 4)}"]`)
  if ((await f2.count()) === 1) {
    await openFold(w2, f2)
    const own = await cardNet(w2, 4)
    const row = one(await f2.locator(`[data-year-co-row="${C2}"]`).innerText().catch((e) => 'ERR ' + e.message.slice(0, 200)))
    ok("다른 근무자 W2: '오일공이행사기획' 줄은 W2 근무 1일만 (W 근무 안 섞임)", num(row.match(/([\d,]+)원/)?.[1]) === own && row.includes('1일') && !(await w2.locator('body').innerText()).includes('회사별합계511 행사1'), `${row} | 카드 ${own} | ${one(await f2.innerText().catch(() => ''))}`)
  } else ok('다른 근무자 W2도 두 회사 → 합계 칸 있음', false)
  ok('W2 화면에 W의 공고 없음', !(await w2.locator('main').innerText().catch(() => '')).includes('회사별합계511 행사2'))
  const solo = await mk(SOLO)
  await solo.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
  ok('한 회사만 일한 근무자: 합계 칸·회사 칩 없음', (await solo.locator('[data-year-co]').count()) === 0 && (await solo.locator('[data-history-companies]').count()) === 0 && (await solo.locator(`[data-history-job="${jobOf[6].jid}"]`).count()) === 1)

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()

  // 정리
  for (const n of Object.keys(jobOf)) {
    await rest(`attendance?id=eq.${id('dddddddd', Number(n))}`, 'DELETE')
    await rest(`applications?id=eq.${id('eeeeeeee', Number(n))}`, 'DELETE')
    await rest(`jobs?id=eq.${jobOf[n].jid}`, 'DELETE')
  }
  for (const u of [W2, SOLO]) await rest(`users?id=eq.${u}`, 'DELETE')
  for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE')
  console.log(fails === 0 ? 'ALL PASSED' : `${fails} FAILED`)
  process.exit(fails === 0 ? 0 : 1)
})().catch((e) => { console.error(e); process.exit(2) })
