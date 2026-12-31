// ✏️ 정기 개선 2026-12-31 12:35 새 파일
// 기능(여러 회사 함께 쓰기) · 관리자 홈 다른 회사 칩 '🎌 1/1 n' — 내 다른 회사(5인 이상)의 7일 안 공휴일에 근무하는 확정자 수
//   소속 회사만 · 5인 미만 회사는 없음 · 그날을 안 고른 사람·대기·취소는 안 셈 · 회사 사이 자료 분리 · 급여 계산·서버 그대로
// 디자인(공고 쓰기) · '일정' 칸 '🎌 1/1(금) 신정 포함' 한 줄 (5인 이상이면 '휴일 가산 50%는 근무 뒤 직접 넣어요') + 빠른 날짜 칸 공휴일 빨강
// 360px 옆으로 넘침 없음 · 움직임 줄이기면 톡 없음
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

const O = 'aaaaaaaa-0000-4000-8000-000000007171' // 본사717·휴일717·쉼717 대표
const X = 'aaaaaaaa-0000-4000-8000-000000007172' // 남의717 대표 (O는 소속 아님)
const wk = (n) => `bbbbbbbb-0000-4000-8000-00000000717${n}`
const WK = [1, 2, 3, 4, 5, 6, 7].map(wk) // 근무자 (휴대폰 없음)
const co = (n) => `99999999-0000-4000-8000-00000000717${n}`
const CA = co(1) // 지금 보는 회사
const C5 = co(2) // 5인 이상 (내 다른 회사)
const CN = co(3) // 5인 미만 (내 다른 회사)
const CX = co(4) // 소속 안 된 회사 (5인 이상)
const COS = [CA, C5, CN, CX]
const jb = (n) => `cccccccc-0000-4000-8000-00000000717${n}`
const JH = jb(1) // 휴일717 · 공휴일 하루
const JN = jb(2) // 쉼717 · 공휴일 하루
const JX = jb(3) // 남의717 · 공휴일 하루
const JOBS = [JH, JN, JX]
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const FIXED = { '01-01': '신정', '03-01': '삼일절', '05-05': '어린이날', '06-06': '현충일', '08-15': '광복절', '10-03': '개천절', '10-09': '한글날', '12-25': '성탄절' }
const ymd = (d) => new Date(Date.now() + 9 * 3600e3 + d * 864e5).toISOString().slice(0, 10)
const addDays = (s, n) => { const t = new Date(s + 'T00:00:00Z'); t.setUTCDate(t.getUTCDate() + n); return t.toISOString().slice(0, 10) }
const hol = (s) => FIXED[s.slice(5)] ?? null
const md = (s) => `${Number(s.slice(5, 7))}/${Number(s.slice(8, 10))}`
const dow = (s) => new Date(s + 'T00:00:00Z').getUTCDay()
const fmt = (s) => `${md(s)}(${'일월화수목금토'[dow(s)]})`

