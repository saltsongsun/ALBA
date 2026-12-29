// 묶음 681 (정기 개선 2026-12-30 00:35) — 관리자 홈 '확정 대기 지원자' 카드에 '내 다른 회사에서 일한 날' 배지 + 커뮤니티 관리 회색 자리
//  ① 내가 함께 맡은 다른 회사(소속 회사만)에서 출근한 날: '다른 회사 둘째681 3일' / '내 다른 회사 2곳 · 4일' (지원자 탭과 같은 배지 · 안 온 날·앞날 안 셈)
//     휴대폰 카드(이름 아래 줄) · 넓은 화면 표(이름 칸) 둘 다 · 0.25초 톡 · 움직임 줄이기면 톡 없음 · 360px 옆으로 안 밀림
//  ② 자료 분리: 이 회사만 맡은 관리자 · 다른 회사 쿠키를 넣어도 · 두 회사만 맡은 관리자(셋째 안 보임) · 최고 관리자(둘러보는 회사 'super')
//  ③ 커뮤니티 관리(/admin/community)로 갈 때 그 화면 모양 회색 자리 (스위치 두 줄 · 신고 글 카드 두 개) · 다 불러오면 사라짐 · 움직임 줄이기면 멈춤
// 가짜 DB 자료만 씀 (실제 DB 안 건드림 · 새로 만든 사람은 전화번호 없음) · 끝나면 만든 자료 지움
// node scripts/qa/batch681.cjs <default 앱> <default 가짜> <shots>   ✏️ 정기 개선 2026-12-30 00:35 (새 파일)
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
void os; void execSync
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const RUN = Math.floor(Math.random() * 0xffff)
const id = (p, n) => `${p}-0000-4000-8000-${(0x681000000000 + RUN * 0x100 + n).toString(16).padStart(12, '0')}`
const [C2, C3] = [2, 3].map((n) => id('99999999', n))
const [N, M, K] = [1, 2, 3].map((n) => id('aaaaaaaa', n))
const [P, Q, R] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const NAME = { [P]: '구육팔가', [Q]: '구육팔나', [R]: '구육팔다' }
const [JB, JC] = [1, 2].map((n) => id('cccccccc', n))
const CO2 = '주식회사 둘째681', CO3 = '셋째681'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const kst = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reduce = false, wide = false } = {}) => {
    const ctx = await b.newContext(wide ? { viewport: { width: 1280, height: 900 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' } : { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cks = [{ name: 'alba_session', value: cookie(uid), url: D }]
    if (company) cks.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cks)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  // 관리자 홈 확정 대기: 휴대폰 카드(.card · 이름 링크 17px) / 넓은 화면 표(tr) → 그 사람 배지 글·설명
  const seeHome = async (p) => {
    await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    return p.evaluate((ids) => {
      const out = {}
      for (const uid of ids) {
        const links = [...document.querySelectorAll(`a[href="/admin/workers/${uid}"]`)]
        const card = links.map((a) => a.closest('.card')).find((c) => c && c.querySelector('[data-pending-rel], [data-pending-sib]') !== null || (c && c.closest('.lg\\:hidden')))
        const row = links.map((a) => a.closest('tr')).find(Boolean)
        const sibOf = (el) => (el ? el.querySelector('[data-pending-sib]') : null)
        const s = sibOf(card), t = sibOf(row)
        out[uid] = {
          card: !!card,
          row: !!row,
          sib: s ? s.textContent.replace(/\s+/g, ' ').trim() : '',
          title: s ? (s.querySelector('[title]')?.getAttribute('title') ?? '') : '',
          rowSib: t ? t.textContent.replace(/\s+/g, ' ').trim() : '',
        }
      }
      return out
    }, [P, Q, R])
  }
  const cos = [], users = [], members = [], jobs = [], apps = [], atts = []
  try {
    const at = new Date(Date.now() - 30 * 864e5).toISOString()
    const T = kday(0)
    const [c1] = await rest(`companies?id=eq.${C1}`)
    const [ua] = await rest(`users?id=eq.${A}`)
    const [uw] = await rest(`users?id=eq.${W}`)
    const [base] = await rest(`jobs?id=eq.${J}`)
    ok('준비: 기본 공고가 오늘까지 모집 중 (확정 대기 카드에 나오는 조건)', base && base.status === 'open' && base.end_date >= T, base ? `${base.status} ${base.end_date}` : 'none')
    const { applications: _a, attendance: _t, company: _c, ...jb } = base
    const { attendance: _ua, ratings: _ur, ...ub } = uw
    for (const [co, name] of [[C2, CO2], [C3, CO3]]) {
      await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: null, created_at: at })
      cos.push(co)
    }
    for (const [uid, name] of [[N, '세회사681'], [M, '두회사681'], [K, '한회사681']]) {
      await rest('users', 'POST', { ...ua, id: uid, name, phone: null, is_super: false })
      users.push(uid)
    }
    for (const [co, uid, role] of [[C1, N, 'admin'], [C2, N, 'admin'], [C3, N, 'owner'], [C1, M, 'admin'], [C2, M, 'owner'], [C1, K, 'admin']]) {
      await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
      members.push([co, uid])
    }
    const userRow = {}
    for (const uid of [P, Q, R]) {
      userRow[uid] = { ...ub, id: uid, name: NAME[uid], phone: null, emergency_phone: null, nickname: null, attendance: [], ratings: [], bank_account_enc: null, careers: [], birth_date: '1999-05-05', member_type: 'worker', photo_at: null, is_super: false, created_at: new Date(Date.now() - 60e3).toISOString() }
      await rest('users', 'POST', userRow[uid])
      users.push(uid)
    }
    const pay = { pay_type: 'hourly', hourly_wage: 10320, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', round_unit: 1, early_clamp: false, audience: 'worker' }
    for (const [jid, co, cname, title, start, end] of [
      [JB, C2, CO2, '둘째회사 행사681', kday(-20), kday(3)],
      [JC, C3, CO3, '셋째회사 행사681', kday(-12), kday(-12)],
    ]) {
      await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: cname }, title, status: 'open', start_date: start, end_date: end, start_time: '10:00:00', end_time: '14:00:00', headcount: 3, pay_day: null, required_docs: [], conditions: [], day_times: null, applications: [], attendance: [], created_at: at })
      jobs.push(jid)
    }
    const [fb] = await rest(`jobs?id=eq.${JB}`)
    const [fc] = await rest(`jobs?id=eq.${JC}`)
    let an = 0
    for (const [jid, co, uid, full] of [[JB, C2, P, fb], [JC, C3, P, fc], [JB, C2, Q, fb]]) {
      const aid = id('11111111', ++an)
      await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: ['2000-01-01'], position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: userRow[uid] })
      apps.push(aid)
    }
    // C1 기본 공고 J에 세 사람 지원 (대기 · 가장 최근이라 홈 카드 앞쪽)
    for (const [i, uid] of [P, Q, R].entries()) {
      const aid = id('11111111', ++an)
      await rest('applications', 'POST', { id: aid, company_id: C1, job_id: J, user_id: uid, status: 'applied', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: null, held_at: null, created_at: new Date(Date.now() - (3 - i) * 60e3).toISOString(), job: base, user: userRow[uid] })
      apps.push(aid)
    }
    // P: 둘째 3일 출근 + 1일 안 옴 + 앞날 1일(출근 시각이 있어도 안 셈) · 셋째 1일 → '내 다른 회사 2곳 · 4일'
    // Q: 둘째 2일 → '다른 회사 둘째681 2일' · R: 없음
    const rows = [
      [JB, C2, P, kday(-20), true], [JB, C2, P, kday(-19), true], [JB, C2, P, kday(-6), true], [JB, C2, P, kday(-5), false], [JB, C2, P, kday(2), true],
      [JC, C3, P, kday(-12), true],
      [JB, C2, Q, kday(-19), true], [JB, C2, Q, kday(-18), true],
    ]
    let tn = 0
    for (const [jid, co, uid, date, came] of rows) {
      const tid = id('eeeeeeee', ++tn)
      await rest('attendance', 'POST', {
        id: tid, company_id: co, job_id: jid, user_id: uid, work_date: date, clock_in: came ? kst(date, '10:00') : null, clock_out: came ? kst(date, '14:00') : null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
        confirmed: true, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null,
      })
      atts.push(tid)
    }

    // ── ① 세 회사를 맡은 관리자 N · 지금 C1 ──
    const n1 = await mk(N, { company: C1 })
    const r1 = await seeHome(n1)
    ok('N(C1) 홈: 확정 대기 카드에 세 사람', [P, Q, R].every((u) => r1[u].card), JSON.stringify(Object.values(r1).map((x) => x.card)))
    ok("N(C1) 홈: 가 배지 '내 다른 회사 2곳 · 4일' (안 온 날·앞날 빼고)", r1[P].sib === '내 다른 회사 2곳 · 4일', JSON.stringify(r1[P]))
    ok("N(C1) 홈: 나 배지 '다른 회사 둘째681 2일' (짧은 이름)", r1[Q].sib === '다른 회사 둘째681 2일', JSON.stringify(r1[Q]))
    ok('N(C1) 홈: 다(다른 회사 근무 없음)는 배지 없음', r1[R].card && r1[R].sib === '', JSON.stringify(r1[R]))
    ok('N(C1) 홈: 배지 설명(title)에 회사 전체 이름 · 날 수', /주식회사 둘째681 3일/.test(r1[P].title) && /셋째681 1일/.test(r1[P].title), r1[P].title)
    const cardSel = `.card:has(a[href="/admin/workers/${P}"]) [data-pending-sib]:visible`
    const anim = await n1.locator(cardSel).first().evaluate((e) => { const x = e.querySelector('[data-app-sib]') ?? e.firstElementChild; const cs = getComputedStyle(x); return [cs.animationName, cs.animationDuration] }).catch(() => ['?', '?'])
    ok('배지 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', anim.join(' '))
    // 이름 줄 아래(같은 이름 칸 안) · 카드 안 한 줄
    const fit = await n1.locator(`.card:has(a[href^="/admin/workers/"]) [data-pending-sib]`).evaluateAll((els) => els.filter((e) => e.getBoundingClientRect().width > 0).map((e) => { const r = e.getBoundingClientRect(); const card = e.closest('.card').getBoundingClientRect(); const name = e.closest('.card').querySelector('a.text-\\[17px\\]')?.getBoundingClientRect(); return r.height <= 30 && r.left >= card.left && r.right <= card.right + 0.5 && (!name || r.top >= name.bottom - 1) }))
    ok('360px: 배지 한 줄 · 카드 안 · 이름 아래', fit.length >= 2 && fit.every(Boolean), JSON.stringify(fit))
    ok('360px: 옆으로 안 밀림 (관리자 홈)', await noSide(n1))
    if (SHOTS) {
      const c = n1.locator(`.card:has(a[href="/admin/workers/${P}"]):has([data-pending-sib]:visible)`).last()
      await c.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await n1.waitForTimeout(450)
      await c.screenshot({ path: `${SHOTS}/1-pending-sib.png` }).catch(() => {})
    }
    // 움직임 줄이기: 톡 없음
    const n1r = await mk(N, { company: C1, reduce: true })
    await seeHome(n1r)
    const animR = await n1r.locator(cardSel).first().evaluate((e) => getComputedStyle(e.querySelector('[data-app-sib]') ?? e.firstElementChild).animationName).catch(() => '?')
    ok('움직임 줄이기: 배지 톡 없음', animR === 'none', animR)
    // 넓은 화면 표
    const nw = await mk(N, { company: C1, wide: true })
    const rw = await seeHome(nw)
    ok("넓은 화면 표: 가 '내 다른 회사 2곳 · 4일' · 나 '다른 회사 둘째681 2일' · 다 없음", rw[P].rowSib === '내 다른 회사 2곳 · 4일' && rw[Q].rowSib === '다른 회사 둘째681 2일' && rw[R].row && rw[R].rowSib === '', JSON.stringify([rw[P].rowSib, rw[Q].rowSib, rw[R].row, rw[R].rowSib]))
    ok('넓은 화면: 옆으로 안 밀림', await noSide(nw))

    // ── ② 자료 분리 ──
    const k = await mk(K, { company: C1 })
    const rk = await seeHome(k)
    const kHtml = await k.content()
    ok('K(C1만): 확정 대기 카드는 보임 · 배지 없음', rk[P].card && !kHtml.includes('data-pending-sib'), String(rk[P].card))
    ok('K(C1만): 다른 회사 이름(둘째681·셋째681) 안 보임', !kHtml.includes('둘째681') && !kHtml.includes('셋째681'))
    const k2 = await mk(K, { company: C2 })
    await seeHome(k2)
    const k2Html = await k2.content()
    ok('K + 다른 회사 쿠키(C2): 배지·이름 없음', !k2Html.includes('data-pending-sib') && !k2Html.includes('둘째681') && !k2Html.includes('셋째681'))
    const m = await mk(M, { company: C1 })
    const rm = await seeHome(m)
    const mHtml = await m.content()
    ok("M(C1·C2): 가 배지 '다른 회사 둘째681 3일' (셋째 빼고)", rm[P].sib === '다른 회사 둘째681 3일', JSON.stringify(rm[P]))
    ok('M(C1·C2): 셋째681 이름 어디에도 없음', !mHtml.includes('셋째681'))
    const a = await mk(A, { company: C1 })
    const ra = await seeHome(a)
    const aHtml = await a.content()
    ok("최고 관리자(C1): 둘러보는 회사(둘째·셋째) 근무 배지 없음", ra[P].card && !aHtml.includes('data-pending-sib') && !aHtml.includes('둘째681 3일'), String(ra[P].card))
    // 근무자 본인 화면에는 없음
    const w = await mk(P)
    await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('근무자 가 /me: 배지·다른 회사 근무 안내 없음', !(await w.content()).includes('data-pending-sib'))

    // ── ③ 커뮤니티 관리 회색 자리 ──
    const delay = (p, pathName) => p.route('**/admin**', async (route) => {
      const q = route.request()
      if (q.headers()['next-router-prefetch'] || new URL(q.url()).pathname !== pathName) return route.continue()
      await new Promise((res) => setTimeout(res, 1500))
      route.continue().catch(() => {})
    })
    const goCommunity = async (p) => {
      await p.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
      await delay(p, '/admin/community')
      await p.locator('nav[data-admin-tabbar] button').last().click().catch(() => {})
      await p.locator('[data-admin-more] a[href="/admin/community"]').click({ timeout: 5000 }).catch(() => {})
    }
    const sk = await mk(A, { company: C1 })
    await goCommunity(sk)
    const S1 = sk.locator('[data-skeleton="admin-community"]')
    const seen = await S1.waitFor({ timeout: 3000 }).then(() => true, () => false)
    ok('커뮤니티 관리로 갈 때: 그 화면 모양 회색 자리 (admin-community)', seen)
    if (seen) {
      ok('회색 자리: 운영 스위치 두 줄 · 신고 글 카드 두 개', (await S1.locator('[data-skeleton-community-switches] > div').count()) === 2 && (await S1.locator('[data-skeleton-community-item]').count()) === 2)
      ok('예전 일반 카드 모양(불러오는 중) 아님 · 이름표', (await sk.locator('[aria-busy="true"][aria-label="불러오는 중"]').count()) === 0 && (await S1.getAttribute('aria-label')) === '커뮤니티 관리 불러오는 중')
      ok('회색 자리: 홈·인사이트 모양 아님', (await sk.locator('[data-skeleton="admin-home"], [data-skeleton="insights"]').count()) === 0)
      ok('회색 자리: 360px 옆으로 안 밀림', await noSide(sk))
      const an2 = await S1.evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
      ok('회색 자리: 숨 쉬듯 밝아짐 (skeleton-pulse)', /skeleton-pulse/.test(an2), an2)
      if (SHOTS) await sk.screenshot({ path: `${SHOTS}/2-community-skeleton.png`, clip: { x: 0, y: 0, width: 360, height: 640 } }).catch(() => {})
    }
    await sk.unroute('**/admin**')
    await S1.waitFor({ state: 'detached', timeout: 20000 }).catch(() => {})
    const h1 = one(await sk.locator('h1').first().innerText().catch(() => ''))
    ok('다 불러오면 회색 자리 사라지고 커뮤니티 관리 화면', (await S1.count()) === 0 && h1 === '커뮤니티 관리', h1)
    ok('커뮤니티 관리 화면: 360px 옆으로 안 밀림', await noSide(sk))
    if (SHOTS) await sk.screenshot({ path: `${SHOTS}/3-community-loaded.png`, clip: { x: 0, y: 0, width: 360, height: 640 } }).catch(() => {})
    // 대조: 인사이트는 여전히 인사이트 모양
    await delay(sk, '/admin/insights')
    await sk.locator('nav[data-admin-tabbar] button').last().click().catch(() => {})
    await sk.locator('[data-admin-more] a[href="/admin/insights"]').click({ timeout: 5000 }).catch(() => {})
    const ins = await sk.locator('[data-skeleton="insights"]').waitFor({ timeout: 3000 }).then(() => true, () => false)
    ok('대조: 인사이트로 갈 때는 인사이트 모양 (커뮤니티 모양 아님)', ins && (await S1.count()) === 0)
    await sk.unroute('**/admin**')
    // 움직임 줄이기: 반짝임 멈춤
    const sr = await mk(A, { company: C1, reduce: true })
    await goCommunity(sr)
    // 회색 자리가 잠깐만 보여도 그 화면 그대로 읽음 (매 화면마다 확인)
    const an3 = await sr.waitForFunction(() => { const el = document.querySelector('[data-skeleton="admin-community"]'); if (!el) return false; const cs = getComputedStyle(el); return `${cs.animationName}|${cs.animationPlayState}|${cs.animationDuration}` }, null, { timeout: 3000, polling: 'raf' }).then((h) => h.jsonValue(), () => '')
    if (an3) ok('움직임 줄이기: 반짝임 멈춤', /^none|paused|1e-05s|0s/.test(an3), an3)
    else ok('움직임 줄이기: 회색 자리 보임', false)
    await sr.unroute('**/admin**')

    ok('페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } catch (e) {
    ok('예외 없이 끝남', false, e.message.slice(0, 300))
  } finally {
    await b.close()
    for (const t of atts) await rest(`attendance?id=eq.${t}`, 'DELETE')
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const j of jobs) await rest(`jobs?id=eq.${j}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    for (const u of users) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of cos) await rest(`companies?id=eq.${c}`, 'DELETE')
  }
  console.log(fails ? `FAILED ${fails}` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})()
