// 묶음 623 (사용자 요청 2026-12-22 #187 "하나의 행사에서 따로 역할별 공고 및 지원도 가능하게 해줘 / 그리고 해당 역할말고 제안도 가능하게 해주고")
// 한 행사 · 역할별 공고 (설치 08~12시 시급 12,000 / 운영 12~20시 시급 11,000 · 인원 따로)
//   - 근무자 공고 화면 '역할 고르기' (모집 중·마감 역할만 · 임시 저장·다른 행사·다른 회사 역할은 안 보임) · 지금 역할 진하게 · 누르면 그 역할 공고로
//   - 지원할 때 '다른 역할도 할 수 있어요' 칩 + '다른 일 제안' 칸 → 지원서 글에 줄로 붙음 (꾸민 역할 이름은 빠짐)
//   - 관리자 공고 화면 역할 칩 (임시는 '· 임시') + '＋ 역할 추가' → 같은 행사 새 역할 공고 (중복·최저임금 막음)
//   - 관리자 지원자 카드: '다른 역할 가능' · '제안' 칩 + '다른 역할 제안' → 근무자 '내 근무'에 제안 카드
//   - 근무자 '이 역할로 바꾸기' → 지원서가 그 역할 공고로 옮겨짐 / '괜찮아요' → 그대로 · 답하면 카드 사라짐
// 회사별 자료 분리: 다른 회사 대표가 제안·역할 추가 위조 → 막힘 · 다른 회사 공고로 바꾸기 위조 → 막힘 · 근무자가 '🔁 역할 제안'인 척 문의 → 막힘
// node scripts/qa/batch623.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')

const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6230000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3] = PS
const NAME = { [P1]: '설치지원623', [P2]: '설치확정623', [P3]: '운영지원623' }
const [JS, JO, JD, JE, JX] = [1, 2, 3, 4, 5].map((n) => id('cccccccc', n))
const [AP1, AP2] = [1, 2].map((n) => id('eeeeeeee', n))
const EVENT = '봄 축제623'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const role = (r) => [{ label: '역할', value: r }]

// 서버 함수 id (빌드 결과에서 파일·이름으로 찾음) · 화면 안에서 직접 부름 (보안 쿠키가 실리게)
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => {
  const k = Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
  if (!k) throw new Error(`서버 함수 못 찾음: ${file}.${name}`)
  return k
}
const call = (p, file, name, args, form) =>
  p.evaluate(
    async ({ id, args, form }) => {
      const headers = { 'Next-Action': id, Accept: 'text/x-component' }
      let body
      if (form) {
        body = new FormData()
        for (const [k, v] of Object.entries(form)) body.append(`_1_${k}`, v)
        body.append('0', JSON.stringify([...args, '$K1']))
      } else {
        body = JSON.stringify(args)
        headers['Content-Type'] = 'text/plain;charset=UTF-8'
      }
      const r = await fetch(location.pathname, { method: 'POST', headers, body })
      const text = await r.text()
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text }
    },
    { id: idOf(file, name), args, form },
  )
const said = (r, msg) => r.text.includes(msg) || r.redirect.includes(msg)

