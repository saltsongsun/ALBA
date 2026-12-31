// ✏️ 정기 개선 2027-01-01 04:35 새 파일
// (1) 공고 지원자 탭 '📣 이전 근무자에게 모집 알리기': 이 공고를 이미 앱으로 알린 사람은 이름 옆 'M/D 알림' · 처음 고를 때 뺌
//     + '📣 이 공고를 이미 알린 n명은 빼고 골랐어요' 한 줄 (직접 체크하면 다시 보낼 수 있음)
// (2) 앱으로 알리기가 끝나면 보낸 사람 줄에 '✓ 방금 알림' (톡 0.25초) + 체크 풀림 → 다시 열면 '오늘 알림'
// (3) 다른 공고·다른 회사·근무자가 쓴 글·다른 글은 '알림'으로 세지 않음 · 움직임 줄이기 · 360px 한 줄 · 오류 없음
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
// 아래는 batch715와 같은 로그인 도우미 (12~25줄)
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
// (rest · noSide · sp · A · W · C1 · J 는 위 도우미 줄에 이미 있음)
const id = (p, n) => `${p}-0000-4000-8000-${(0x7330000 + n).toString(16).padStart(12, '0')}`
const [U1, U2, U3] = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const [JN, JP, JX] = [1, 2, 3].map((n) => id('cccccccc', n))
const C2 = id('99999999', 9)
const MIDS = [7330001, 7330002, 7330003, 7330004, 7330005]
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { job: _tj, user: _tu, ...wAtt } = (await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { applications: _a, attendance: _t, company: _c, ...jobBase } = j0
  const clean = async () => {
    for (const m of MIDS) await rest(`messages?id=eq.${m}`, 'DELETE')
    await rest(`messages?job_id=eq.${JN}`, 'DELETE') // 이 테스트 공고로 보낸 모집 알림 (시드 근무자 것 포함)
    for (const u of [U1, U2, U3]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`attendance?user_id=eq.${u}`, 'DELETE'); await rest(`applications?user_id=eq.${u}`, 'DELETE') }
    for (const j of [JN, JP, JX]) await rest(`jobs?id=eq.${j}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    for (const u of [U1, U2, U3]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '남의733', created_at: '2026-12-01T00:00:00Z' })
  const job = (jid, co, title, s, e, status) => ({ ...jobBase, id: jid, company_id: co, company: { company_name: co === C1 ? c1.company_name : '남의733' }, title, start_date: s, end_date: e, start_time: '09:00:00', end_time: '18:00:00', day_times: null, status, applications: [], attendance: [] })
  await rest('jobs', 'POST', job(JN, C1, '새해733 행사', kday(1), kday(1), 'open'))
  await rest('jobs', 'POST', job(JP, C1, '지난733 행사', kday(-10), kday(-9), 'closed'))
  await rest('jobs', 'POST', job(JX, C2, '남의733 행사', kday(-10), kday(-9), 'closed'))
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  for (const [u, n] of [[U1, '전에733'], [U2, '새로733'], [U3, '또733']]) {
    await rest('users', 'POST', { ...uw, id: u, name: n, phone: null, nickname: null, emergency_phone: null, photo_at: null, careers: [], created_at: at })
  }
  let tn = 0
  const att = (u, jid, n) => rest('attendance', 'POST', { ...wAtt, id: id('eeeeeeee', ++tn), user_id: u, job_id: jid, company_id: C1, work_date: kday(n), clock_in: new Date(`${kday(n)}T09:00:00+09:00`).toISOString(), clock_out: new Date(`${kday(n)}T18:00:00+09:00`).toISOString(), sched_start: '09:00:00', sched_end: '18:00:00', paid: true, note: null, adj_in: null, adj_out: null })
  for (const u of [U1, U2, U3]) await att(u, JP, -10)
  // 지난 공고 지원 기록 (이 회사 근무자 → 서버가 알림 보낼 사람으로 셈)
  const { job: _wj, user: _wu, ...wa } = (await rest(`applications?user_id=eq.${W}&job_id=eq.${J}`))[0]
  let an = 0
  for (const u of [U1, U2, U3]) await rest('applications', 'POST', { ...wa, id: id('11111111', ++an), user_id: u, job_id: JP, company_id: C1, status: 'approved', available_dates: null, held_at: null, decided_at: at, created_at: at, job: { id: JP, title: '지난733 행사' } })
  const two = new Date(`${kday(-2)}T10:00:00+09:00`).toISOString()
  const msg = (mid, u, extra) => rest('messages', 'POST', { id: mid, thread_user_id: u, sender_id: A, from_admin: true, company_id: C1, job_id: JN, body: '📣 새 모집\n새해733 행사', read_at: null, created_at: two, ...extra })
  await msg(MIDS[0], U1) // 전에733: 이 공고 모집 알림 (이틀 전)
  await msg(MIDS[1], U2, { from_admin: false, sender_id: U2 }) // 근무자가 쓴 글 → 안 셈
  await msg(MIDS[2], U2, { body: '내일 일정 확인 부탁드려요' }) // 다른 글 → 안 셈
  await msg(MIDS[3], U3, { job_id: JP }) // 다른 공고 → 안 셈
  await msg(MIDS[4], U3, { job_id: JX, company_id: C2 }) // 다른 회사 → 안 셈

  const b = await chromium.launch()
  const errs = []
  const mk = async (rm = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const open = async (p) => {
    await p.goto(`${D}/admin/jobs/${JN}?tab=apps`, { waitUntil: 'networkidle' })
    const fold = p.locator('details', { has: p.locator('summary', { hasText: '이전 근무자에게 모집 알리기' }) })
    await fold.waitFor({ timeout: 15000 })
    await fold.locator('summary').click()
    await fold.locator('li', { hasText: '전에733' }).waitFor({ timeout: 8000 })
    await p.waitForTimeout(400)
    return fold
  }
  const rowInfo = (fold, name) => fold.locator('li', { hasText: name }).first().evaluate((li) => {
    const bd = li.querySelector('[data-invited]')
    const cb = li.querySelector('input[type=checkbox]')
    const nm = li.querySelector('.truncate')
    return {
      badge: bd ? bd.textContent.trim() : null, v: bd ? bd.getAttribute('data-invited') : null, title: bd ? bd.getAttribute('title') : null,
      anim: bd ? getComputedStyle(bd).animationName : null, cut: bd ? bd.scrollWidth > bd.clientWidth + 1 : null,
      on: cb ? cb.checked : null, h: Math.round(li.getBoundingClientRect().height), nameW: nm ? Math.round(nm.getBoundingClientRect().width) : 0, nameCut: nm ? nm.scrollWidth > nm.clientWidth + 1 : null,
    }
  })
  const uids = (fold) => fold.locator('form input[name=uid]').evaluateAll((els) => els.map((e) => e.value))
  const sendBtn = (fold) => fold.locator('form button[type=submit]').first()

  // ── (1) 이미 알린 사람 표시 · 처음 고를 때 뺌
  {
    const { ctx, p } = await mk()
    const fold = await open(p)
    const r1 = await rowInfo(fold, '전에733'), r2 = await rowInfo(fold, '새로733'), r3 = await rowInfo(fold, '또733')
    ok(`전에733: 이름 아래 '📣 ${md(kday(-2))} 알림'`, r1.badge === `📣 ${md(kday(-2))} 알림` && r1.v === md(kday(-2)), JSON.stringify(r1))
    ok('알림 칩 설명 (title)', r1.title === `이 공고 모집을 ${md(kday(-2))}에 앱으로 알렸어요`, r1.title)
    ok('전에733: 처음엔 체크 안 됨 (두 번 알리지 않게)', r1.on === false)
    ok('새로733·또733: 알림 칩 없음 (근무자 글·다른 글·다른 공고·다른 회사 글은 안 셈) · 체크됨', r2.badge === null && r3.badge === null && r2.on === true && r3.on === true, JSON.stringify([r2, r3]))
    const note = sp(await fold.locator('[data-invited-note]').innerText().catch(() => ''))
    ok("'📣 이 공고를 이미 알린 1명은 빼고 골랐어요'", note === '📣 이 공고를 이미 알린 1명은 빼고 골랐어요', note)
    const ids = await uids(fold)
    ok('보낼 사람에 전에733은 없음 · 새로733·또733은 있음', !ids.includes(U1) && ids.includes(U2) && ids.includes(U3), JSON.stringify(ids.length))
    ok(`버튼 '앱으로 알리기 (${ids.length}명)'`, sp(await sendBtn(fold).innerText()) === `앱으로 알리기 (${ids.length}명)`)
    ok('줄 높이 < 70px (두 줄) · 이름 안 잘림 · 칩 안 잘림', r1.h < 70 && r1.nameCut === false && r1.cut === false, JSON.stringify(r1))
    ok('옆으로 안 밀림 (360px)', await noSide(p))
    if (SHOTS) await fold.screenshot({ path: `${SHOTS}/before.png` }).catch(() => {})
    // 직접 체크하면 다시 고를 수 있음 (보내지는 않음)
    await fold.locator('li', { hasText: '전에733' }).locator('input[type=checkbox]').check()
    ok('전에733을 직접 체크하면 보낼 사람에 들어감', (await uids(fold)).includes(U1))
    await fold.locator('li', { hasText: '전에733' }).locator('input[type=checkbox]').uncheck()

    // ── (2) 앱으로 알리기 → '✓ 방금 알림'
    const before = await uids(fold)
    await sendBtn(fold).click()
    await fold.locator('[data-invited="now"]').first().waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(500)
    const msgOk = sp(await fold.locator('form p').first().innerText().catch(() => ''))
    ok("'n명에게 앱으로 알렸어요' 안내", /^\d+명에게 앱으로 알렸어요/.test(msgOk), msgOk)
    const a2 = await rowInfo(fold, '새로733'), a3 = await rowInfo(fold, '또733'), a1 = await rowInfo(fold, '전에733')
    ok("보낸 사람 줄에 '✓ 방금 알림' (톡 pop)", a2.badge === '✓ 방금 알림' && a3.badge === '✓ 방금 알림' && a2.anim === 'pop', JSON.stringify([a2, a3]))
    ok('보낸 사람은 체크가 풀림 · 보낼 사람 0명', a2.on === false && a3.on === false && (await uids(fold)).length === 0)
    ok(`보낸 사람 수 = 고른 사람 수 (${before.length}명) — 모두 '방금 알림'`, (await fold.locator('[data-invited="now"]').count()) === before.length)
    ok('전에733은 그대로 (보내지 않음 · 예전 칩)', a1.badge === `📣 ${md(kday(-2))} 알림` && a1.on === false, JSON.stringify(a1))
    ok('보낸 뒤에도 이름 안 잘림 · 줄 높이 < 70px', a2.nameCut === false && a2.h < 70, JSON.stringify(a2))
    const note2 = sp(await fold.locator('[data-invited-note]').innerText().catch(() => ''))
    ok('한 줄 안내는 그대로 1명 (방금 보낸 사람은 안 셈)', note2 === '📣 이 공고를 이미 알린 1명은 빼고 골랐어요', note2)
    const m2 = await rest(`messages?thread_user_id=eq.${U2}&job_id=eq.${JN}`)
    ok('새로733 문의에 이 회사·이 공고 📣 새 모집 글이 들어감 (관리자가 보낸 글)', m2.some((m) => m.from_admin === true && m.company_id === C1 && (m.body ?? '').startsWith('📣 새 모집') && m.id !== MIDS[1]), String(m2.length))
    const m1 = await rest(`messages?thread_user_id=eq.${U1}&job_id=eq.${JN}`)
    ok('전에733에게는 다시 안 보냄 (글 1개 그대로)', m1.length === 1, String(m1.length))
    ok('옆으로 안 밀림 (보낸 뒤)', await noSide(p))
    if (SHOTS) await fold.screenshot({ path: `${SHOTS}/sent.png` }).catch(() => {})

    // 다시 열면 '오늘 알림'
    const fold2 = await open(p)
    const b2 = await rowInfo(fold2, '새로733')
    ok("다시 열면 새로733 '📣 오늘 알림' · 체크 안 됨", b2.badge === '📣 오늘 알림' && b2.v === '오늘' && b2.on === false && b2.title === '이 공고 모집을 오늘 앱으로 알렸어요', JSON.stringify(b2))
    const note3 = sp(await fold2.locator('[data-invited-note]').innerText().catch(() => ''))
    ok(`한 줄 안내 '이미 알린 ${before.length + 1}명'`, note3 === `📣 이 공고를 이미 알린 ${before.length + 1}명은 빼고 골랐어요`, note3)
    ok('보낼 사람 0명 (모두 이미 알림)', (await uids(fold2)).length === 0)
    await ctx.close()
  }

  // ── (3) 움직임 줄이기: 다시 골라 보내도 칩은 톡 없이
  {
    const { ctx, p } = await mk(true)
    const fold = await open(p)
    await fold.locator('li', { hasText: '전에733' }).locator('input[type=checkbox]').check()
    ok('움직임 줄이기: 전에733 직접 골라 다시 보내기 (1명)', sp(await sendBtn(fold).innerText()) === '앱으로 알리기 (1명)')
    await sendBtn(fold).click()
    await fold.locator('li', { hasText: '전에733' }).locator('[data-invited="now"]').waitFor({ timeout: 15000 }).catch(() => {})
    const r = await rowInfo(fold, '전에733')
    ok("'✓ 방금 알림' · 움직임 없음 (animation none)", r.badge === '✓ 방금 알림' && r.anim === 'none', JSON.stringify(r))
    const m1 = await rest(`messages?thread_user_id=eq.${U1}&job_id=eq.${JN}`)
    ok('직접 고르면 다시 보낼 수 있음 (글 2개)', m1.length === 2, String(m1.length))
    await ctx.close()
  }

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  await clean()
  console.log(fails === 0 ? 'ALL PASSED' : `${fails} FAILED`)
  process.exit(fails === 0 ? 0 : 1)
})().catch((e) => { console.error(e); process.exit(2) })
