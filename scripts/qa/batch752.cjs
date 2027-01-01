// ✏️ 정기 개선 2027-01-02 00:35 새 파일
// 기능(여러 회사 함께 쓰기) · 관리자 홈 다른 회사 칩 '공지 안 보냄 n' — 내 다른 회사의 내일 시작 공고 중 확정자가 있는데 '📢 공지'를 한 번도 안 보낸 공고 수
//   소속 회사만 · 공지 보낸 공고·대기만 있는 공고·모레 공고는 안 셈 · 그 줄의 '내일 행사' 칩은 숨김 · 회사 사이 자료 분리
// 디자인(근무자 홈) · 인사 줄 '새 공지 n건' (주황 점 0.25초 톡) — 내 확정 근무에 온 안 읽은 '📢 공지'만 · 그 회사 글만
//   오늘 할 일이 없으면 눌러서 그 회사 문의함으로 (/me/chat?co=)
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

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)
const X = 'aaaaaaaa-0000-4000-8000-000000007522' // 남의752 대표 (O는 소속 아님)
const co = (n) => `99999999-0000-4000-8000-00000000752${n}`
const CA = co(1) // 지금 보는 회사
const CS = co(2) // 내 다른 회사
const CX = co(3) // 소속 안 된 회사
const COS = [CA, CS, CX]
const jb = (n) => `cccccccc-0000-4000-8000-00000000752${n}`
const [J1, J2, J3, J4, J5, JW1, JW2] = [1, 2, 3, 4, 5, 6, 7].map(jb)
const JOBS = [J1, J2, J3, J4, J5, JW1, JW2]
const wk = (n) => `bbbbbbbb-0000-4000-8000-00000000752${n}`
const WK = [1, 2, 3, 4, 5, 6, 7].map(wk) // 근무자 (휴대폰 없음) · WK[5] = 홈 확인 근무자 · WK[6] = 다른 근무자
const MID = (n) => 7520000 + n
const MIDS = [1, 2, 3, 4, 5, 6, 7].map(MID)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const still = (a) => a.startsWith('none') || parseFloat(a.split(' ')[1] || '1') <= 0.001
const kday = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)

