// ✏️ 정기 개선 2027-01-01 08:35 새 파일
// (1) 출석 체크 탭 '귀가 조치' 칸: 누르기 전에 이 회사 성실 점수 '92 → 82점' + 막대 (남는 점수 · 빠지는 −10점 칸) + '귀가 조치 1번에 −10점이에요'
// (2) 다른 회사 기록(귀가 조치 · 노쇼)은 섞이지 않음 · 기록 3번 전이면 '귀가 조치는 성실 점수에 −10점으로 남아요' 한 줄만
// (3) '🤒 먼저 귀가로 · 점수 그대로 ›' → 같은 사람 '먼저 귀가' 칸이 열리고 귀가 조치 칸은 닫힘 · 그 칸 제목에 초점
// (4) 귀가 조치 버튼·사유·확인 버튼은 그대로 · 움직임 줄이기면 막대 움직임 없음 · 360px 옆으로 안 밀림 · 오류 없음
const { chromium } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
const fails = []
const ok = (name, cond, extra) => { console.log(`${cond ? '✅' : '❌'} ${name}${cond || extra === undefined ? '' : ` — ${extra}`}`); if (!cond) fails.push(name) }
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
const id = (p, n) => `${p}-0000-4000-8000-${(0x7370000 + n).toString(16).padStart(12, '0')}`
const [U1, U2] = [1, 2].map((n) => id('bbbbbbbb', n))
const [JP, JT, JX] = [1, 2, 3].map((n) => id('cccccccc', n))
const C2 = id('99999999', 9)
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const at = (d, hm) => new Date(`${d}T${hm}:00+09:00`).toISOString()
const DISMISS_NOTE = '귀가 조치' // src/lib/signals.ts 와 같은 글
;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { job: _tj, user: _tu, ...wAtt } = (await rest(`attendance?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { job: _wj, user: _wu, ...wa } = (await rest(`applications?user_id=eq.${W}&job_id=eq.${J}`))[0]
  const { applications: _a, attendance: _t, company: _c, ...jobBase } = j0
  const clean = async () => {
    for (const u of [U1, U2]) { await rest(`attendance?user_id=eq.${u}`, 'DELETE'); await rest(`applications?user_id=eq.${u}`, 'DELETE'); await rest(`messages?thread_user_id=eq.${u}`, 'DELETE') }
    for (const j of [JP, JT, JX]) await rest(`jobs?id=eq.${j}`, 'DELETE')
    await rest(`companies?id=eq.${C2}`, 'DELETE')
    for (const u of [U1, U2]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  await clean()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '남의737', created_at: '2026-12-01T00:00:00Z' })
  const coName = (co) => (co === C1 ? c1.company_name : '남의737')
  const ST = '00:10', EN = '23:50'
  const job = (jid, co, title, s, e, status) => ({ ...jobBase, id: jid, company_id: co, company: { company_name: coName(co), verified: true }, title, audience: 'worker', start_date: s, end_date: e, start_time: `${ST}:00`, end_time: `${EN}:00`, day_times: null, status, headcount: 5, applications: [], attendance: [] })
  await rest('jobs', 'POST', job(JP, C1, '지난737 행사', kday(-10), kday(-7), 'closed'))
  await rest('jobs', 'POST', job(JT, C1, '오늘737 행사', kday(0), kday(0), 'open'))
  await rest('jobs', 'POST', job(JX, C2, '남의737 행사', kday(-5), kday(-4), 'closed'))
  const made = new Date(Date.now() - 864e5 * 30).toISOString()
  for (const [u, n] of [[U1, '점수737'], [U2, '새내기737']]) await rest('users', 'POST', { ...uw, id: u, name: n, phone: null, nickname: null, emergency_phone: null, photo_at: null, careers: [], created_at: made })
  let tn = 0, an = 0
  const uEmb = (u) => ({ id: u, name: u === U1 ? '점수737' : '새내기737', phone: null, birth_date: uw.birth_date ?? null, bank_name: null, bank_account_enc: null, account_holder: null, bank_changed_at: null, photo_at: null, careers: [], emergency_phone: null, address: uw.address ?? null, member_type: uw.member_type ?? null, specialty: null }) // 가짜 DB는 user:users(...) 묶음을 못 채움 → 진짜 DB처럼 넣어 줌
  const jEmb = { start_time: `${ST}:00`, day_times: null }
  const att = (u, jid, co, d, inHm, outHm, note = null) =>
    rest('attendance', 'POST', { ...wAtt, id: id('eeeeeeee', ++tn), user_id: u, job_id: jid, company_id: co, work_date: d, clock_in: at(d, inHm), clock_out: outHm ? at(d, outHm) : null, sched_start: `${ST}:00`, sched_end: `${EN}:00`, adj_in: null, adj_out: null, paid: false, note, job: jEmb, user: uEmb(u) })
  const app = (u, jid, co, s, e) =>
    rest('applications', 'POST', { ...wa, id: id('11111111', ++an), user_id: u, job_id: jid, company_id: co, status: 'approved', available_dates: null, held_at: null, decided_at: made, created_at: made, job: { start_date: s, end_date: e }, user: uEmb(u) })
  // 이 회사: 지난 4일 근무 (1번 지각) + 오늘 제시간 출근 → 5일 · 지각 1 → 92점
  await app(U1, JP, C1, kday(-10), kday(-7))
  for (const n of [-10, -9, -8, -7]) await att(U1, JP, C1, kday(n), n === -9 ? '00:40' : ST, '12:00')
  await app(U1, JT, C1, kday(0), kday(0))
  await att(U1, JT, C1, kday(0), ST, null)
  // 새내기: 오늘만
  await app(U2, JT, C1, kday(0), kday(0))
  await att(U2, JT, C1, kday(0), '00:12', null)
  // 다른 회사: 귀가 조치 1번 + 노쇼 1번 (섞이면 점수가 달라짐)
  await app(U1, JX, C2, kday(-5), kday(-4))
  await att(U1, JX, C2, kday(-5), ST, '09:00', `${DISMISS_NOTE}(근무 태만)`)
  await app(U2, JX, C2, kday(-5), kday(-4))
  await att(U2, JX, C2, kday(-4), ST, '12:00')

  const b = await chromium.launch()
  const errs = []
  const mk = async (opt = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, ...opt })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: D }, { name: 'alba_roster', value: roster(A), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return { ctx, p }
  }
  const URL_ = `${D}/admin/jobs/${JT}?tab=att&date=${kday(0)}`
  const card = (p, u) => p.locator(`[id="att-${u}"]`)
  const openDismiss = async (p, u) => {
    await card(p, u).locator('summary[data-att-dismiss]').click()
    await p.waitForTimeout(450)
  }

  // ── (1)(2) 점수 미리보기
  {
    const { ctx, p } = await mk()
    await p.goto(URL_, { waitUntil: 'networkidle' })
    ok('두 사람 카드가 보임', (await card(p, U1).count()) === 1 && (await card(p, U2).count()) === 1)
    const closed = await card(p, U1).locator('[data-att-dismiss-score]').isVisible().catch(() => false)
    ok('접혀 있을 땐 점수 상자 안 보임', closed === false)
    await openDismiss(p, U1)
    const s1 = await card(p, U1).locator('[data-att-dismiss-score]').evaluate((e) => {
      const t = e.querySelector('[data-att-dismiss-score-text]'), m = e.querySelector('[data-att-dismiss-meter]'), drop = e.querySelector('[data-att-dismiss-drop]')
      const bar = m && m.firstElementChild
      const r = e.getBoundingClientRect(), tr = t && t.getBoundingClientRect()
      return { v: e.dataset.attDismissScore, t: t && t.textContent.replace(/\s+/g, ''), all: e.innerText.replace(/\s+/g, ' ').trim(), barW: bar && bar.style.width, barAnim: bar && getComputedStyle(bar).animationName, dropL: drop && drop.style.left, dropW: drop && drop.style.width, dropAnim: drop && getComputedStyle(drop).animationName, textOne: tr ? tr.height < 26 : false, inBox: tr ? tr.right <= r.right + 1 : false, after: t && t.lastElementChild.className }
    }).catch((e) => ({ err: String(e) }))
    ok("이 회사 기록만으로 '92 → 82점'", s1.v === '92>82' && s1.t === '92→82점', JSON.stringify(s1))
    ok("다른 회사 귀가 조치·노쇼는 안 섞임 (섞이면 72·81 등)", s1.v === '92>82')
    ok('남는 점수 막대 82% (자라남) + 빠지는 칸 82~92% (톡)', s1.barW === '82%' && s1.barAnim === 'grow' && s1.dropL === '82%' && s1.dropW === '10%' && s1.dropAnim === 'pop', JSON.stringify(s1))
    ok("'성실 점수 · 이 회사' + '귀가 조치 1번에 −10점이에요'", /성실 점수 · 이 회사/.test(s1.all) && /귀가 조치 1번에 −10점이에요/.test(s1.all), s1.all)
    ok('점수 줄 한 줄 · 상자 안', s1.textOne === true && s1.inBox === true, JSON.stringify(s1))
    ok('82점은 보통 색 (85점 아래 · 근무자·관리자 화면과 같은 색)', /text-amber-700/.test(s1.after || ''), s1.after)
    // 기존 칸 그대로
    const keep = await card(p, U1).locator('details[data-att-dismiss-fold]').evaluate((d) => ({
      title: d.querySelector('[data-att-act-title]')?.textContent.trim(),
      order: [...d.children].map((c) => c.tagName + (c.dataset.attDismissScore ? ':score' : '')).slice(0, 4).join(','),
      reasons: d.querySelectorAll('input[name="reason"]').length,
      form: !!d.querySelector('form'),
    }))
    ok("제목 '귀가 조치 (불성실 근무)' 바로 아래 · 사유 칩·확인 칸 그대로", keep.title === '귀가 조치 (불성실 근무)' && keep.order === 'SUMMARY,P,DIV:score,FORM' && keep.reasons === 7 && keep.form, JSON.stringify(keep))
    ok('옆으로 안 밀림 (360px)', await noSide(p))
    // 새내기
    await openDismiss(p, U2)
    const s2 = await card(p, U2).locator('[data-att-dismiss-score]').evaluate((e) => ({ v: e.dataset.attDismissScore, t: e.innerText.replace(/\s+/g, ' ').trim(), meter: !!e.querySelector('[data-att-dismiss-meter]') }))
    ok("기록 3번 전: '귀가 조치는 성실 점수에 −10점으로 남아요' 한 줄 (막대 없음)", s2.v === 'none' && /귀가 조치는 성실 점수에 −10점으로 남아요/.test(s2.t) && !s2.meter, JSON.stringify(s2))
    ok('옆으로 안 밀림 (360px · 두 칸 열림)', await noSide(p))
    if (SHOTS) {
      await card(p, U2).locator('summary[data-att-dismiss]').click(); await p.waitForTimeout(350)
      const box = card(p, U1).locator('details[data-att-dismiss-fold]')
      await box.evaluate((e) => e.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await p.waitForTimeout(600)
      await box.screenshot({ path: `${SHOTS}/dismiss-score.png` }).catch(() => {})
    }
    await ctx.close()
  }

  // ── (3) '먼저 귀가로' 바로 가기
  {
    const { ctx, p } = await mk()
    await p.goto(URL_, { waitUntil: 'networkidle' })
    await openDismiss(p, U1)
    const btn = card(p, U1).locator('[data-att-dismiss-to-sick]')
    const bt = await btn.evaluate((e) => ({ t: e.textContent.trim(), h: Math.round(e.getBoundingClientRect().height), type: e.getAttribute('type') }))
    ok("'🤒 먼저 귀가로 · 점수 그대로 ›' 버튼 (form 안 보냄)", bt.t === '🤒 먼저 귀가로 · 점수 그대로 ›' && bt.type === 'button' && bt.h >= 24, JSON.stringify(bt))
    await btn.click()
    await p.waitForTimeout(450)
    const st = await card(p, U1).evaluate((c) => ({
      sick: c.querySelector('details[data-att-sick-fold]')?.open,
      dis: c.querySelector('details[data-att-dismiss-fold]')?.open,
      focus: document.activeElement === c.querySelector('details[data-att-sick-fold] > summary'),
      other: c.querySelectorAll('details[open]').length,
    }))
    ok("누르면 '먼저 귀가' 칸 열림 · 귀가 조치 칸 닫힘 · 그 칸 제목에 초점", st.sick === true && st.dis === false && st.focus === true && st.other === 1, JSON.stringify(st))
    const att2 = await rest(`attendance?user_id=eq.${U1}&job_id=eq.${JT}`)
    ok('누르기만 해서는 기록 안 바뀜 (종료·메모 그대로)', att2.length === 1 && att2[0].clock_out === null && att2[0].note == null, JSON.stringify(att2.map((a) => [a.clock_out, a.note])))
    ok('다른 사람 칸은 그대로 닫힘', (await card(p, U2).locator('details[open]').count()) === 0)
    ok('옆으로 안 밀림 (360px)', await noSide(p))
    await ctx.close()
  }

  // ── (4) 움직임 줄이기
  {
    const { ctx, p } = await mk({ reducedMotion: 'reduce' })
    await p.goto(URL_, { waitUntil: 'networkidle' })
    await openDismiss(p, U1)
    const rm = await card(p, U1).locator('[data-att-dismiss-meter]').evaluate((m) => [...m.children].map((c) => getComputedStyle(c).animationName))
    ok('움직임 줄이기: 막대·빠지는 칸 움직임 없음', rm.length === 2 && rm.every((n) => n === 'none'), JSON.stringify(rm))
    await card(p, U1).locator('[data-att-dismiss-to-sick]').click()
    await p.waitForTimeout(300)
    const anims = await card(p, U1).locator('details[data-att-sick-fold]').evaluate((d) => ({ open: d.open, n: d.getAnimations().length }))
    ok('움직임 줄이기: 먼저 귀가 칸은 열리되 테두리 움직임 없음', anims.open === true && anims.n === 0, JSON.stringify(anims))
    await ctx.close()
  }

  await b.close()
  ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  await clean()
  console.log(fails.length ? `\n${fails.length} FAILED` : '\nALL PASSED')
  process.exit(fails.length ? 1 : 0)
})().catch(async (e) => { console.error(e); process.exit(1) })
