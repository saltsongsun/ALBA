// ✏️ 정기 개선 2027-01-01 07:35 새 파일
// (1) 근무자 대화방: '📣 새 모집' 말풍선 아래 '지원하러 가기 ›' 옆 '이번엔 어려워요' → 누르면 그 회사 문의함에 '🙅 이번엔 어려워요' 글 하나 (회사·공고 맞춤)
//     → 말풍선 아래는 '이번엔 어렵다고 알렸어요 · 그래도 지원 ›' · 두 번 눌러도 한 번만 · 새 알림이 오면 다시 버튼
// (2) 억지로 보내기: 알림 없는 공고 · 이미 지원한 공고 · 다른 회사 공고 → 글 안 남음
// (3) 홈: 답한 공고는 '📣 나에게 온 모집' 칩·줄에서 빠짐
// (4) 관리자 '예전에 일한 사람 알리기': '🙅 오늘 어려움' 칩 + 처음엔 체크 안 됨 + '🙅 이번엔 어렵다고 답한 n명도 뺐어요' · 문의함 '모집 답' · 고마움 답장 제안
// (5) 움직임 줄이기 · 360px 옆으로 안 밀림 · 오류 없음
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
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
// (rest · noSide · sp · A · W · C1 · J · O 는 위 도우미 줄에 이미 있음)
const id = (p, n) => `${p}-0000-4000-8000-${(0x7360000 + n).toString(16).padStart(12, '0')}`
const [U1, U2] = [1, 2].map((n) => id('bbbbbbbb', n))
const [JN, JA, JQ, JX, JP] = [1, 2, 3, 4, 5].map((n) => id('cccccccc', n))
const C2 = id('99999999', 9)
const MIDS = [7360001, 7360002, 7360003, 7360004]
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const NO = '🙅 이번엔 어려워요'
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (화면에 버튼이 없는 대상으로 억지로 보내 보기)
const call = (p, file, name, args) =>
  p.evaluate(
    async ({ id, args }) => {
      const r = await fetch(location.pathname, { method: 'POST', headers: { 'Next-Action': id, Accept: 'text/x-component', 'Content-Type': 'text/plain;charset=UTF-8' }, body: JSON.stringify(args) })
      return { status: r.status }
    },
    { id: idOf(file, name), args },
  )