;(async () => {
  const T3 = kday(3)
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  const { attendance: _ua, ratings: _ur, ...ub } = uw
  const jobs = [JS, JO, JD, JE, JX]
  const msgsBefore = new Set(((await rest('messages')) ?? []).map((m) => m.id))

  // ── 준비: 보통 관리자 N (C1) · 다른 회사 대표 O (C3) · 근무자 3명
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사623', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자623', phone: '01062300001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표623', phone: '01062300002', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  for (const [n, uid] of PS.entries())
    await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: `010623001${n}0`, nickname: null, photo_at: '2026-10-01T00:00:00Z', bank_account_enc: null, careers: [], created_at: '2026-09-01T00:00:00Z' })

  const coName = { [C1]: c1.company_name, [C3]: '남의회사623' }
  const mkJob = (jid, co, o) =>
    rest('jobs', 'POST', {
      ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, created_by: co === C3 ? O : N, event_name: EVENT,
      status: 'open', start_date: T3, end_date: T3, pay_type: 'hourly', daily_wage: null, headcount: 5, hidden_fields: [], required_docs: [], auto_approve: false,
      applications: [], attendance: [], created_at: at, gps_required: false, audience: 'worker', ...o,
    })
  // 같은 행사 (봄 축제623): 설치 · 운영 (모집 중) · 주차 (임시 저장) / 다른 행사의 운영 / 다른 회사의 철수 (같은 행사 이름)
  await mkJob(JS, C1, { title: `${EVENT} · 설치`, conditions: role('설치'), start_time: '08:00:00', end_time: '12:00:00', hourly_wage: 12000, headcount: 3 })
  await mkJob(JO, C1, { title: `${EVENT} · 운영`, conditions: role('운영'), start_time: '12:00:00', end_time: '20:00:00', hourly_wage: 11000, headcount: 5 })
  await mkJob(JD, C1, { title: `${EVENT} · 주차`, conditions: role('주차'), start_time: '07:00:00', end_time: '09:00:00', hourly_wage: 11000, status: 'draft' })
  await mkJob(JE, C1, { title: '가을 축제623 · 운영', event_name: '가을 축제623', conditions: role('운영'), start_time: '12:00:00', end_time: '20:00:00', hourly_wage: 11000 })
  await mkJob(JX, C3, { title: `${EVENT} · 철수`, conditions: role('철수'), start_time: '20:00:00', end_time: '23:00:00', hourly_wage: 13000 })
  const fullJob = {}
  for (const j of jobs) fullJob[j] = (await rest(`jobs?id=eq.${j}`))[0]
  const MSG = '열심히 할게요\n🙋 다른 역할도 가능: 운영\n💡 제안: 철수도 도와요'
  const mkApp = (aid, uid, job, status, message) =>
    rest('applications', 'POST', {
      id: aid, company_id: fullJob[job].company_id, job_id: job, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message, admin_memo: null, held_at: null,
      decided_at: status === 'approved' ? at : null, created_at: at, job: fullJob[job],
      user: { id: uid, name: NAME[uid], phone: '0106230000', photo_at: null, member_type: 'worker', bank_name: null, bank_account_enc: null },
    })
  await mkApp(AP1, P1, JS, 'applied', MSG)
  await mkApp(AP2, P2, JS, 'approved', '')

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reducedMotion } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = (p, name) => (SHOTS ? p.screenshot({ path: `${SHOTS}/${name}.png`, fullPage: false }).catch(() => {}) : null)
  const msgs = async () => ((await rest('messages')) ?? []).filter((m) => !msgsBefore.has(m.id))
  const appRow = async (aid) => (await rest(`applications?id=eq.${aid}`))?.[0]

  try {
    // ── 1. 근무자 공고 화면: 역할 고르기
    const w1 = await mk(P1)
    await w1.goto(`${D}/jobs/${JS}`, { waitUntil: 'networkidle' })
    const opts = w1.locator('[data-role-picker] [data-role-option]')
    const names = await opts.evaluateAll((els) => els.map((e) => e.getAttribute('data-role-option')))
    ok("역할 고르기: 같은 행사 모집 중 역할만 (설치 · 운영) · 임시·다른 행사·다른 회사 역할 없음", JSON.stringify(names.sort()) === JSON.stringify(['설치', '운영']), JSON.stringify(names))
    ok("역할 고르기: 지금 보는 역할(설치)만 진하게 표시", (await w1.locator('[data-role-option="설치"]').getAttribute('aria-current')) === 'page' && !(await w1.locator('[data-role-option="운영"]').getAttribute('aria-current')))
    const opText = one(await w1.locator('[data-role-option="운영"]').innerText().catch(() => ''))
    ok("역할 고르기: 운영 칸에 그 역할 시간·급여 (12:00~20:00 · 11,000)", opText.includes('12:00~20:00') && opText.includes('11,000'), opText)
    ok('역할 고르기 안내 글 (역할마다 따로 뽑아요)', one(await w1.locator('[data-role-picker]').innerText()).includes('역할마다 따로 뽑아요'))
    ok('360px 옆으로 안 밀림 (근무자 공고 · 역할 고르기)', await noSide(w1))
    await w1.locator('[data-role-picker]').scrollIntoViewIfNeeded().catch(() => {})
    await shot(w1, '623-1-worker-role-picker')
    await w1.locator('[data-role-option="운영"]').click()
    await w1.waitForURL(`**/jobs/${JO}`, { timeout: 15000 }).catch(() => {})
    ok('운영 누르면 운영 공고로 이동', w1.url().includes(`/jobs/${JO}`), w1.url())
    ok('운영 공고에서는 운영이 진하게', (await w1.locator('[data-role-option="운영"]').getAttribute('aria-current').catch(() => null)) === 'page')

    // ── 2. 다른 사람(P3)이 운영에 지원: '다른 역할도 할 수 있어요' + '다른 일 제안'
    const w3 = await mk(P3)
    await w3.goto(`${D}/jobs/${JO}`, { waitUntil: 'networkidle' })
    const chipVals = await w3.locator('[data-apply-roles] input[name="also_roles"]').evaluateAll((els) => els.map((e) => e.value))
    ok("지원 칸 '다른 역할도 할 수 있어요': 같은 행사 다른 역할(설치)만", JSON.stringify(chipVals) === JSON.stringify(['설치']), JSON.stringify(chipVals))
    await w3.locator('[data-apply-roles] label').filter({ hasText: '설치' }).click()
    ok('설치 칩 누르면 골라짐', await w3.locator('[data-apply-roles] input[value="설치"]').isChecked())
    await w3.locator('#idea').fill('철수도 할 수 있어요')
    // 꾸민 역할 이름 (없는 역할 · 임시 저장 역할)은 서버가 뺌
    await w3.evaluate(() => {
      const f = document.querySelector('[data-apply-roles]').closest('form')
      for (const v of ['해킹', '주차', '운영']) { const i = document.createElement('input'); i.type = 'hidden'; i.name = 'also_roles'; i.value = v; f.appendChild(i) }
    })
    ok('360px 옆으로 안 밀림 (지원 칸 · 역할 칩)', await noSide(w3))
    await w3.locator('[data-apply-roles]').scrollIntoViewIfNeeded().catch(() => {})
    await shot(w3, '623-2-apply-roles')
    await w3.getByRole('button', { name: /으로 지원하기/ }).click()
    await w3.getByRole('button', { name: '한 번 더 누르면 지원돼요' }).click({ timeout: 4000 }).catch(() => {})
    await w3.getByText('지원이 접수됐어요').first().waitFor({ timeout: 15000 }).catch(() => {})
    const [a3] = (await rest(`applications?job_id=eq.${JO}&user_id=eq.${P3}`)) ?? []
    const m3 = a3?.message ?? ''
    ok("지원서 글에 '🙋 다른 역할도 가능: 설치' 줄", m3.split('\n').includes('🙋 다른 역할도 가능: 설치'), JSON.stringify(m3))
    ok("지원서 글에 '💡 제안: 철수도 할 수 있어요' 줄", m3.split('\n').includes('💡 제안: 철수도 할 수 있어요'), JSON.stringify(m3))
    ok('꾸민 역할 이름 (해킹 · 임시 주차 · 자기 역할 운영)은 빠짐', !m3.includes('해킹') && !m3.includes('주차') && !/가능:.*운영/.test(m3), JSON.stringify(m3))

    // ── 3. 관리자 공고 화면: 역할 칩 + 지원자 카드 칩 + '다른 역할 제안'
    const ad = await mk(N)
    await ad.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    const chips = await ad.locator('[data-role-strip] [data-role-chip]').evaluateAll((els) => els.map((e) => e.getAttribute('data-role-chip')))
    ok('관리자 역할 칩: 같은 행사 설치 · 운영 · 주차 (다른 행사·다른 회사 없음)', JSON.stringify([...chips].sort()) === JSON.stringify(['설치', '운영', '주차']), JSON.stringify(chips))
    ok("임시 저장 역할 칩에 '· 임시'", one(await ad.locator('[data-role-chip="주차"]').innerText().catch(() => '')).includes('임시'))
    ok('지금 공고(설치) 칩만 진하게', (await ad.locator('[data-role-chip="설치"]').getAttribute('aria-current')) === 'page' && !(await ad.locator('[data-role-chip="운영"]').getAttribute('aria-current')))
    const card = ad.locator(`#app-${AP1}`)
    ok("지원자 카드 '다른 역할 가능 · 운영' 칩", one(await card.locator('[data-also-role]').first().innerText().catch(() => '')).includes('운영'))
    ok("지원자 카드 '제안 · 철수도 도와요' 칩", one(await card.locator('[data-apply-idea]').first().innerText().catch(() => '')).includes('철수도 도와요'))
    ok("한마디는 그대로 ('열심히 할게요') · 머리말 줄은 글로 안 보임", one(await card.innerText()).includes('열심히 할게요') && !one(await card.innerText()).includes('🙋 다른 역할도 가능:'))
    const offer = card.locator('details[data-role-offer]')
    await offer.locator('summary').click()
    const offerVals = await offer.locator('select[name="to"] option').evaluateAll((els) => els.map((e) => e.value))
    ok('제안할 역할: 모집 중인 같은 행사 다른 역할(운영)만 · 임시·다른 행사·다른 회사 없음', JSON.stringify(offerVals) === JSON.stringify([JO]), JSON.stringify(offerVals))
    const optText = one(await offer.locator('select[name="to"] option').first().evaluate((e) => e.textContent))
    ok("운영 칸에 '가능하다고 함' 표시", optText.includes('가능하다고 함'), optText)
    ok('360px 옆으로 안 밀림 (관리자 지원자 카드 · 제안)', await noSide(ad))
    await card.scrollIntoViewIfNeeded().catch(() => {})
    await shot(ad, '623-3-admin-offer')
    await offer.getByRole('button', { name: '제안 보내기' }).click()
    await ad.getByText('역할을 제안했어요').first().waitFor({ timeout: 15000 }).catch(() => {})
    const off1 = (await msgs()).find((m) => m.thread_user_id === P1 && m.job_id === JO && m.from_admin && String(m.body).startsWith('🔁 역할 제안'))
    ok("제안 글이 근무자 문의함에 (job = 운영 공고 · 회사 C1 · '바꾸기' 버튼 줄)", !!off1 && off1.company_id === C1 && String(off1.body).includes('::b:role::') && String(off1.body).includes('‘설치’ 대신 ‘운영’'), JSON.stringify(off1?.body ?? null))
    const dup = await call(ad, 'roles', 'offerRole', [AP1], { to: JO })
    ok('같은 제안을 또 보내면 막힘 (답 기다리기)', said(dup, '이미 이 역할을 제안했어요'), dup.redirect)

    // ── 4. 근무자 '내 근무': 제안 카드 → 이 역할로 바꾸기
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const oc = w1.locator('[data-role-offer-card]')
    ok("'내 근무'에 역할 제안 카드", await oc.isVisible().catch(() => false))
    ok('제안 카드: 지금 설치 → 제안 운영', one(await oc.locator('[data-role-from]').first().innerText().catch(() => '')).includes('설치') && one(await oc.locator('[data-role-to]').first().innerText().catch(() => '')).includes('운영'))
    ok('360px 옆으로 안 밀림 (내 근무 · 제안 카드)', await noSide(w1))
    await oc.scrollIntoViewIfNeeded().catch(() => {})
    await shot(w1, '623-4-worker-offer-card')
    // ✏️ 정기 개선 2026-12-23 07:35: '이 역할로 바꾸기'는 두 번 눌러야 바뀜 (예전: 한 번 click)
    await oc.getByRole('button', { name: '이 역할로 바꾸기' }).click()
    await oc.getByRole('button', { name: '한 번 더 누르면 바꿔요' }).click()
    await w1.waitForURL(`**/jobs/${JO}**`, { timeout: 15000 }).catch(() => {})
    const ap1 = await appRow(AP1)
    ok('바꾸면 지원서가 운영 공고로 옮겨짐 (상태 그대로 · 대기)', ap1?.job_id === JO && ap1?.status === 'applied', JSON.stringify({ job: ap1?.job_id, st: ap1?.status }))
    const tookToast = await w1.getByText('역할로 바꿨어요').first().waitFor({ state: 'visible', timeout: 10000 }).then(() => true, () => false)
    ok("바꾼 뒤 운영 공고 화면 + '역할로 바꿨어요' 알림", w1.url().includes(`/jobs/${JO}`) && tookToast, w1.url())
    ok("담당자에게 '✅ 역할 바꿈' 글", (await msgs()).some((m) => m.thread_user_id === P1 && m.job_id === JO && !m.from_admin && String(m.body).startsWith('✅ 역할 바꿈')))
    await rest(`applications?id=eq.${AP1}`, 'PATCH', { job: fullJob[JO] }) // 가짜 DB는 join 대신 이 줄을 씀
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('답한 뒤에는 제안 카드가 사라짐', (await w1.locator('[data-role-offer-card]').count()) === 0)

    // ── 5. 확정자(P2)에게 제안 → '괜찮아요'
    const off2 = await call(ad, 'roles', 'offerRole', [AP2], { to: JO })
    ok('확정자에게도 제안 가능', said(off2, '역할을 제안했어요'), off2.redirect)
    const w2 = await mk(P2)
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const oc2 = w2.locator('[data-role-offer-card]')
    ok("확정자 제안 카드에 '확정된 그대로 옮겨져요'", one(await oc2.innerText().catch(() => '')).includes('확정된 그대로 옮겨져요'))
    await oc2.getByRole('button', { name: '괜찮아요' }).click()
    await w2.getByText('괜찮다고 알렸어요').first().waitFor({ timeout: 15000 }).catch(() => {})
    ok("'괜찮아요' → 담당자에게 '🙅 역할 제안 괜찮아요' 글", (await msgs()).some((m) => m.thread_user_id === P2 && m.job_id === JO && !m.from_admin && String(m.body).startsWith('🙅 역할 제안 괜찮아요')))
    ok("'괜찮아요' → 지원서는 그대로 (설치 · 확정)", (await appRow(AP2))?.job_id === JS && (await appRow(AP2))?.status === 'approved')
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok("'괜찮아요' 뒤에는 카드가 사라짐", (await w2.locator('[data-role-offer-card]').count()) === 0)

    // ── 6. 회사별 자료 분리 (위조 요청)
    const ox = await mk(O)
    await ox.goto(`${D}/admin`, { waitUntil: 'networkidle' })
    const before = (await msgs()).length
    const f1 = await call(ox, 'roles', 'offerRole', [AP2], { to: JX })
    ok('다른 회사 대표가 우리 지원자에게 제안 위조 → 막힘', said(f1, '지원 내역을 찾을 수 없습니다'), f1.redirect)
    const f2 = await call(ad, 'roles', 'offerRole', [AP2], { to: JX })
    ok('다른 회사 공고(같은 행사 이름)로 제안 → 막힘', said(f2, '같은 행사의 다른 역할 공고만'), f2.redirect)
    const f3 = await call(ad, 'roles', 'offerRole', [AP2], { to: JE })
    ok('다른 행사 공고로 제안 → 막힘', said(f3, '같은 행사의 다른 역할 공고만'), f3.redirect)
    const f4 = await call(ad, 'roles', 'offerRole', [AP2], { to: JD })
    ok('임시 저장 역할로 제안 → 막힘', said(f4, '모집 중이 아니에요'), f4.redirect)
    ok('막힌 제안은 글이 안 생김', (await msgs()).length === before)
    const f5 = await call(ox, 'roles', 'addRole', [JS], { role: '안내', role_start: '09:00', role_end: '11:00', role_wage: '12000', role_headcount: '2' })
    ok('다른 회사 대표가 우리 공고에 역할 추가 위조 → 막힘', said(f5, '공고를 찾을 수 없습니다') && ((await rest('jobs')) ?? []).filter((j) => j.event_name === EVENT && j.company_id === C3).length === 1, f5.redirect)
    // 다른 회사(C3)가 보낸 제안: C3에 지원서가 없으니 카드 없음 · 바꾸기도 막힘
    await rest('messages', 'POST', { thread_user_id: P2, sender_id: O, from_admin: true, company_id: C3, job_id: JX, body: '🔁 역할 제안\n‘설치’ 대신 ‘철수’ 역할은 어떠세요?' })
    // C1 이름으로 다른 회사 공고(JX)를 가리키는 제안 글 (회사가 안 맞음) — 실제 DB 트리거처럼 가짜 DB도 글의 회사를 공고 회사(C3)로 맞춰 저장함
    //   → 카드도 안 보이고, 바꾸기는 '제안 없음' 또는 '바꿀 지원 내역 없음'으로 막힘 (P1 지원서는 C1 공고에만 있음)
    await rest('messages', 'POST', { thread_user_id: P1, sender_id: N, from_admin: true, company_id: C1, job_id: JX, body: '🔁 역할 제안\n‘운영’ 대신 ‘철수’ 역할은 어떠세요?' })
    await w2.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('다른 회사 공고 제안은 카드로 안 보임 (내 지원서와 같은 행사 아님)', (await w2.locator('[data-role-offer-card]').count()) === 0)
    await w1.goto(`${D}/me`, { waitUntil: 'networkidle' })
    ok('회사가 안 맞는 제안 글도 카드로 안 보임', (await w1.locator('[data-role-offer-card]').count()) === 0)
    const t1 = await call(w2, 'roles', 'takeRoleOffer', [JX])
    ok('다른 회사 공고로 바꾸기 위조 → 막힘', said(t1, '바꿀 지원 내역을 찾을 수 없어요'), t1.redirect)
    const t2 = await call(w1, 'roles', 'takeRoleOffer', [JX])
    ok('회사가 안 맞는 제안으로 바꾸기 → 막힘', said(t2, '답할 역할 제안이 없어요') || said(t2, '바꿀 지원 내역을 찾을 수 없어요'), t2.redirect)
    const t3 = await call(w1, 'roles', 'takeRoleOffer', [JE])
    ok('제안 없는 공고로 바꾸기 → 막힘', said(t3, '답할 역할 제안이 없어요'), t3.redirect)
    ok('막힌 바꾸기 뒤 지원서 그대로', (await appRow(AP1))?.job_id === JO && (await appRow(AP2))?.job_id === JS)
    const s1 = await call(w1, 'chat', 'sendInquiry', [C1, null, null], { body: '🔁 역할 제안\n‘운영’ 대신 ‘설치’ 역할은 어떠세요?' })
    ok("근무자가 '🔁 역할 제안'인 척 문의 → 막힘", said(s1, '이 문구로 시작하는 메시지는 보낼 수 없어요'), s1.text.slice(0, 120))
    const s2 = await call(w1, 'chat', 'sendInquiry', [C1, null, null], { body: '✅ 역할 바꿈\n가짜' })
    ok("근무자가 '✅ 역할 바꿈'인 척 문의 → 막힘", said(s2, '이 문구로 시작하는 메시지는 보낼 수 없어요'))
    ok('막힌 문의는 글이 안 생김', !(await msgs()).some((m) => String(m.body).includes('가짜') || (m.thread_user_id === P1 && !m.from_admin && m.company_id === C1 && String(m.body).startsWith('🔁'))))

    // ── 7. 관리자 '＋ 역할 추가' → 같은 행사 새 역할 공고
    await ad.goto(`${D}/admin/jobs/${JS}?tab=apps`, { waitUntil: 'networkidle' })
    const add = ad.locator('details[data-add-role]')
    await add.locator('summary').click()
    await add.locator('[data-new-role]').fill('안내')
    await add.locator('input[name="role_start"]').fill('09:00')
    await add.locator('input[name="role_end"]').fill('11:00')
    await add.locator('input[name="role_wage"]').fill('12000')
    await add.locator('input[name="role_headcount"]').fill('2')
    ok('360px 옆으로 안 밀림 (역할 추가 칸)', await noSide(ad))
    await add.scrollIntoViewIfNeeded().catch(() => {})
    await shot(ad, '623-5-add-role')
    await add.getByRole('button', { name: /만들기/ }).click()
    await ad.getByText('역할 공고를 만들었어요').first().waitFor({ timeout: 15000 }).catch(() => {})
    const made = ((await rest('jobs')) ?? []).find((j) => j.event_name === EVENT && j.company_id === C1 && Array.isArray(j.conditions) && j.conditions.some((c) => c.label === '역할' && c.value === '안내'))
    if (made) jobs.push(made.id)
    ok("새 역할 공고: 제목 '봄 축제623 · 안내' · 같은 행사 · 09:00~11:00 · 시급 12,000 · 2명 · 모집 중", !!made && made.title === `${EVENT} · 안내` && made.start_time.startsWith('09:00') && made.end_time.startsWith('11:00') && made.hourly_wage === 12000 && made.headcount === 2 && made.status === 'open' && made.start_date === T3, JSON.stringify(made ? { t: made.title, s: made.start_time, e: made.end_time, w: made.hourly_wage, h: made.headcount, st: made.status } : null))
    ok('만든 뒤 새 역할 공고 화면으로', !!made && ad.url().includes(`/admin/jobs/${made.id}`), ad.url())
    const chips2 = await ad.locator('[data-role-strip] [data-role-chip]').evaluateAll((els) => els.map((e) => e.getAttribute('data-role-chip')))
    ok('새 공고 화면 역할 칩 4개 (안내 진하게)', chips2.length === 4 && (await ad.locator('[data-role-chip="안내"]').getAttribute('aria-current').catch(() => null)) === 'page', JSON.stringify(chips2))
    const d1 = await call(ad, 'roles', 'addRole', [JS], { role: '안내', role_start: '09:00', role_end: '11:00', role_wage: '12000', role_headcount: '2' })
    ok('같은 역할 이름 또 만들기 → 막힘', said(d1, '역할 공고가 이미 있어요'), d1.redirect)
    const d2 = await call(ad, 'roles', 'addRole', [JS], { role: '물품', role_start: '09:00', role_end: '11:00', role_wage: '9000', role_headcount: '2' })
    ok('최저임금보다 낮은 시급 → 막힘', said(d2, '최저임금'), d2.redirect)
    ok('막힌 역할 추가는 공고가 안 생김', ((await rest('jobs')) ?? []).filter((j) => j.event_name === EVENT && j.company_id === C1).length === 4)

    // ── 8. 움직임 줄이기: 역할 칸 튀어나옴 없음
    const rm = await mk(P1, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/jobs/${JO}`, { waitUntil: 'networkidle' })
    const dur = await rm.locator('[data-role-option]').first().evaluate((e) => getComputedStyle(e).animationDuration).catch(() => '?')
    ok('움직임 줄이기: 역할 고르기 칸 움직임 없음', dur === '0s' || parseFloat(dur) <= 0.001, dur)
    await rm.context().close()
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    for (const y of ((await rest('applications')) ?? []).filter((a) => jobs.includes(a.job_id) || PS.includes(a.user_id))) await rest(`applications?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('signed_docs')) ?? []).filter((d) => jobs.includes(d.job_id))) await rest(`signed_docs?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('messages')) ?? []).filter((m) => !msgsBefore.has(m.id))) await rest(`messages?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const y of ((await rest('jobs')) ?? []).filter((j) => jobs.includes(j.id) || j.event_name === EVENT || j.event_name === '가을 축제623')) await rest(`jobs?id=eq.${y.id}`, 'DELETE').catch(() => {})
    for (const u of [...PS, N, O]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`audit_logs?company_id=eq.${C3}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch623: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