;(async () => {
  // 7일 안(오늘~6일 뒤) 고정 공휴일 하나 — 없으면 칩 확인은 건너뜀 (공고 쓰기 줄은 다음 고정 공휴일로 확인)
  let H = null
  for (let d = 0; d <= 6 && !H; d++) if (hol(ymd(d))) H = ymd(d)
  let F = H
  for (let d = 0; d <= 400 && !F; d++) if (hol(ymd(d))) F = ymd(d)
  // 공휴일 아닌 평일 (음력 공휴일·선거일이 끼기 쉬운 1·2·5·9·10월은 피함)
  let PLAIN = null
  for (let d = 8; d <= 200 && !PLAIN; d++) { const s = ymd(d); if (!hol(s) && [2, 3, 4].includes(dow(s)) && ![1, 2, 5, 9, 10].includes(Number(s.slice(5, 7)))) PLAIN = s }
  console.log(`(오늘 ${ymd(0)} · 7일 안 공휴일 ${H ?? '없음'} · 공고 쓰기 확인 날 ${F} ${hol(F)} · 평일 ${PLAIN})`)
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  for (const [id, name, code, five] of [[CA, '본사717', 'HD7171ZQ', true], [C5, '휴일717', 'HD7172ZQ', true], [CN, '쉼717', 'HD7173ZQ', false], [CX, '남의717', 'HD7174ZQ', true]]) {
    await rest('companies', 'POST', { ...c1, id, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at, workplace_5plus: five })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표717', phone: null, is_super: false, active: true })
  await rest('users', 'POST', { ...ua, id: X, name: '남대표717', phone: null, is_super: false, active: true })
  const WN = ['가휴일717', '나휴일717', '다휴일717', '라휴일717', '마휴일717', '바휴일717', '사휴일717']
  const UR = {}
  for (const [i, u] of WK.entries()) { UR[u] = { ...uw, id: u, name: WN[i], phone: null, emergency_phone: null, bank_account: null }; await rest('users', 'POST', UR[u]) }
  for (const c of [CA, C5, CN]) await rest('company_members', 'POST', { company_id: c, user_id: O, role: 'owner', created_at: at })
  await rest('company_members', 'POST', { company_id: CX, user_id: X, role: 'owner', created_at: at })
  const JR = {}
  const job = (id, company_id, title, sd, ed, extra) => rest('jobs', 'POST', (JR[id] = { ...base, id, company_id, title, status: 'open', start_date: sd, end_date: ed, meeting_point: '정문 앞', manager_phone: null, manager_name: null, hourly_wage: 12000, premium_enabled: false, start_time: '09:00:00', end_time: '18:00:00', break_minutes: 60, created_at: at, applications: [], conditions: [], ...extra }))
  let seq = 10
  const rid = () => `dddddddd-0000-4000-8000-0000007170${seq++}`
  const app = (job_id, company_id, user_id, status = 'approved', available_dates = null) => rest('applications', 'POST', { id: rid(), job: JR[job_id], user: UR[user_id], job_id, company_id, user_id, status, available_dates, message: null, position: null, admin_memo: null, created_at: at, decided_at: at })
  if (H) {
    // 휴일717: 공휴일 앞뒤 하루씩 (3일) · 가(모든 날) · 나(공휴일 고름) → 셈 / 다(다른 날만) · 라(대기) · 마(취소) → 안 셈
    await job(JH, C5, '신년717', addDays(H, -1) < ymd(0) ? ymd(0) : addDays(H, -1), addDays(H, 1))
    await app(JH, C5, WK[0])
    await app(JH, C5, WK[1], 'approved', [H])
    await app(JH, C5, WK[2], 'approved', [addDays(H, 1)])
    await app(JH, C5, WK[3], 'applied')
    await app(JH, C5, WK[4], 'cancelled')
    // 쉼717 (5인 미만) · 남의717 (소속 아님): 확정자 있어도 칩 없음
    await job(JN, CN, '쉼717 근무', H, H)
    await app(JN, CN, WK[5])
    await job(JX, CX, '남의717 근무', H, H)
    await app(JX, CX, WK[6])
    // 가짜 DB는 공고 줄에 붙은 applications로 embed 를 돌려줘서 같은 내용을 붙여 둠 (batch714와 같음)
    const emb = (rows) => rows.map(([status, available_dates]) => ({ status, available_dates }))
    await rest(`jobs?id=eq.${JH}`, 'PATCH', { applications: emb([['approved', null], ['approved', [H]], ['approved', [addDays(H, 1)]], ['applied', null], ['cancelled', null]]) })
    await rest(`jobs?id=eq.${JN}`, 'PATCH', { applications: emb([['approved', null]]) })
    await rest(`jobs?id=eq.${JX}`, 'PATCH', { applications: emb([['approved', null]]) })
  }

  const b = await chromium.launch()
  const errs = []
  const page = async (company, who = O, { reduce = false, width = 360 } = {}) => {
    const ctx = await b.newContext({ viewport: { width, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }, { name: 'hw_company', value: company, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  try {
    // ── 1. 관리자 홈 (본사717 보는 중) → 휴일717 칩 '🎌 M/D 2' ──
    if (H) {
      const p = await page(CA)
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      await p.waitForTimeout(400)
      const chip = p.locator('[data-other-hol]')
      ok('다른 회사 공휴일 칩 하나 (휴일717만 · 5인 미만·소속 안 된 회사 없음)', (await chip.count()) === 1, String(await chip.count()))
      ok('확정자 2명 (모든 날·그날 고른 사람만 · 다른 날만·대기·취소 빼고)', (await chip.first().getAttribute('data-other-hol').catch(() => '')) === '2', String(await chip.first().getAttribute('data-other-hol').catch(() => '')))
      const t = sp(await chip.first().innerText().catch(() => ''))
      ok(`칩 글 "🎌 ${md(H)} 2"`, t === `🎌 ${md(H)} 2`, t)
      const row = chip.first().locator('xpath=ancestor::form[1]')
      const rt = sp(await row.innerText().catch(() => ''))
      ok('휴일717 줄 안에 있음', rt.includes('휴일717'), rt.slice(0, 80))
      const title = await chip.first().getAttribute('title').catch(() => '')
      ok('길게 누르면 뜻 (날짜·공휴일·확정자·가산 50% 직접)', title === `${fmt(H)} ${hol(H)}에 근무하는 확정자 2명 · 5인 이상은 휴일 가산 50%를 직접 넣어요`, title)
      ok('누르면 그 회사로 (회사 id 그대로)', (await row.locator('input[name=company]').inputValue().catch(() => '')) === C5)
      ok("제목 '다른 회사에 확인할 일'", sp(await p.locator('main').innerText()).includes('다른 회사에 확인할 일'))
      ok('쉼717(5인 미만) 줄에는 공휴일 칩 없음', (await p.locator('form', { hasText: '쉼717' }).locator('[data-other-hol]').count()) === 0)
      ok('남의717(소속 아님)은 안 보임', !sp(await p.locator('main').innerText()).includes('남의717'))
      ok('칩 톡 0.25s', (await anim(chip.first())).startsWith('pop 0.25s'), await anim(chip.first()))
      ok('360px 옆으로 넘침 없음', await noSide(p))
      ok('칩은 줄 맨 끝 (가장 덜 급한 칩)', await row.locator('button').evaluate((btn) => { const kids = [...btn.children]; return kids[kids.length - 1]?.hasAttribute('data-other-hol-fit') }).catch(() => false))
      // 자리가 모자라면 공휴일 칩이 먼저 비켜섬 — 이 줄은 '미출근·서류 안 보냄·대기' 칩으로 꽉 차서 360px에선 칩이 숨고 회사 이름은 그대로
      const st = (loc) => loc.evaluate((e) => { const w = e.parentElement.getBoundingClientRect(); const r = e.getBoundingClientRect(); return { top: Math.round(r.top - w.top), inside: r.right <= w.right + 0.5 && r.left >= w.left - 0.5, right: r.right <= innerWidth + 0.5, ww: Math.round(w.width) } }).catch(() => null)
      const nameCut = (pg) => pg.locator('form', { has: pg.locator('[data-other-hol]') }).locator('[data-other-name]').first().evaluate((el) => el.scrollWidth > el.clientWidth + 1).catch(() => true)
      const s360 = await st(chip.first())
      ok('360px(꽉 찬 줄): 회사 이름 안 잘림', !(await nameCut(p)))
      ok('360px(꽉 찬 줄): 칩은 다 보이거나 숨음 (반쯤 잘림 없음)', !!s360 && (s360.top > 0 || s360.inside), JSON.stringify(s360))
      await p.context().close()
      // 더 좁은 화면: 칩은 반쯤 잘려 보이지 않음 · 옆으로 넘침 없음 (280px에서 이름이 줄어드는 건 다른 칩 때문 · 예전 그대로)
      for (const width of [320, 280]) {
        const q = await page(CA, O, { width })
        await q.goto(`${D}/admin`, { waitUntil: 'networkidle' })
        await q.waitForTimeout(400)
        const sq = await st(q.locator('[data-other-hol]').first())
        ok(`${width}px: 칩은 다 보이거나 숨음 (반쯤 잘림 없음)`, !!sq && (sq.top > 0 || sq.inside), JSON.stringify(sq))
        if (width === 320) ok('320px: 회사 이름 안 잘림', !(await nameCut(q)))
        ok(`${width}px: 옆으로 넘침 없음`, await noSide(q))
        await q.context().close()
      }
      // 줄에 여유가 있으면 360px에서 칩이 다 보임 — 대기 지원자 1명을 잠깐 취소로 ('대기 1' 칩이 빠짐) · 확인 뒤 되돌림
      const waitApp = (await rest(`applications?job_id=eq.${JH}&status=eq.applied`))[0]
      if (waitApp) await rest(`applications?id=eq.${waitApp.id}`, 'PATCH', { status: 'cancelled' })
      try {
        const p2 = await page(CA)
        await p2.goto(`${D}/admin`, { waitUntil: 'networkidle' })
        await p2.waitForTimeout(400)
        const c2 = p2.locator('[data-other-hol]').first()
        const s2 = await st(c2)
        ok('360px(여유 있는 줄): 칩이 첫 줄에 다 보임 · 화면 안', !!s2 && s2.top === 0 && s2.inside && s2.right, JSON.stringify(s2))
        ok('360px(여유 있는 줄): 회사 이름 안 잘림', !(await nameCut(p2)))
        ok('360px(여유 있는 줄): 옆으로 넘침 없음', await noSide(p2))
        if (SHOTS) await c2.locator('xpath=ancestor::form[1]').screenshot({ path: `${SHOTS}/other-hol.png` })
        await p2.context().close()
      } finally {
        if (waitApp) await rest(`applications?id=eq.${waitApp.id}`, 'PATCH', { status: 'applied' })
      }
    } else console.log('SKIP  7일 안 고정 공휴일 없음 → 다른 회사 칩 확인 건너뜀')
    // ── 2. 다른 관리자(남의717 대표)는 O의 회사 칩을 못 봄 ──
    if (H) {
      const p = await page(CX, X)
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      ok('남대표717: 공휴일 칩 없음 (맡은 회사가 남의717 하나)', (await p.locator('[data-other-hol]').count()) === 0)
      ok('남대표717: 휴일717·쉼717 이름 안 보임', !/휴일717|쉼717/.test(sp(await p.locator('body').innerText())))
      await p.context().close()
    }
    // ── 3. 휴일717 보는 중 → 공휴일 todo는 이 회사 것, 다른 회사 칩에 휴일717 없음 ──
    if (H) {
      const p = await page(C5)
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      ok('휴일717 보는 중: 다른 회사 공휴일 칩 없음 (지금 회사는 칩 대신 할 일)', (await p.locator('[data-other-hol]').count()) === 0)
      await p.context().close()
    }
    // ── 4. 공고 쓰기 (5인 이상 휴일717) — 공휴일 고르면 한 줄 + 가산 안내 ──
    {
      const p = await page(C5)
      await p.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
      const line = p.locator('[data-holiday-in-range]')
      ok('처음(날짜 비어 있음)엔 공휴일 줄 없음', (await line.count()) === 0)
      // 빠른 날짜 칸: 공휴일인 칸만 빨강 + data-quick-holiday
      const quick = await p.locator('[data-quick-date]').evaluateAll((els) => els.map((e) => ({ k: e.getAttribute('data-quick-date'), h: e.getAttribute('data-quick-holiday'), c: e.querySelector('span.text-xs')?.className ?? '', t: e.getAttribute('title'), b: e.getAttribute('data-quick-busy'), sr: e.querySelector('.sr-only')?.textContent ?? '' })))
      const today = ymd(0)
      const qd = { today, tomorrow: addDays(today, 1) }
      for (const [w, k] of [[6, 'sat'], [0, 'sun']]) { let d = addDays(today, 2); while (dow(d) !== w) d = addDays(d, 1); qd[k] = d }
      const want = Object.entries(qd).filter(([, d]) => hol(d))
      for (const [k, d] of want) {
        const q = quick.find((x) => x.k === k)
        ok(`빠른 날짜 '${k}' 칸 = ${md(d)} ${hol(d)} → 빨강 + 이름`, q?.h === hol(d) && q.c.includes('text-rose-500'), JSON.stringify(q))
        // 행사 있는 날은 예전 제목 '이날 행사 n개' 그대로 (batch597) · 행사 없는 날만 '1/1 신정 (공휴일)'
        ok(`빠른 날짜 '${k}' 칸 제목 (행사 있으면 그대로 · 없으면 '${md(d)} ${hol(d)} (공휴일)')`, q?.b ? /^이날 행사 \d+개$/.test(q.t ?? '') : q?.t === `${md(d)} ${hol(d)} (공휴일)`, q?.t)
        ok(`빠른 날짜 '${k}' 칸 화면 읽기 ' · ${hol(d)}'`, q?.sr === ` · ${hol(d)}`, q?.sr)
      }
      const plainQ = quick.filter((x) => !want.some(([k]) => k === x.k) && x.k !== 'sun')
      ok('공휴일 아닌 평일·토 칸은 빨강 아님', plainQ.every((x) => !x.h && !x.c.includes('text-rose-500')), JSON.stringify(plainQ.map((x) => x.k)))
      await p.fill('input[name=start_date]', F)
      await p.waitForTimeout(250)
      ok(`${F} 고르면 공휴일 줄 보임`, (await line.count()) === 1)
      const t = sp(await line.innerText().catch(() => ''))
      ok(`"🎌 ${fmt(F)} ${hol(F)} 포함 · 휴일 가산 50%는 근무 뒤 직접 넣어요"`, t === `🎌 ${fmt(F)} ${hol(F)} 포함 · 휴일 가산 50%는 근무 뒤 직접 넣어요`, t)
      ok('공휴일 날짜 = 고른 날', (await line.getAttribute('data-holiday-date')) === F)
      ok('줄 톡 0.2s', (await anim(line)).startsWith('pop 0.2s'), await anim(line))
      ok('360px 옆으로 넘침 없음 (공휴일 줄)', await noSide(p))
      const [lr, lw] = await line.evaluate((e) => [e.getBoundingClientRect().right, innerWidth])
      ok('줄이 화면 안 (낱말 단위 줄바꿈)', lr <= lw + 0.5, `${lr}/${lw}`)
      if (SHOTS) {
        const wrap = p.locator('[data-date-quick]').locator('xpath=..').locator('xpath=..')
        await line.scrollIntoViewIfNeeded()
        await p.waitForTimeout(300)
        await wrap.screenshot({ path: `${SHOTS}/form-hol.png` }).catch(() => {})
      }
      // 기간: 하루 앞 ~ 하루 뒤 → 같은 공휴일
      await p.fill('input[name=start_date]', addDays(F, -1))
      await p.fill('input[name=end_date]', addDays(F, 1))
      await p.waitForTimeout(250)
      ok('기간 안에 공휴일 있어도 같은 줄', (await line.getAttribute('data-holiday-date').catch(() => '')) === F && Number(await line.getAttribute('data-holiday-in-range').catch(() => 0)) >= 1)
      // 평일로 바꾸면 사라짐
      await p.fill('input[name=end_date]', '')
      await p.fill('input[name=start_date]', PLAIN)
      await p.waitForTimeout(250)
      ok(`평일 ${PLAIN} → 공휴일 줄 사라짐 (빈 칸도 없음)`, (await line.count()) === 0)
      const empty = await p.locator('div.empty\\:hidden').evaluateAll((els) => els.map((e) => getComputedStyle(e).display))
      ok('빈 자리 칸은 숨김 (간격 그대로)', empty.length > 0 && empty.every((d) => d === 'none'), empty.join(','))
      await p.context().close()
    }
    // ── 5. 공고 쓰기 (5인 미만 쉼717) — 줄은 보이지만 가산 안내 없음 ──
    {
      const p = await page(CN)
      await p.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
      await p.fill('input[name=start_date]', F)
      await p.waitForTimeout(250)
      const t = sp(await p.locator('[data-holiday-in-range]').innerText().catch(() => ''))
      ok(`5인 미만: "🎌 ${fmt(F)} ${hol(F)} 포함"만 (가산 안내 없음)`, t === `🎌 ${fmt(F)} ${hol(F)} 포함`, t)
      await p.context().close()
    }
    // ── 6. 움직임 줄이기 → 톡 없음 ──
    {
      const p = await page(C5, O, { reduce: true })
      await p.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
      await p.fill('input[name=start_date]', F)
      await p.waitForTimeout(250)
      ok('움직임 줄이기: 공휴일 줄 움직임 없음', (await anim(p.locator('[data-holiday-in-range]'))).startsWith('none'), await anim(p.locator('[data-holiday-in-range]')))
      if (H) {
        await p.goto(`${D}/admin`, { waitUntil: 'networkidle' }).catch(() => {})
      }
      await p.context().close()
    }
    // ── 7. 공고 수정 화면에도 (휴일717 공고) ──
    if (H) {
      const p = await page(C5)
      const r = await p.goto(`${D}/admin/jobs/${JH}/edit`, { waitUntil: 'networkidle' })
      ok('공고 수정 화면 열림', r?.status() === 200, String(r?.status()))
      const sum = p.locator('details', { has: p.locator('input[name=start_date]') }).first()
      if ((await sum.count()) && !(await sum.evaluate((e) => e.open))) { await sum.locator('summary').first().click(); await p.waitForTimeout(400) }
      const line = p.locator('[data-holiday-in-range]')
      ok(`수정 화면: 저장된 날짜 안 공휴일 줄 (${md(H)})`, (await line.getAttribute('data-holiday-date').catch(() => '')) === H, String(await line.getAttribute('data-holiday-date').catch(() => '')))
      ok('수정 화면: 빠른 날짜 칸은 그대로 없음', (await p.locator('[data-date-quick]').count()) === 0)
      // 다른 회사(남의717)의 공고는 열리지 않음
      const rx = await p.goto(`${D}/admin/jobs/${JX}/edit`, { waitUntil: 'networkidle' })
      ok('다른 회사 공고 수정 화면은 안 열림', rx?.status() === 404 || !(await p.locator('input[name=start_date]').count()), String(rx?.status()))
      await p.context().close()
    }
    // ── 8. 서버 값 그대로 (지원·공고 바뀌지 않음) ──
    if (H) {
      const apps = await rest(`applications?job_id=eq.${JH}`)
      ok('지원 5건 그대로 (상태 안 바뀜)', apps.length === 5 && apps.filter((a) => a.status === 'approved').length === 3, String(apps.length))
    }
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } catch (e) {
    ok('실행 오류 없음', false, String(e).slice(0, 300))
  } finally {
    await b.close()
    for (const j of JOBS) {
      await rest(`applications?job_id=eq.${j}`, 'DELETE')
      await rest(`jobs?id=eq.${j}`, 'DELETE')
    }
    for (const c of COS) await rest(`company_members?company_id=eq.${c}`, 'DELETE')
    for (const u of [O, X, ...WK]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of COS) await rest(`companies?id=eq.${c}`, 'DELETE')
    console.log(fails ? `FAIL ${fails}` : 'ALL PASS')
    process.exit(fails ? 1 : 0)
  }
})()