;(async () => {
  const TOM = kday(1)
  console.log(`(오늘 ${kday(0)} · 내일 ${TOM})`)
  const at = new Date(Date.now() - 864e5 * 30).toISOString()
  const recent = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, attendance: _t, ...base } = j0
  const NAMES = { [CA]: '본사752', [CS]: '둘째752', [CX]: '남의752' }
  for (const [id, code] of [[CA, 'NT7521ZQ'], [CS, 'NT7522ZQ'], [CX, 'NT7523ZQ']]) {
    await rest('companies', 'POST', { ...c1, id, company_name: NAMES[id], verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
  }
  await rest('users', 'POST', { ...ua, id: O, name: '대표752', phone: null, is_super: false, active: true })
  await rest('users', 'POST', { ...ua, id: X, name: '남대표752', phone: null, is_super: false, active: true })
  const WN = ['가공지752', '나공지752', '다공지752', '라공지752', '마공지752', '바공지752', '사공지752']
  const UR = {}
  for (const [i, u] of WK.entries()) { UR[u] = { ...uw, id: u, name: WN[i], phone: null, emergency_phone: null, bank_account: null }; await rest('users', 'POST', UR[u]) }
  for (const c of [CA, CS]) await rest('company_members', 'POST', { company_id: c, user_id: O, role: 'owner', created_at: at })
  await rest('company_members', 'POST', { company_id: CX, user_id: X, role: 'owner', created_at: at })
  const JR = {}
  const job = (id, company_id, title, sd) => rest('jobs', 'POST', (JR[id] = { ...base, id, company_id, company: { company_name: NAMES[company_id], verified: true }, title, audience: 'worker', status: 'open', start_date: sd, end_date: sd, day_times: null, meeting_point: '정문 앞', manager_phone: null, manager_name: null, hourly_wage: 12000, premium_enabled: false, start_time: '09:00:00', end_time: '18:00:00', break_minutes: 60, created_at: at, applications: [], conditions: [] }))
  let seq = 10
  const rid = () => `dddddddd-0000-4000-8000-0000007520${seq++}`
  const app = (job_id, user_id, status = 'approved') => rest('applications', 'POST', { id: rid(), job: JR[job_id], user: UR[user_id], job_id, company_id: JR[job_id].company_id, user_id, status, available_dates: null, message: null, position: null, admin_memo: null, held_at: null, created_at: at, decided_at: at })
  // 둘째752 (내 다른 회사): 내일 J1 확정 · 공지 없음 → 셈 / J2 확정 · 📢 공지 보냄 → 안 셈 / J3 대기만 → 안 셈 / J4 모레 → 안 셈
  await job(J1, CS, '공지없음752 행사', TOM)
  await job(J2, CS, '공지보냄752 행사', TOM)
  await job(J3, CS, '대기만752 행사', TOM)
  await job(J4, CS, '모레752 행사', kday(2))
  // 남의752 (소속 아님): 내일 확정 · 공지 없음 → 칩 없음
  await job(J5, CX, '남의752 행사', TOM)
  await app(J1, WK[0]); await app(J2, WK[1]); await app(J3, WK[2], 'applied'); await app(J4, WK[3]); await app(J5, WK[4])
  const emb = (status) => ({ applications: [{ status, available_dates: null }] })
  for (const [j, s] of [[J1, 'approved'], [J2, 'approved'], [J3, 'applied'], [J4, 'approved'], [J5, 'approved']]) await rest(`jobs?id=eq.${j}`, 'PATCH', emb(s))
  // 본사752: 근무자 바공지752 — JW1 확정 (모레) · JW2 대기 (모레)
  await job(JW1, CA, '확정752 행사', kday(2))
  await job(JW2, CA, '대기752 행사', kday(2))
  await app(JW1, WK[5]); await app(JW2, WK[5], 'applied')
  await rest(`jobs?id=eq.${JW1}`, 'PATCH', emb('approved'))
  await rest(`jobs?id=eq.${JW2}`, 'PATCH', emb('applied'))
  const msg = (n, thread, company_id, job_id, body, extra = {}) => rest('messages', 'POST', { id: MID(n), thread_user_id: thread, sender_id: A, from_admin: true, company_id, job_id, body, read_at: null, created_at: recent, job: { id: job_id, title: JR[job_id].title }, ...extra })
  await msg(1, WK[1], CS, J2, '📢 공지\n내일 9시 정문 앞이에요') // 둘째752 J2: 공지 보냄
  await msg(2, WK[5], CA, JW1, '📢 공지\n모레 9시 정문 앞에서 만나요') // 셈: 안 읽은 확정 근무 공지
  await msg(3, WK[5], CA, JW1, '📢 공지\n지난번 안내', { read_at: recent }) // 읽음 → 안 셈
  await msg(4, WK[5], CA, JW1, '내일 뵐게요') // 공지 아님 → 안 셈
  await msg(5, WK[5], CS, J4, '📢 공지\n다른 회사 공고 글') // 내 근무가 아닌 다른 회사 공고 글 → 안 셈 (가짜 DB는 글 회사를 공고 회사로 맞춤)
  await msg(6, WK[5], CA, JW2, '📢 공지\n대기 중인 공고') // 확정 아님 → 안 셈
  await msg(7, WK[6], CA, JW1, '📢 공지\n다른 사람 대화') // 남의 대화 → 안 셈

  const b = await chromium.launch()
  const errs = []
  const page = async (company, who = O, { reduce = false, worker = false } = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const ck = [{ name: 'alba_session', value: cookie(who), url: D }, { name: 'alba_roster', value: roster(who), url: D }]
    if (!worker) ck.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(ck)
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  try {
    // ── 1. 관리자 홈 (본사752 보는 중) → 둘째752 줄 '공지 안 보냄 1' ──
    {
      const p = await page(CA)
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const chips = p.locator('[data-other-notice]')
      ok('다른 회사 칩 \'공지 안 보냄\' 1개', (await chips.count()) === 1, `(${await chips.count()})`)
      const chip = chips.first()
      ok('숫자 1 (공지 보낸 공고·대기만·모레 공고는 안 셈)', (await chip.getAttribute('data-other-notice').catch(() => '')) === '1')
      const row = chip.locator('xpath=ancestor::form[1]')
      ok('둘째752 줄에 보임', (await row.locator('input[name=company]').inputValue().catch(() => '')) === CS)
      ok('글자 \'공지 안 보냄 1\'', ((await chip.innerText().catch(() => '')).replace(/\s+/g, ' ').trim()) === '공지 안 보냄 1')
      ok('길게 누르면 뜻 (title)', /공지.*1개/.test((await chip.getAttribute('title').catch(() => '')) || ''))
      ok('같은 뜻 \'내일 행사\' 칩은 숨김', (await row.locator('[data-other-tomorrow]').count()) === 0)
      ok('남의752(소속 아님)는 안 보임', (await p.locator('form', { has: p.locator(`input[name=company][value="${CX}"]`) }).count()) === 0)
      ok('처음 보일 때 톡 (0.25초)', /pop 0\.25s/.test(await anim(chip)), await anim(chip))
      ok('360px 옆으로 넘침 없음', await noSide(p))
      if (SHOTS) await row.screenshot({ path: `${SHOTS}/n752-chip.png` }).catch(() => {})
      await p.context().close()
    }
    // ── 2. 움직임 줄이기 → 톡 없음 ──
    {
      const p = await page(CA, O, { reduce: true })
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      const a = await anim(p.locator('[data-other-notice]').first())
      ok('움직임 줄이기: 톡 없음', still(a), a)
      await p.context().close()
    }
    // ── 3. 둘째752를 보고 있으면 (지금 회사) 칩 없음 · 남의752 대표에게도 없음 ──
    {
      const p = await page(CS)
      await p.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      ok('둘째752 보는 중: 다른 회사 칩에 공지 칩 없음', (await p.locator('[data-other-notice]').count()) === 0)
      await p.context().close()
      const q = await page(CX, X)
      await q.goto(`${D}/admin`, { waitUntil: 'networkidle' })
      ok('남의752 대표: 공지 칩 없음', (await q.locator('[data-other-notice]').count()) === 0)
      await q.context().close()
    }
    // ── 4. 근무자 홈 인사 줄 '새 공지 1건' ──
    {
      const p = await page(null, WK[5], { worker: true })
      await p.goto(`${D}/`, { waitUntil: 'networkidle' })
      const part = p.locator('[data-hello-part="notice"]')
      ok('인사 줄에 \'새 공지\' 항목', (await part.count()) === 1)
      const t = (await part.textContent().catch(() => '')).replace(/\s+/g, ' ')
      ok('\'새 공지 1건\' (읽음·공지 아님·다른 회사 공고 글·대기 공고·남의 대화는 안 셈)', t.includes('새 공지 1건'), JSON.stringify(t.trim()))
      const href = await p.locator('[data-hello-card]').getAttribute('href').catch(() => '')
      ok('오늘 할 일이 없으면 그 회사 문의함으로', href === `/me/chat?co=${CA}`, href)
      const dot = part.locator('span.rounded-full').first()
      ok('주황 점', /amber/.test((await dot.getAttribute('class').catch(() => '')) || ''))
      ok('점 톡 (0.25초)', /pop 0\.25s/.test(await anim(dot)), await anim(dot))
      const fit = await p.evaluate(() => {
        const a = document.querySelector('[data-hello-part="notice"]')
        const l = document.querySelector('[data-hello-line]')
        return a && l ? a.getBoundingClientRect().right <= l.getBoundingClientRect().right + 1 : false
      })
      ok('360px: 인사 줄 안에 다 보임 (잘리지 않음)', fit)
      ok('360px 옆으로 넘침 없음', await noSide(p))
      if (SHOTS) await p.locator('[data-hello-card]').screenshot({ path: `${SHOTS}/n752-hello.png` }).catch(() => {})
      await p.context().close()
      const r = await page(null, WK[5], { worker: true, reduce: true })
      await r.goto(`${D}/`, { waitUntil: 'networkidle' })
      const a2 = await anim(r.locator('[data-hello-part="notice"] span.rounded-full').first())
      ok('움직임 줄이기: 점 톡 없음', still(a2), a2)
      await r.context().close()
      // 읽고 나면 없어짐
      await rest(`messages?id=eq.${MID(2)}`, 'PATCH', { read_at: new Date().toISOString() })
      const s = await page(null, WK[5], { worker: true })
      await s.goto(`${D}/`, { waitUntil: 'networkidle' })
      ok('읽은 뒤: \'새 공지\' 항목 없음', (await s.locator('[data-hello-part="notice"]').count()) === 0)
      const href2 = await s.locator('[data-hello-card]').getAttribute('href').catch(() => '')
      ok('읽은 뒤: 인사 줄은 예전처럼 /me', href2 === '/me', href2)
      await s.context().close()
      // 다른 근무자(남의 대화만 있음)는 없음
      const w = await page(null, WK[6], { worker: true })
      await w.goto(`${D}/`, { waitUntil: 'networkidle' })
      ok('확정 근무 없는 근무자: \'새 공지\' 없음', (await w.locator('[data-hello-part="notice"]').count()) === 0)
      await w.context().close()
    }
    ok('화면 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  } finally {
    await b.close()
    for (const m of MIDS) await rest(`messages?id=eq.${m}`, 'DELETE')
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
