// ✏️ 정기 개선 2027-01-01 06:35 새 파일
// (1) 공고 지원자 탭 '📣 이전 근무자에게 모집 알리기': 같은 시간에 이미 '확정'된 사람은 줄 아래에 한 줄
//     이 회사 '⛔ 같은 시간 확정 · 날짜 시간 · 공고' (빨강) / 내 다른 회사 '⚠ 둘째735 확정과 겹침 · 날짜 시간' (주황 · 공고 제목 없음)
//     / 일부 날만 겹치면 '⚠ 일부 날 …' (주황 · 체크 그대로) · 남은 날이 모두 겹치면 처음엔 체크 뺌 + '⛔ 같은 시간에 이미 확정된 n명도 뺐어요'
// (2) 취소된 공고·지원만 한 것·남의 회사(내가 안 맡은 곳)는 안 셈 · 이 회사만 맡은 관리자에겐 다른 회사 줄 없음 · 직접 체크하면 보낼 수 있음
// (3) 고른 줄 옅은 파란 바탕 · '앱으로 알리기 (n명)' 숫자 톡 (처음엔 안 함) · 움직임 줄이기 · 360px 한 줄 · 오류 없음
const { chromium, devices } = require('playwright')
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
// (cookie · roster · rest · noSide · sp · A · W · C1 · J 는 위 도우미 줄에 이미 있음)
const id = (p, n) => `${p}-0000-4000-8000-${(0x7350000 + n).toString(16).padStart(12, '0')}`
const [U1, U2, U3, U4, U5, NA, KA] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('bbbbbbbb', n))
const [JN, JP, JB, JB2, JS, JC, JX, JA] = [1, 2, 3, 4, 5, 6, 7, 8].map((n) => id('cccccccc', n))
const [C2, C3] = [9, 10].map((n) => id('99999999', n))
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const WK = ['일', '월', '화', '수', '목', '금', '토']
const fmt = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}(${WK[new Date(`${d}T00:00:00Z`).getUTCDay()]})`
;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { job: _tj, user: _tu, ...wAtt } = (await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { job: _wj, user: _wu, ...wa } = (await rest(`applications?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { applications: _a, attendance: _t, company: _c, ...jobBase } = j0
  const users = [U1, U2, U3, U4, U5]
  const clean = async () => {
    await rest(`messages?job_id=eq.${JN}`, 'DELETE')
    for (const u of users) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`attendance?user_id=eq.${u}`, 'DELETE'); await rest(`applications?user_id=eq.${u}`, 'DELETE') }
    for (const j of [JN, JP, JB, JB2, JS, JC, JX, JA]) await rest(`jobs?id=eq.${j}`, 'DELETE')
    for (const u of [NA, KA]) await rest(`company_members?user_id=eq.${u}`, 'DELETE')
    for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE')
    for (const u of [...users, NA, KA]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째735', join_code: 'ZZZZ7351', seal_image: null, business_no: null, created_at: '2026-12-01T00:00:00Z' })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의735', join_code: 'ZZZZ7352', seal_image: null, business_no: null, created_at: '2026-12-01T00:00:00Z' })
  // NA: 이 회사(C1)와 둘째735(C2)를 함께 맡은 관리자 · 남의735는 안 맡음
  await rest('users', 'POST', { ...ua, id: NA, name: '두회사735', phone: null, is_super: false })
  for (const co of [C1, C2]) await rest('company_members', 'POST', { company_id: co, user_id: NA, role: 'admin', created_at: at })
  // KA: 이 회사(C1)만 맡은 관리자
  await rest('users', 'POST', { ...ua, id: KA, name: '한회사735', phone: null, is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: KA, role: 'admin', created_at: at })
  const coName = (co) => (co === C1 ? c1.company_name : co === C2 ? '주식회사 둘째735' : '남의735')
  const jrow = (jid, co, title, s, e, st, et, status) => ({ id: jid, title, company_id: co, status, start_date: s, end_date: e, start_time: st, end_time: et, day_times: null, conditions: [] })
  const job = (jid, co, title, s, e, st, et, status) => ({ ...jobBase, ...jrow(jid, co, title, s, e, st, et, status), company: { company_name: coName(co) }, hourly_wage: 11000, applications: [], attendance: [] })
  const J2 = kday(2), J3 = kday(3)
  const jobs = [
    [JN, C1, '새해735 행사', J2, J3, '09:00:00', '18:00:00', 'open'], // 알릴 공고 (이틀)
    [JP, C1, '지난735 행사', kday(-10), kday(-9), '09:00:00', '18:00:00', 'closed'], // 함께 일했던 공고
    [JB, C1, '확정735 행사', J2, J3, '10:00:00', '14:00:00', 'open'], // U1 확정 → 이틀 다 겹침
    [JB2, C1, '일부확정735', J2, J2, '12:00:00', '15:00:00', 'open'], // U2 확정 → 첫날만 겹침
    [JS, C2, '둘째 확정735', J2, J3, '08:00:00', '10:00:00', 'open'], // U3 확정 (내 다른 회사) → 이틀 다 겹침
    [JC, C1, '취소된735', J2, J3, '09:00:00', '18:00:00', 'cancelled'], // U5 확정이지만 공고 취소 → 안 셈
    [JA, C1, '지원만735', J2, J3, '09:00:00', '18:00:00', 'open'], // U5 지원만 → 안 셈
    [JX, C3, '남의 확정735', J2, J3, '09:00:00', '18:00:00', 'open'], // U4 확정 (내가 안 맡은 회사) → 안 셈
  ]
  for (const j of jobs) await rest('jobs', 'POST', job(...j))
  const jobOf = Object.fromEntries(jobs.map((j) => [j[0], jrow(...j)]))
  for (const [u, n] of [[U1, '바쁨735'], [U2, '일부735'], [U3, '둘째쪽735'], [U4, '남의쪽735'], [U5, '취소쪽735']]) {
    await rest('users', 'POST', { ...uw, id: u, name: n, phone: null, nickname: null, emergency_phone: null, photo_at: null, careers: [], created_at: at })
  }
  let tn = 0, an = 0
  for (const u of users) {
    await rest('attendance', 'POST', { ...wAtt, id: id('eeeeeeee', ++tn), user_id: u, job_id: JP, company_id: C1, work_date: kday(-10), clock_in: new Date(`${kday(-10)}T09:00:00+09:00`).toISOString(), clock_out: new Date(`${kday(-10)}T18:00:00+09:00`).toISOString(), sched_start: '09:00:00', sched_end: '18:00:00', paid: true, note: null, adj_in: null, adj_out: null })
  }
  const app = (u, jid, status) => rest('applications', 'POST', { ...wa, id: id('11111111', ++an), user_id: u, job_id: jid, company_id: jobOf[jid].company_id, status, available_dates: null, held_at: null, decided_at: at, created_at: at, job: jobOf[jid] })
  for (const u of users) await app(u, JP, 'approved') // 이 회사 근무자 (서버가 알림 보낼 사람으로 셈)
  await app(U1, JB, 'approved')
  await app(U2, JB2, 'approved')
  await app(U3, JS, 'approved')
  await app(U4, JX, 'approved')
  await app(U5, JC, 'approved')
  await app(U5, JA, 'applied')

  const b = await chromium.launch()
  const errs = []
  const mk = async (who, rm = false) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }, { name: 'hw_company', value: C1, url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const open = async (p) => {
    await p.goto(`${D}/admin/jobs/${JN}?tab=apps`, { waitUntil: 'networkidle' })
    const fold = p.locator('details', { has: p.locator('summary', { hasText: '이전 근무자에게 모집 알리기' }) })
    await fold.waitFor({ timeout: 15000 })
    await fold.locator('summary').click()
    await fold.locator('li', { hasText: '바쁨735' }).waitFor({ timeout: 8000 })
    await p.waitForTimeout(450)
    return fold
  }
  const rowInfo = (fold, name) => fold.locator('li', { hasText: name }).first().evaluate((li) => {
    const bz = li.querySelector('[data-busy]')
    const cb = li.querySelector('input[type=checkbox]')
    const nm = li.querySelector('.truncate')
    const lr = li.getBoundingClientRect()
    const r = bz ? bz.getBoundingClientRect() : null
    return {
      text: bz ? bz.textContent.replace(/\s+/g, ' ').trim() : null, kind: bz ? bz.getAttribute('data-busy') : null, co: bz ? bz.hasAttribute('data-busy-co') : null,
      title: bz ? bz.getAttribute('title') : null, color: bz ? (bz.className.match(/text-(rose|amber)-\d+/) || [''])[0] : null, anim: bz ? getComputedStyle(bz).animationName : null,
      lineH: r ? Math.round(r.height) : 0, inRow: r ? r.right <= lr.right + 1 && r.left >= lr.left : null, leftAlign: r && nm ? Math.abs(r.left + parseFloat(getComputedStyle(bz).paddingLeft) - nm.getBoundingClientRect().left) <= 2 : null,
      on: cb ? cb.checked : null, bg: getComputedStyle(li).backgroundColor, h: Math.round(lr.height), nameCut: nm ? nm.scrollWidth > nm.clientWidth + 1 : null,
    }
  })
  const uids = (fold) => fold.locator('form input[name=uid]').evaluateAll((els) => els.map((e) => e.value))
  const sendBtn = (fold) => fold.locator('form button[type=submit]').first()
  const rose = (c) => c === 'text-rose-600' // 빨강
  const amber = (c) => c === 'text-amber-700' // 주황

  // ── (1) 두 회사를 맡은 관리자 NA (이 회사 C1에서)
  {
    const { ctx, p } = await mk(NA)
    const fold = await open(p)
    const r1 = await rowInfo(fold, '바쁨735'), r2 = await rowInfo(fold, '일부735'), r3 = await rowInfo(fold, '둘째쪽735'), r4 = await rowInfo(fold, '남의쪽735'), r5 = await rowInfo(fold, '취소쪽735')
    ok(`바쁨735: '⛔ 같은 시간 확정 · ${fmt(J2)} 10:00~14:00 · 확정735 행사' (이 회사 · 가장 이른 겹침)`, r1.text === `⛔ 같은 시간 확정 · ${fmt(J2)} 10:00~14:00 · 확정735 행사` && r1.kind === 'all' && r1.co === false, JSON.stringify(r1))
    ok('바쁨735: 빨간 글 · 처음엔 체크 안 됨 · 설명에 이유', rose(r1.color) && r1.on === false && (r1.title ?? '').includes('처음엔 체크를 뺐어요'), JSON.stringify([r1.color, r1.on, r1.title]))
    ok(`일부735: '⚠ 일부 날 같은 시간 확정 · ${fmt(J2)} 12:00~15:00 · 일부확정735' · 주황 · 체크 그대로`, r2.text === `⚠ 일부 날 같은 시간 확정 · ${fmt(J2)} 12:00~15:00 · 일부확정735` && r2.kind === 'some' && amber(r2.color) && r2.on === true, JSON.stringify(r2))
    ok(`둘째쪽735: '⚠ 둘째735 확정과 겹침 · ${fmt(J2)} 08:00~10:00' (짧은 이름 · 공고 제목 없음) · 주황 · 체크 안 됨`, r3.text === `⚠ 둘째735 확정과 겹침 · ${fmt(J2)} 08:00~10:00` && r3.kind === 'all' && r3.co === true && amber(r3.color) && r3.on === false, JSON.stringify(r3))
    ok('남의쪽735 (내가 안 맡은 회사)·취소쪽735 (취소 공고·지원만): 줄 없음 · 체크됨', r4.text === null && r5.text === null && r4.on === true && r5.on === true, JSON.stringify([r4, r5]))
    const note = sp(await fold.locator('[data-busy-note]').innerText().catch(() => ''))
    ok("'⛔ 같은 시간에 이미 확정된 2명도 뺐어요'", note === '⛔ 같은 시간에 이미 확정된 2명도 뺐어요', note)
    ok('이미 알린 사람 줄은 없음 (안 알렸으니)', (await fold.locator('[data-invited-note]').count()) === 0)
    const ids = await uids(fold)
    ok(`버튼 글 '앱으로 알리기 (${ids.length}명)' 그대로 (숫자 칸이 글자를 띄우지 않음)`, sp(await sendBtn(fold).innerText()) === `앱으로 알리기 (${ids.length}명)`)
    ok('보낼 사람: 바쁨735·둘째쪽735 빼고 일부735·남의쪽735·취소쪽735 포함', !ids.includes(U1) && !ids.includes(U3) && ids.includes(U2) && ids.includes(U4) && ids.includes(U5), String(ids.length))
    ok('겹침 줄: 한 줄 (글 16px + 아래 여백 8px ≤ 26px) · 줄 안 · 이름 칸과 왼쪽 맞춤 · 톡 pop', [r1, r2, r3].every((r) => r.lineH > 0 && r.lineH <= 26 && r.inRow && r.leftAlign) && r1.anim === 'pop', JSON.stringify([r1, r2, r3].map((r) => [r.lineH, r.inRow, r.leftAlign, r.anim])))
    ok('겹침 줄 있어도 줄 높이 < 90px · 이름 안 잘림', [r1, r2, r3].every((r) => r.h < 90 && r.nameCut === false), JSON.stringify([r1.h, r2.h, r3.h]))
    ok('고른 줄 옅은 바탕 · 안 고른 줄은 투명', r2.bg !== 'rgba(0, 0, 0, 0)' && r1.bg === 'rgba(0, 0, 0, 0)', JSON.stringify([r1.bg, r2.bg]))
    ok('처음엔 숫자 톡 없음', (await fold.locator('[data-count-pop]').count()) === 0)
    ok('옆으로 안 밀림 (360px)', await noSide(p))
    const html = await p.content()
    ok("다른 회사 공고 제목 '둘째 확정735'·남의 회사 이름/제목은 화면에 안 넘어감", !html.includes('둘째 확정735') && !html.includes('남의 확정735') && !html.includes('남의735'))
    if (SHOTS) await fold.screenshot({ path: `${SHOTS}/busy.png` }).catch(() => {})
    // 직접 체크 → 보낼 사람에 들어감 · 숫자 톡 · 바탕 바뀜
    const n0 = ids.length
    await fold.locator('li', { hasText: '바쁨735' }).locator('input[type=checkbox]').check()
    await p.waitForTimeout(80)
    const pop = await fold.locator('[data-count-pop]').evaluate((e) => getComputedStyle(e).animationName).catch(() => null)
    const btnT = sp(await sendBtn(fold).innerText()), ids2 = await uids(fold)
    ok(`바쁨735 직접 체크 → 보낼 사람에 들어감 · '앱으로 알리기 (${n0 + 1}명)' (글 그대로) · 숫자 톡 pop`, ids2.includes(U1) && btnT === `앱으로 알리기 (${n0 + 1}명)` && pop === 'pop', JSON.stringify([btnT, ids2.length, pop]))
    const r1b = await rowInfo(fold, '바쁨735')
    ok('체크하면 그 줄 바탕이 옅은 파랑으로 · 겹침 줄은 그대로', r1b.bg !== 'rgba(0, 0, 0, 0)' && r1b.text === r1.text, r1b.bg)
    // 보내기 (서버 규칙 그대로: 겹쳐도 직접 고르면 보냄)
    await sendBtn(fold).click()
    await fold.locator('li', { hasText: '바쁨735' }).locator('[data-invited="now"]').waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(400)
    const m1 = await rest(`messages?thread_user_id=eq.${U1}&job_id=eq.${JN}`)
    ok('바쁨735에게도 보내짐 (보내는 규칙 그대로) · 방금 알림', m1.some((m) => m.from_admin === true && (m.body ?? '').startsWith('📣 새 모집')) && (await fold.locator('li', { hasText: '바쁨735' }).locator('[data-invited="now"]').count()) === 1, String(m1.length))
    const m3 = await rest(`messages?thread_user_id=eq.${U3}&job_id=eq.${JN}`)
    ok('둘째쪽735 (안 고름)에게는 안 보냄', m3.length === 0, String(m3.length))
    ok('옆으로 안 밀림 (보낸 뒤)', await noSide(p))
    await ctx.close()
  }

  // ── (2) 이 회사만 맡은 관리자 KA: 다른 회사 확정 줄 없음 (이 회사 확정은 보임)
  {
    const { ctx, p } = await mk(KA)
    const fold = await open(p)
    const r1 = await rowInfo(fold, '바쁨735'), r3 = await rowInfo(fold, '둘째쪽735')
    ok("KA: 바쁨735는 '📣 오늘 알림'이 붙어 겹침 줄과 함께 보임", r1.text === `⛔ 같은 시간 확정 · ${fmt(J2)} 10:00~14:00 · 확정735 행사` && (await fold.locator('li', { hasText: '바쁨735' }).locator('[data-invited="오늘"]').count()) === 1, JSON.stringify(r1))
    ok('KA: 둘째쪽735 줄 없음 · 체크됨 (A는 둘째735를 안 맡음)', r3.text === null && r3.on === true, JSON.stringify(r3))
    const html = await p.content()
    ok("KA: 화면에 '둘째735' 없음", !html.includes('둘째735'))
    const note = sp(await fold.locator('[data-busy-note]').innerText().catch(() => ''))
    ok('KA: 뺀 사람 안내 없음 (바쁨735는 이미 알린 사람으로 셈)', note === '', note)
    await ctx.close()
  }

  // ── (3) 움직임 줄이기
  {
    const { ctx, p } = await mk(NA, true)
    const fold = await open(p)
    const r2 = await rowInfo(fold, '일부735')
    ok('움직임 줄이기: 겹침 줄 움직임 없음', r2.text !== null && r2.anim === 'none', JSON.stringify(r2))
    await fold.locator('li', { hasText: '둘째쪽735' }).locator('input[type=checkbox]').check()
    await p.waitForTimeout(80)
    const pop = await fold.locator('[data-count-pop]').evaluate((e) => getComputedStyle(e).animationName).catch(() => null)
    ok('움직임 줄이기: 숫자 톡 없음', pop === 'none', String(pop))
    await ctx.close()
  }

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  await clean()
  console.log(fails === 0 ? 'ALL PASSED' : `${fails} FAILED`)
  process.exit(fails === 0 ? 0 : 1)
})().catch((e) => { console.error(e); process.exit(2) })
