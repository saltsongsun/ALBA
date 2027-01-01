// ✏️ 정기 개선 2027-01-01 09:35 새 파일
// (1) 근무자 '지난 근무' 날짜별 기록: 귀가 조치·먼저 귀가로 끝난 날에 칩 + 사유 + 성실 점수 영향 한 줄
//     귀가 조치 '귀가 조치 음주 · 점수 −10 문의 ›'(메모는 안 보임 · 문의는 그 공고 회사 대화) · 먼저 귀가 '먼저 귀가 다쳐서 · 점수 그대로'
//     접힌 줄 '· 귀가 조치 n' · 보통 날은 줄 없음 · 펼칠 때 칩 0.25초 톡 · 360px 한 줄 · 옆으로 안 밀림
// (2) 대화: 담당자의 '🏠 귀가 조치 안내'·'🤒 먼저 귀가로 기록했어요' 아래 '그날 기록 보기 ›' → 지난 근무 그날 줄로 (접힌 기록 펼침 + 테두리)
//     다른 안내에는 없음 · 관리자 화면에는 없음
// (3) 자료 분리: 다른 근무자·관리자는 남의 기록·사유를 못 봄 · 움직임 줄이기면 움직임 없음
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 점수 규칙·서버·DB 그대로
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래 줄들은 batch715와 같은 로그인 도우미 (rest · cookie · roster · noSide · sp · A · W · C1 · J · O)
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
// (위 도우미 줄 끝)
const id = (p, n) => `${p}-0000-4000-8000-${(0x7380000 + n).toString(16).padStart(12, '0')}`
const [P1, P2] = [1, 2].map((n) => id('bbbbbbbb', n))
const [JA, JB] = [1, 2].map((n) => id('cccccccc', n))
const TITLE = { [JA]: '귀가 기록738', [JB]: '사유 길게738' }
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const at = (d, hm) => new Date(`${d}T${hm}:00+09:00`).toISOString()
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
;(async () => {
  for (;;) { const m = kmin(); if (m >= 2 && m <= 1437) break; await wait(20e3) }
  const D1 = kday(-1), D2 = kday(-2), D3 = kday(-3)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { job: _tj, user: _tu, ...wAtt } = (await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { job: _wj, user: _wu, ...wa } = (await rest(`applications?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { applications: _a, attendance: _t, company: _c, ...jobBase } = j0
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const clean = async () => {
    for (const u of [P1, P2]) { await rest(`attendance?user_id=eq.${u}`, 'DELETE'); await rest(`applications?user_id=eq.${u}`, 'DELETE'); await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    for (const j of [JA, JB]) await rest(`jobs?id=eq.${j}`, 'DELETE')
  }
  await clean()
  for (const [n, u] of [P1, P2].entries()) await rest('users', 'POST', { ...ub, id: u, name: ['귀가본인738', '남의근무738'][n], nickname: null, phone: `0107380010${n}`, photo_at: null, bank_account_enc: null, careers: [], created_at: at(kday(-30), '09:00') })
  const full = {}
  for (const j of [JA, JB]) {
    await rest('jobs', 'POST', { ...jobBase, id: j, company_id: C1, company: { company_name: c1.company_name }, title: TITLE[j], status: 'closed', start_date: D3, end_date: D1, start_time: '10:00:00', end_time: '18:00:00', day_times: null, end_open: false, created_at: at(kday(-10), '09:00') })
    full[j] = (await rest(`jobs?id=eq.${j}`))[0]
  }
  let an = 0
  for (const [u, j] of [[P1, JA], [P1, JB], [P2, JA]])
    await rest('applications', 'POST', { ...wa, id: id('eeeeeeee', ++an), company_id: C1, job_id: j, user_id: u, status: 'approved', available_dates: null, position: null, job: { start_date: D3, end_date: D1 } })
  const rows = [
    { u: P1, j: JA, d: D3, i: '10:00', o: '18:00' },
    { u: P1, j: JA, d: D2, i: '10:00', o: '12:00', note: '귀가 조치(음주) · 비틀거림738' },
    { u: P1, j: JA, d: D1, i: '10:00', o: '13:00', note: '다쳐서 먼저 귀가 · 관리자 기록' },
    { u: P1, j: JB, d: D2, i: '10:00', o: '14:00', note: '개인 사정으로 먼저 귀가 · 본인' },
    { u: P1, j: JB, d: D1, i: '10:00', o: '11:00', note: '귀가 조치(업무 지시 반복 거부)' },
    { u: P2, j: JA, d: D2, i: '10:00', o: '15:00', note: '귀가 조치(무단 이탈)' },
  ]
  let tn = 0
  for (const r of rows)
    await rest('attendance', 'POST', { ...wAtt, id: id('dddddddd', ++tn), company_id: C1, job_id: r.j, user_id: r.u, work_date: r.d, clock_in: at(r.d, r.i), clock_out: at(r.d, r.o), adj_in: null, adj_out: null, note: r.note ?? null, paid: false, paid_at: null, confirmed: true, sched_start: null, sched_end: null, ot_minutes: 0, ot_status: null, extra_pay: 0, in_lat: null, in_lng: null, out_lat: null, out_lng: null, job: full[r.j] })
  // 담당자 안내 (앱이 보내는 글과 같은 첫 줄) + 상관없는 공지
  const msg = (n, d, body) => rest('messages', 'POST', { id: 7380000 + n, thread_user_id: P1, sender_id: A, from_admin: true, company_id: C1, job_id: JA, body, read_at: null, created_at: at(d, '12:05'), job: { id: JA, title: TITLE[JA] }, sender: { name: '담당738' } })
  await msg(1, D2, `🏠 귀가 조치 안내\n${TITLE[JA]} · 오늘 근무는 12:00에 종료 처리됐어요.\n사유: 음주 (비틀거림738)`)
  await msg(2, D1, `🤒 먼저 귀가로 기록했어요\n${TITLE[JA]} · 오늘 근무는 13:00에 끝난 것으로 기록했어요.\n사유: 다쳐서`)
  await msg(3, D1, `📌 공지738\n내일은 쉬는 날이에요.`)

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const H = `${D}/me/history`
  const card = (p, j) => p.locator(`[data-history-job="${j}"]`)
  const sumText = async (p, j) => one(await card(p, j).locator('[data-history-days] > summary').innerText().catch(() => ''))
  const day = (p, j, d) => card(p, j).locator(`[data-history-day="${d}"]`)
  const endOf = async (p, j, d) => {
    const loc = day(p, j, d).locator('[data-history-end]')
    if (!(await loc.count())) return null
    return loc.evaluate((e) => {
      const r = e.getBoundingClientRect(), rs = e.querySelector('[data-history-end-reason]'), a = e.querySelector('[data-history-end-ask]')
      return { kind: e.getAttribute('data-history-end'), text: (e.textContent ?? '').replace(/\s+/g, ' ').trim(), href: a?.getAttribute('href') ?? null, right: Math.round(r.right), h: Math.round(r.height), cut: rs ? rs.scrollWidth > rs.clientWidth + 1 : false }
    }).catch(() => null)
  }
  try {
    // ── 1. 자료 분리 ──
    const q = await mk(P2)
    await q.goto(H, { waitUntil: 'networkidle' }).catch(() => {})
    const qb = one(await q.locator('body').innerText().catch(() => ''))
    ok('다른 근무자: 남의 사유(음주·업무 지시 반복 거부)·공고(사유 길게738) 없음', !/음주|업무 지시 반복 거부|사유 길게738|비틀거림738/.test(qb), qb.slice(0, 80))
    ok("대조: 다른 근무자는 자기 기록만 · 접힌 줄 '날짜별 기록 1일 · 귀가 조치 1'", (await sumText(q, JA)) === '날짜별 기록 1일 · 귀가 조치 1', await sumText(q, JA))
    await card(q, JA).locator('[data-history-days] > summary').click().catch(() => {})
    await q.waitForTimeout(350)
    const q1 = await endOf(q, JA, D2)
    ok("대조: 자기 귀가 조치 줄 '무단 이탈'", q1?.kind === 'dismiss' && /무단 이탈/.test(q1.text), JSON.stringify(q1))
    await q.context().close()
    const ad = await mk(A)
    await ad.goto(H, { waitUntil: 'networkidle' }).catch(() => {})
    const ab = one(await ad.locator('body').innerText().catch(() => ''))
    ok('관리자가 /me/history를 열어도 남의 기록·사유 없음', !/음주|업무 지시 반복 거부|귀가 기록738|사유 길게738/.test(ab))
    // 관리자 대화 화면에는 '그날 기록 보기' 없음
    await ad.goto(`${D}/admin/chat/${P1}`, { waitUntil: 'networkidle' }).catch(() => {})
    ok("관리자 대화 화면: '그날 기록 보기' 버튼 없음 (근무자 화면만)", (await ad.locator('[data-end-record]').count()) === 0)
    await ad.context().close()

    // ── 2. 본인 지난 근무 ──
    const p = await mk(P1)
    await p.goto(H, { waitUntil: 'networkidle' })
    await card(p, JA).waitFor({ timeout: 15000 }).catch(() => {})
    ok("접힌 줄 (JA): '날짜별 기록 3일 · 귀가 조치 1'", (await sumText(p, JA)) === '날짜별 기록 3일 · 귀가 조치 1', await sumText(p, JA))
    ok("접힌 줄 (JB): '날짜별 기록 2일 · 귀가 조치 1' (먼저 귀가는 안 셈)", (await sumText(p, JB)) === '날짜별 기록 2일 · 귀가 조치 1', await sumText(p, JB))
    ok('접혀 있으면 줄이 안 보임', !(await day(p, JA, D2).locator('[data-history-end]').isVisible().catch(() => false)))
    await card(p, JA).locator('[data-history-days] > summary').click()
    const chip = day(p, JA, D2).locator('[data-history-end] > span').first()
    await chip.waitFor({ state: 'visible', timeout: 10000 }).catch(() => {})
    const ca = await anim(chip)
    ok('펼치면 칩이 톡 (pop 0.25s)', ca === 'pop 0.25s', ca)
    await p.waitForTimeout(350)
    const a2 = await endOf(p, JA, D2)
    ok("귀가 조치 날: '귀가 조치 음주 · 점수 −10 문의 ›' (메모는 안 보임)", a2?.kind === 'dismiss' && a2.text === '귀가 조치 음주 · 점수 −10 문의 ›' && !/비틀거림/.test(a2.text), JSON.stringify(a2))
    ok("'문의 ›' → 그 공고 회사 대화 (/me/chat?job=공고)", a2?.href === `/me/chat?job=${JA}`, a2?.href)
    const a1 = await endOf(p, JA, D1)
    ok("먼저 귀가 날: '먼저 귀가 다쳐서 · 점수 그대로' · 문의 없음", a1?.kind === 'sick' && a1.text === '먼저 귀가 다쳐서 · 점수 그대로' && a1.href === null, JSON.stringify(a1))
    ok('보통 날(10~18시): 줄 없음', (await endOf(p, JA, D3)) === null)
    ok("먼저 귀가·귀가 조치 날에 '일찍 끝남' 줄은 그대로 없음", (await day(p, JA, D2).locator('[data-history-short]').count()) + (await day(p, JA, D1).locator('[data-history-short]').count()) === 0)
    await card(p, JB).locator('[data-history-days] > summary').click()
    await p.waitForTimeout(400)
    const b2 = await endOf(p, JB, D2), b1 = await endOf(p, JB, D1)
    ok("개인 사정: '먼저 귀가 개인 사정으로 · 점수 그대로'", b2?.text === '먼저 귀가 개인 사정으로 · 점수 그대로', JSON.stringify(b2))
    ok("긴 사유: '귀가 조치 업무 지시 반복 거부 · 점수 −10 문의 ›' 안 잘림", b1?.text === '귀가 조치 업무 지시 반복 거부 · 점수 −10 문의 ›' && b1.cut === false, JSON.stringify(b1))
    const all = [a2, a1, b2, b1]
    ok('360px: 줄마다 한 줄 · 화면 안 · 옆으로 안 밀림', all.every((x) => x && x.h <= 22 && x.right <= 360) && (await noSide(p)), JSON.stringify(all.map((x) => x && [x.h, x.right])))
    ok("근무자 화면에 '가산'·'주휴' 글 없음", !/가산|주휴/.test(one(await card(p, JA).innerText())))
    if (SHOTS) {
      await card(p, JA).scrollIntoViewIfNeeded().catch(() => {})
      await p.waitForTimeout(300)
      await card(p, JA).locator('[data-history-days]').screenshot({ path: `${SHOTS}/738-history-days.png` }).catch(() => {})
    }

    // ── 3. 대화 → 그날 기록 ──
    await p.goto(`${D}/me/chat?job=${JA}`, { waitUntil: 'networkidle' })
    const btn = p.locator('[data-end-record]')
    await btn.first().waitFor({ timeout: 15000 }).catch(() => {})
    const bs = await btn.evaluateAll((es) => es.map((e) => ({ k: e.getAttribute('data-end-record'), t: (e.textContent ?? '').trim(), h: e.getAttribute('href') })))
    ok("귀가 조치·먼저 귀가 안내 아래에만 '그날 기록 보기 ›' (공지엔 없음)", bs.length === 2 && bs.every((x) => x.t === '그날 기록 보기 ›'), JSON.stringify(bs))
    ok('귀가 조치 안내 → #hd-공고-그날 · 먼저 귀가 안내 → 그다음 날', bs.find((x) => x.k === 'dismiss')?.h === `/me/history#hd-${JA}-${D2}` && bs.find((x) => x.k === 'sick')?.h === `/me/history#hd-${JA}-${D1}`, JSON.stringify(bs))
    const ba = await anim(btn.first())
    ok('버튼이 톡 (pop 0.25s)', ba === 'pop 0.25s', ba)
    ok('대화 360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) {
      await btn.first().scrollIntoViewIfNeeded().catch(() => {})
      await p.waitForTimeout(300)
      await p.screenshot({ path: `${SHOTS}/738-chat.png` }).catch(() => {})
    }
    await p.locator('[data-end-record="dismiss"]').click()
    await p.waitForURL(/\/me\/history/, { timeout: 15000 }).catch(() => {})
    const li = p.locator(`[id="hd-${JA}-${D2}"]`)
    await p.waitForFunction((x) => document.getElementById(x)?.hasAttribute('data-hash-focus'), `hd-${JA}-${D2}`, { timeout: 8000 }).catch(() => {})
    await p.waitForTimeout(500)
    const land = await li.evaluate((e) => { const r = e.getBoundingClientRect(); return { focus: e.hasAttribute('data-hash-focus'), open: !!e.closest('details')?.open, inView: r.top >= 0 && r.bottom <= innerHeight, anim: getComputedStyle(e).animationName } }).catch(() => ({}))
    ok('누르면 지난 근무 그날 줄로: 접힌 기록 펼침 · 화면 안 · 테두리 (flash-ring)', land.focus && land.open && land.inView && land.anim === 'flash-ring', JSON.stringify(land))
    ok("그 줄에 '귀가 조치 음주' 보임", /귀가 조치 음주/.test(one(await li.innerText().catch(() => ''))))
    ok('지난 근무 360px 옆으로 안 밀림', await noSide(p))
    if (SHOTS) await p.screenshot({ path: `${SHOTS}/738-land.png` }).catch(() => {})
    await p.context().close()

    // ── 4. 움직임 줄이기 ──
    const r = await mk(P1, { reducedMotion: 'reduce' })
    await r.goto(`${H}#hd-${JA}-${D1}`, { waitUntil: 'networkidle' })
    await r.waitForFunction((x) => document.getElementById(x)?.hasAttribute('data-hash-focus'), `hd-${JA}-${D1}`, { timeout: 8000 }).catch(() => {})
    await r.waitForTimeout(500)
    const rl = await r.locator(`[id="hd-${JA}-${D1}"]`).evaluate((e) => ({ focus: e.hasAttribute('data-hash-focus'), open: !!e.closest('details')?.open, anim: getComputedStyle(e).animationName, chip: getComputedStyle(e.querySelector('[data-history-end] > span')).animationName })).catch(() => ({}))
    ok('움직임 줄이기: 주소로 바로 열어도 그 줄 펼침 · 테두리·칩 움직임 없음', rl.focus && rl.open && rl.anim === 'none' && rl.chip === 'none', JSON.stringify(rl))
    await r.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    await clean()
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch738: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