;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { job: _tj, user: _tu, ...wAtt } = (await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { job: _wj, user: _wu, ...wa } = (await rest(`applications?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { applications: _a, attendance: _t, company: _c, ...jobBase } = j0
  const clean = async () => {
    for (const m of MIDS) await rest(`messages?id=eq.${m}`, 'DELETE')
    for (const u of [U1, U2]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`attendance?user_id=eq.${u}`, 'DELETE'); await rest(`applications?user_id=eq.${u}`, 'DELETE') }
    for (const j of [JN, JA, JQ, JX, JP]) await rest(`jobs?id=eq.${j}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    for (const u of [U1, U2]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '남의736', created_at: '2026-12-01T00:00:00Z' })
  const coName = (co) => (co === C1 ? c1.company_name : '남의736')
  const job = (jid, co, title, n, status) => ({ ...jobBase, id: jid, company_id: co, company: { company_name: coName(co), verified: true }, title, audience: 'worker', start_date: kday(n), end_date: kday(n), start_time: '09:00:00', end_time: '18:00:00', day_times: null, status, headcount: 5, applications: [], attendance: [] })
  await rest('jobs', 'POST', job(JN, C1, '어려움736 행사', 2, 'open'))
  await rest('jobs', 'POST', job(JA, C1, '지원함736 행사', 3, 'open'))
  await rest('jobs', 'POST', job(JQ, C1, '조용736 행사', 4, 'open'))
  await rest('jobs', 'POST', job(JX, C2, '남의736 행사', 2, 'open'))
  await rest('jobs', 'POST', job(JP, C1, '지난736 행사', -10, 'closed'))
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  for (const [u, n] of [[U1, '어려움736'], [U2, '그냥736']]) await rest('users', 'POST', { ...uw, id: u, name: n, phone: null, nickname: null, emergency_phone: null, photo_at: null, careers: [], created_at: at })
  let tn = 0, an = 0
  for (const u of [U1, U2]) {
    await rest('attendance', 'POST', { ...wAtt, id: id('eeeeeeee', ++tn), user_id: u, job_id: JP, company_id: C1, work_date: kday(-10), clock_in: new Date(`${kday(-10)}T09:00:00+09:00`).toISOString(), clock_out: new Date(`${kday(-10)}T18:00:00+09:00`).toISOString(), sched_start: '09:00:00', sched_end: '18:00:00', paid: true, note: null, adj_in: null, adj_out: null })
    await rest('applications', 'POST', { ...wa, id: id('11111111', ++an), user_id: u, job_id: JP, company_id: C1, status: 'approved', available_dates: null, held_at: null, decided_at: at, created_at: at, job: { id: JP, title: '지난736 행사' } })
  }
  await rest('applications', 'POST', { ...wa, id: id('11111111', ++an), user_id: U1, job_id: JA, company_id: C1, status: 'applied', available_dates: null, held_at: null, decided_at: null, created_at: at, job: { id: JA, title: '지원함736 행사' } })
  const two = new Date(Date.now() - 2 * 3600e3).toISOString()
  const body = (title, jid) => `📣 새 모집\n${title}\n일정 · 장소\n시급 10,700원\n지원하기: ${D}/jobs/${jid}`
  const msg = (mid, jid, title, extra) => rest('messages', 'POST', { id: mid, thread_user_id: U1, sender_id: A, from_admin: true, company_id: C1, job_id: jid, body: body(title, jid), read_at: two, created_at: two, job: { id: jid, title }, ...extra })
  await msg(MIDS[0], JN, '어려움736 행사')
  await msg(MIDS[1], JA, '지원함736 행사')
  await msg(MIDS[2], JX, '남의736 행사')
  await rest(`messages?id=eq.${MIDS[2]}`, 'PATCH', { company_id: C1 }) // 엇갈림: 이 회사 글인데 다른 회사 공고 (가짜 데이터로만)
  const nos = async (u, jid) => ((await rest(`messages?thread_user_id=eq.${u}&job_id=eq.${jid}&from_admin=eq.false`)) ?? []).filter((m) => String(m.body).startsWith(NO))

  const b = await chromium.launch()
  const errs = []
  const mk = async (rm = false, who = U1) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: rm ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const ck = [{ name: 'alba_session', value: cookie(who), url: D }]
    if (who === A) ck.push({ name: 'alba_roster', value: roster(A), url: D })
    await ctx.addCookies(ck)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const hideFixed = (p, on) => p.evaluate((v) => { for (const el of document.querySelectorAll('body *')) { const cs = getComputedStyle(el); if (cs.position === 'fixed' || cs.position === 'sticky') { if (v) { el.dataset.shotHide = el.style.visibility; el.style.visibility = 'hidden' } else if ('shotHide' in el.dataset) { el.style.visibility = el.dataset.shotHide; delete el.dataset.shotHide } } } }, on)
  const chipJN = (p) => p.locator(`a[href="/jobs/${JN}"]`).first().locator('[data-card-invited]')
  const openChat = async (p) => {
    await p.goto(`${D}/me/chat?co=${C1}`, { waitUntil: 'networkidle' })
    await p.locator('[data-invite-act]').first().waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(400)
  }
  const liJN = (p) => p.locator('ol li', { hasText: '어려움736 행사' }).filter({ hasText: '📣 새 모집' }).last()

  // ── (1) 근무자 대화방: '지원하러 가기 ›' 옆 '이번엔 어려워요'
  {
    const { ctx, p } = await mk()
    await p.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok("홈: 답하기 전엔 '📣 나에게 온 모집' 칩 있음", (await chipJN(p).count()) === 1)
    await openChat(p)
    const row = liJN(p).locator('[data-invite-row]')
    const info = await row.evaluate((r) => {
      const a = r.querySelector('[data-invite-act="apply"]'), n = r.querySelector('[data-invite-no]'), btn = n && n.closest('button')
      const ra = a.getBoundingClientRect(), rb = btn.getBoundingClientRect()
      return { aT: a.textContent.trim(), aH: a.getAttribute('href'), aAnim: getComputedStyle(a).animationName, nT: n.textContent.trim(), bAnim: getComputedStyle(btn).animationName, bH: Math.round(rb.height), oneLine: Math.abs(ra.top - rb.top) < 6 }
    }).catch((e) => ({ err: String(e) }))
    ok("'지원하러 가기 ›' 그대로 (주소 · 글 · 톡)", info.aT === '지원하러 가기 ›' && info.aH === `/jobs/${JN}#apply` && info.aAnim === 'pop', JSON.stringify(info))
    ok("옆에 '이번엔 어려워요' 버튼 (톡 · 높이 36px · 한 줄)", info.nT === '이번엔 어려워요' && info.bAnim === 'pop' && info.bH >= 34 && info.oneLine === true, JSON.stringify(info))
    ok("버튼은 지원 전 알림에만 (지원함·엇갈림 글엔 없음)", (await p.locator('[data-invite-no]').count()) === 1, String(await p.locator('[data-invite-no]').count()))
    ok('옆으로 안 밀림 (360px)', await noSide(p))
    if (SHOTS) { await hideFixed(p, true); await liJN(p).scrollIntoViewIfNeeded(); await liJN(p).screenshot({ path: `${SHOTS}/chat-row.png` }).catch(() => {}); await hideFixed(p, false) }
    await p.locator('[data-invite-no]').click()
    let got = []
    for (let i = 0; i < 20 && got.length === 0; i++) { await p.waitForTimeout(400); got = await nos(U1, JN) }
    ok("누르면 그 회사 문의함에 '🙅 이번엔 어려워요' 글 하나", got.length === 1 && got[0].company_id === C1 && got[0].sender_id === U1 && got[0].from_admin === false, JSON.stringify(got.map((m) => [m.company_id === C1, m.from_admin])))
    ok("글: '어려움736 행사 이번에는 일하기 어려워요. 다음에 또 알려 주세요.'", got[0] && got[0].body === `${NO}\n어려움736 행사 이번에는 일하기 어려워요. 다음에 또 알려 주세요.`, got[0]?.body)
    // 가짜 DB는 job:jobs(...)·user:users(...) 묶음을 못 채움 → 진짜 DB처럼 묶음만 넣어 줌 (글·회사·시간은 그대로)
    if (got[0]) await rest(`messages?id=eq.${got[0].id}`, 'PATCH', { job: { id: JN, title: '어려움736 행사' }, user: { id: U1, name: '어려움736', phone: null, photo_at: null, member_type: uw.member_type ?? null } })
    await openChat(p)
    const dec = await p.locator('[data-invite-act="declined"]').evaluateAll((els) => els.map((e) => { const u = e.querySelector('[data-invite-undo]'); return { t: e.textContent.replace(/\s+/g, ' ').trim(), anim: getComputedStyle(e).animationName, href: u && u.getAttribute('href'), cut: [...e.querySelectorAll('span')].some((s) => s.scrollWidth > s.clientWidth + 1) } }))
    ok("말풍선 아래 '이번엔 어렵다고 알렸어요 · 그래도 지원 ›' (톡 · 안 잘림)", dec.length === 1 && dec[0].t === '이번엔 어렵다고 알렸어요그래도 지원 ›' && dec[0].anim === 'pop' && dec[0].cut === false, JSON.stringify(dec))
    ok("'그래도 지원 ›' → 그 공고 지원 칸", dec[0] && dec[0].href === `/jobs/${JN}#apply`)
    ok("'이번엔 어려워요' 버튼은 사라짐", (await p.locator('[data-invite-no]').count()) === 0)
    ok("내가 보낸 글도 대화에 보임", (await p.locator('ol li', { hasText: '이번에는 일하기 어려워요' }).count()) >= 1)
    ok('옆으로 안 밀림 (360px)', await noSide(p))
    if (SHOTS) { await hideFixed(p, true); await liJN(p).scrollIntoViewIfNeeded(); await liJN(p).screenshot({ path: `${SHOTS}/chat-declined.png` }).catch(() => {}); await hideFixed(p, false) }

    // ── (2) 억지로 보내기
    await call(p, 'worker', 'declineInvite', [JN])
    ok('다시 불러도 한 번만', (await nos(U1, JN)).length === 1)
    await call(p, 'worker', 'declineInvite', [JQ])
    ok('알림 없는 공고 → 글 안 남음', (await nos(U1, JQ)).length === 0)
    await call(p, 'worker', 'declineInvite', [JA])
    ok('이미 지원한 공고 → 글 안 남음', (await nos(U1, JA)).length === 0)
    await call(p, 'worker', 'declineInvite', [JX])
    ok('다른 회사 공고 (회사 안 맞는 알림) → 글 안 남음', (await nos(U1, JX)).length === 0)
    await call(p, 'worker', 'declineInvite', ['not-a-uuid'])
    ok('이상한 값 → 아무 일 없음', ((await rest(`messages?thread_user_id=eq.${U1}&from_admin=eq.false`)) ?? []).filter((m) => String(m.body).startsWith(NO)).length === 1)

    // ── (3) 홈: 답한 공고는 '나에게 온 모집'에서 빠짐
    await p.goto(`${D}/`, { waitUntil: 'networkidle' })
    ok("홈: 답한 뒤엔 칩 없음 · '나에게 온 모집' 줄 없음", (await chipJN(p).count()) === 0 && (await p.locator('[data-invited-row]').count()) === 0)
    await ctx.close()
  }
  {
    const { ctx, p } = await mk(false, U2)
    await p.goto(`${D}/me/chat?co=${C1}`, { waitUntil: 'networkidle' })
    await call(p, 'worker', 'declineInvite', [JN])
    ok('알림 못 받은 다른 사람 → 글 안 남음', (await nos(U2, JN)).length === 0)
    await ctx.close()
  }
  {
    const { ctx, p } = await mk(true)
    await openChat(p)
    // 체크 선은 전체 규칙(움직임 줄이기 → 모든 움직임 0.01ms)으로 바로 그려진 채 보임
    const a = await p.locator('[data-invite-act="declined"]').first().evaluate((e) => { const ps = getComputedStyle(e.querySelector('path')); return { box: getComputedStyle(e).animationName, dur: parseFloat(ps.animationDuration) } }).catch(() => ({ box: '?', dur: 1 }))
    ok('움직임 줄이기: 톡 없음 · 체크는 바로 그려짐', a.box === 'none' && a.dur < 0.001, JSON.stringify(a))
    await ctx.close()
  }

  // ── (4) 관리자: 예전에 일한 사람 알리기 · 문의함 · 답장 제안
  {
    const { ctx, p } = await mk(false, A)
    await p.goto(`${D}/admin/jobs/${JN}?tab=apps`, { waitUntil: 'networkidle' })
    const fold = p.locator('details', { has: p.locator('summary', { hasText: '이전 근무자에게 모집 알리기' }) })
    await fold.waitFor({ timeout: 15000 }).catch(() => {})
    await fold.locator('summary').click().catch(() => {})
    await fold.locator('li', { hasText: '어려움736' }).waitFor({ timeout: 8000 }).catch(() => {})
    await p.waitForTimeout(400)
    const rowOf = (name) => fold.locator('li', { hasText: name }).first().evaluate((li) => { const d = li.querySelector('[data-declined]'), cb = li.querySelector('input[type=checkbox]'); return { t: d ? d.textContent.trim() : null, v: d ? d.getAttribute('data-declined') : null, title: d ? d.getAttribute('title') : null, anim: d ? getComputedStyle(d).animationName : null, cut: d ? d.scrollWidth > d.clientWidth + 1 : null, on: cb ? cb.checked : null } }).catch((e) => ({ err: String(e) }))
    const r1 = await rowOf('어려움736'), r2 = await rowOf('그냥736')
    ok("어려움736: '🙅 오늘 어려움' 칩 (톡 · 안 잘림)", r1.t === '🙅 오늘 어려움' && r1.v === '오늘' && r1.anim === 'pop' && r1.cut === false, JSON.stringify(r1))
    ok('칩 설명 (title)', r1.title === "이 공고 모집 알림에 오늘 '이번엔 어려워요'라고 답했어요", r1.title)
    ok('어려움736: 처음엔 체크 안 됨 · 그냥736: 체크됨 · 칩 없음', r1.on === false && r2.on === true && r2.t === null, JSON.stringify([r1.on, r2]))
    const note = sp(await fold.locator('[data-declined-note]').innerText().catch(() => ''))
    ok("'🙅 이번엔 어렵다고 답한 1명도 뺐어요'", note === '🙅 이번엔 어렵다고 답한 1명도 뺐어요', note)
    const ids = await fold.locator('form input[name=uid]').evaluateAll((els) => els.map((e) => e.value))
    ok('보낼 사람에 어려움736 없음 · 그냥736 있음', !ids.includes(U1) && ids.includes(U2))
    ok('옆으로 안 밀림 (360px)', await noSide(p))
    if (SHOTS) await fold.locator('li', { hasText: '어려움736' }).first().screenshot({ path: `${SHOTS}/admin-row.png` }).catch(() => {})
    await p.goto(`${D}/admin/chat`, { waitUntil: 'networkidle' })
    const inbox = sp(await p.locator(`a[href*="/admin/chat/${U1}"]`).first().textContent().catch(() => ''))
    ok("문의함 목록: '모집 답' 표시", /모집 답/.test(inbox), inbox.slice(0, 80))
    await p.goto(`${D}/admin/chat/${U1}`, { waitUntil: 'networkidle' })
    ok("답장 제안 '알려 줘서 고마워요. 다음 모집 때 또 알려 드릴게요!'", (await p.locator('button', { hasText: '알려 줘서 고마워요. 다음 모집 때 또 알려 드릴게요!' }).count()) >= 1)
    ok('옆으로 안 밀림 (360px)', await noSide(p))

    // ── (5) 새로 알리면 다시 고를 수 있음
    const later = new Date(Date.now() + 3000).toISOString()
    await msg(MIDS[3], JN, '어려움736 행사', { created_at: later, read_at: null })
    await p.goto(`${D}/admin/jobs/${JN}?tab=apps`, { waitUntil: 'networkidle' })
    await fold.waitFor({ timeout: 15000 }).catch(() => {})
    await fold.locator('summary').click().catch(() => {})
    await fold.locator('li', { hasText: '어려움736' }).waitFor({ timeout: 8000 }).catch(() => {})
    const r3 = await rowOf('어려움736')
    ok("새로 알린 뒤엔 '어려움' 칩 없음 (그 뒤 알림 기준)", r3.t === null, JSON.stringify(r3))
    await ctx.close()
  }
  {
    const { ctx, p } = await mk()
    await openChat(p)
    const nNo = await p.locator('[data-invite-no]').count(), nDec = await p.locator('[data-invite-act="declined"]').count()
    // 같은 공고 알림 말풍선 2개 → 둘 다 '지원하러 가기 ›' 줄 (예전 버튼 규칙 그대로)
    ok("새 알림이 오면 근무자 쪽도 다시 '이번엔 어려워요' 버튼", nNo === 2 && nDec === 0, JSON.stringify([nNo, nDec]))
    await ctx.close()
  }

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  await clean()
  console.log(fails ? `FAILED ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch(async (e) => { console.error(e); process.exit(1) })
