// 묶음 487 (정기 개선 2026-12-05 04:36 KST)
// 기능 · 회사 간 자료 분리: 근무자 명단의 '새 계좌 M/D'(계좌를 바꾼 날)는 우리 회사에 지원한 사람에게만
//   (명단에는 해피워크 전체 회원이 보이므로 — 우리 회사와 관계없는 회원은 예전처럼 '계좌 등록'만 · 근무자 상세의 계좌 칸 기준과 같게)
//   다른 회사 대표의 명단에서도 우리 근무자의 '새 계좌' 날짜가 보이지 않음
// 디자인·인터랙션 · '새 계좌 M/D ›'를 누르면 그 사람 화면의 계좌 줄로 바로 (#account-new · 가운데로 오고 번쩍 · 움직임 줄이기면 테두리만)
//   360px 옆으로 안 밀림
// 기능 · 회사 간 자료 분리 점검 13 (현장 출퇴근·근무자 정보): 다른 회사 대표가 서버 동작을 직접 불러도
//   기록 추가 · 미출근 기록 · 근무시간 변경 현장 동의 · 근무시간 답 재촉 · 출석 체크(시작) · 골라서 종료 · 근무자 정보 고치기 · 빠른 평가가 모두 막힘
//   (회사 쿠키를 우리 회사로 바꿔도) · 대조: 우리 대표는 빠른 평가를 할 수 있음
// node scripts/qa/batch487.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac, createCipheriv, randomBytes } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const ENC = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const encrypt = (plain) => { const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', Buffer.from(ENC, 'base64'), iv); const b = Buffer.concat([c.update(plain, 'utf8'), c.final()]); return 'v1:' + Buffer.concat([iv, c.getAuthTag(), b]).toString('base64') }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const K = '33333333-0000-4000-8000-000000000011' // 우리 공고에 지원(대기)한 김지원
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004870c2', M = 'aaaaaaaa-0000-4000-8000-0000004870a2'
const X = 'bbbbbbbb-0000-4000-8000-0000004870b1' // 우리 회사에 지원한 적 없는 회원 (어제 계좌를 바꿈)
const SC = 'dddddddd-0000-4000-8000-0000004870d1' // 우리 공고의 근무시간 변경 (답 기다림)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
// 서버 동작 직접 부르기 (form: FormData 인자 · 없으면 JSON 인자)
const call = (p, file, name, args, form) =>
  p.evaluate(
    async ({ id, args, form }) => {
      const headers = { 'Next-Action': id, Accept: 'text/x-component' }
      let body
      if (form) {
        body = new FormData()
        for (const [k, v] of Object.entries(form)) for (const x of [].concat(v)) body.append(`_1_${k}`, x)
        body.append('0', JSON.stringify([...args, '$K1']))
      } else {
        body = JSON.stringify(args)
        headers['Content-Type'] = 'text/plain;charset=UTF-8'
      }
      const r = await fetch(location.pathname, { method: 'POST', headers, body })
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || ''), text: await r.text() }
    },
    { id: idOf(file, name), args, form },
  )
const kst = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const md = (iso) => { const d = new Date(new Date(iso).getTime() + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}` }

;(async () => {
  const today = kst()
  const at = new Date(Date.now() - 3600e3).toISOString()
  const recent = new Date(Date.now() - 864e5).toISOString() // 어제 바꿈
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const keep = { bank_name: uw.bank_name ?? null, bank_account_enc: uw.bank_account_enc ?? null, account_holder: uw.account_holder ?? null, bank_changed_at: uw.bank_changed_at ?? null, name: uw.name }
  const [rate0] = (await rest(`worker_ratings?user_id=eq.${W}&job_id=eq.${J}&rater_id=eq.${A}`)) ?? []

  // W(우리 근무자) · X(우리 회사와 관계없는 회원) 모두 어제 계좌를 바꿈
  const acct = (no) => ({ bank_name: '하나', bank_account_enc: encrypt(no), account_holder: '근무자', bank_changed_at: recent })
  await rest(`users?id=eq.${W}`, 'PATCH', acct('110123456789'))
  await rest('users', 'POST', { ...uw, id: X, name: '다른회원487', phone: '01048700001', created_at: at, ...acct('220123456789'), account_holder: '다른회원487' })
  // 다른 회사 C2(확인됨) + 그 대표 M
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째487', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4871', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표487', phone: '01048700002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  // 우리 공고의 근무시간 변경 (K가 답을 기다림)
  await rest('shift_changes', 'POST', { id: SC, company_id: C1, job_id: J, user_id: K, work_date: today, start_time: '10:00', end_time: '19:00', status: 'pending', created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e)))
    return p
  }
  const cardOf = (p, uid) => p.locator(`a[href="/admin/workers/${uid}"]`).first().locator('xpath=ancestor::*[contains(@class,"card")][1]')

  // ── 1. 우리 명단: W(우리 지원자)는 '새 계좌 M/D ›' · X(관계없는 회원)는 예전처럼 '계좌 등록'
  const a = await mk(A)
  await a.goto(`${D}/admin/workers`, { waitUntil: 'networkidle' })
  await a.locator('[data-roster-newacc]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const wCard = cardOf(a, W)
  const xCard = cardOf(a, X)
  const wLink = wCard.locator('[data-roster-newacc-link]')
  ok(`우리 지원자 W: '새 계좌 ${md(recent)} ›'`, one(await wLink.innerText().catch(() => '')) === `새 계좌 ${md(recent)} ›`, one(await wLink.innerText().catch(() => '')))
  ok('누르면 그 사람 화면의 계좌 줄로', (await wLink.getAttribute('href').catch(() => '')) === `/admin/workers/${W}#account-new`)
  const xText = one(await xCard.innerText().catch(() => ''))
  ok("관계없는 회원 X: '새 계좌'·날짜 없이 '계좌 등록' (예전 그대로)", (await xCard.count()) === 1 && (await xCard.locator('[data-roster-newacc]').count()) === 0 && xText.includes('계좌 등록') && !xText.includes('새 계좌'), xText.slice(-60))
  ok('계좌번호는 명단에 없음', !/6789/.test(one(await a.locator('main').innerText())))
  ok('명단 360px 옆으로 안 밀림', await noSide(a))
  // 넓은 화면 표도 같게
  const wide = await mk(A, { viewport: { width: 1280, height: 900 }, isMobile: false, hasTouch: false, deviceScaleFactor: 1 })
  await wide.goto(`${D}/admin/workers`, { waitUntil: 'networkidle' })
  await wide.locator('table [data-roster-newacc]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const rowOf = (uid) => wide.locator(`table tr:has(a[href="/admin/workers/${uid}"])`).first()
  ok('넓은 화면 표: W만 새 계좌 링크 · X는 등록', (await rowOf(W).locator('[data-roster-newacc-link]').count()) === 1 && (await rowOf(X).locator('[data-roster-newacc]').count()) === 0 && one(await rowOf(X).innerText().catch(() => '')).includes('등록'))
  if (SHOTS) {
    await wLink.scrollIntoViewIfNeeded().catch(() => {})
    await a.screenshot({ path: `${SHOTS}/487-roster-link.png` }).catch(() => {})
  }

  // ── 2. 누르면: 그 사람 화면 · 계좌 줄이 화면 안 · '전체 보기' 쪽이 번쩍 (amber 테두리 퍼짐)
  await wLink.click()
  await a.waitForURL(new RegExp(`/admin/workers/${W}#account-new$`), { timeout: 15000 }).catch(() => {})
  ok('그 사람 화면 #account-new 로', a.url().endsWith(`/admin/workers/${W}#account-new`), a.url())
  const flash = a.locator('#account-new [data-flash]').first()
  await flash.waitFor({ timeout: 8000 }).catch(() => {})
  const fs1 = await flash.evaluate((el) => { const r = el.getBoundingClientRect(); return { n: getComputedStyle(el).animationName, top: r.top, bottom: r.bottom, h: innerHeight, label: el.getAttribute('aria-label') } }).catch(() => ({}))
  ok("계좌 줄의 '전체 보기'가 번쩍", fs1.n === 'flash-ring' && /전체 보기/.test(fs1.label ?? ''), JSON.stringify(fs1))
  ok('계좌 줄이 화면 안 (가운데 쪽)', fs1.top > 40 && fs1.bottom < fs1.h - 40, JSON.stringify(fs1))
  const accRow = one(await a.locator('#account-new').innerText().catch(() => ''))
  ok(`'최근 변경 ${md(recent)}' 표시 · 번호는 가려져 있음`, accRow.includes(`최근 변경 ${md(recent)}`) && !accRow.includes('110123456789'), accRow)
  ok('상세 360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/487-detail-flash.png` }).catch(() => {})
  // 움직임 줄이기면 퍼지는 움직임 없이 테두리만
  const rm = await mk(A, { reducedMotion: 'reduce' })
  await rm.goto(`${D}/admin/workers/${W}#account-new`, { waitUntil: 'networkidle' })
  const rf = rm.locator('#account-new [data-flash]').first()
  await rf.waitFor({ timeout: 8000 }).catch(() => {})
  const rs = await rf.evaluate((el) => ({ n: getComputedStyle(el).animationName, o: getComputedStyle(el).outlineStyle })).catch(() => ({}))
  ok('움직임 줄이기면 테두리만', rs.n === 'none' && rs.o === 'solid', JSON.stringify(rs))
  // 바로 가기 없이 열면 번쩍이지 않음
  await rm.goto(`${D}/admin/workers/${W}`, { waitUntil: 'networkidle' })
  await rm.waitForTimeout(400)
  ok('그냥 열면 번쩍임 없음', (await rm.locator('[data-flash]').count()) === 0)

  // ── 3. 다른 회사 대표 M의 명단: 우리 근무자 W의 '새 계좌' 날짜가 보이지 않음 · W 화면에도 계좌 줄 없음
  const m = await mk(M)
  await m.goto(`${D}/admin/workers`, { waitUntil: 'networkidle' })
  await m.locator(`a[href="/admin/workers/${W}"]`).first().waitFor({ timeout: 15000 }).catch(() => {})
  const mw = cardOf(m, W)
  ok("다른 회사 명단: W는 '새 계좌' 없이 '계좌 등록'", (await mw.count()) === 1 && (await m.locator('[data-roster-newacc]').count()) === 0 && one(await mw.innerText().catch(() => '')).includes('계좌 등록'), one(await mw.innerText().catch(() => '')).slice(-50))
  await m.goto(`${D}/admin/workers/${W}#account-new`, { waitUntil: 'networkidle' })
  const mBody = one(await m.locator('main').innerText().catch(() => ''))
  ok('다른 회사: W 화면에 계좌 줄·최근 변경 없음', (await m.locator('#account-new').count()) === 0 && !mBody.includes('최근 변경'), mBody.slice(0, 60))

  // ── 4. 자료 분리 점검 13: 다른 회사 대표 M이 우리 공고·근무자에 서버 동작을 직접 부름
  await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const attOf = async (uid) => (await rest(`attendance?job_id=eq.${J}&user_id=eq.${uid}`)) ?? []
  const [wAtt0] = await attOf(W)
  const kAtt0 = (await attOf(K)).length
  const msgs0 = ((await rest(`messages?company_id=eq.${C1}`)) ?? []).length
  // 4-1 기록 추가 (K의 오늘 기록)
  await call(m, 'admin', 'addAttendance', [J], { user_id: K, work_date: today, clock_in: '09:00', clock_out: '18:00' })
  ok('다른 회사: 우리 공고에 기록 추가 막힘', (await attOf(K)).length === kAtt0)
  // 4-2 미출근 기록
  await call(m, 'admin', 'recordMissedClockIn', [J, K, today])
  ok('다른 회사: 미출근 기록 막힘', (await attOf(K)).length === kAtt0)
  // 4-3 출석 체크(시작)
  await call(m, 'admin', 'bulkClockIn', [J, today], { user_ids: [K] })
  ok('다른 회사: 출석 체크로 근무 시작 막힘', (await attOf(K)).length === kAtt0)
  // 4-4 골라서 근무 종료 (W는 지금 근무 중)
  await call(m, 'admin', 'bulkClockOutPicked', [J, today], { user_ids: [W] })
  let [wAtt] = await attOf(W)
  ok('다른 회사: 우리 근무자 골라서 종료 막힘', wAtt && wAtt.clock_out === wAtt0.clock_out, `${wAtt?.clock_out}`)
  // 4-5 근무시간 변경 현장 동의
  await call(m, 'admin', 'answerShiftByAdmin', [SC])
  let [sc] = await rest(`shift_changes?id=eq.${SC}`)
  ok('다른 회사: 근무시간 변경 현장 동의 막힘', sc?.status === 'pending', sc?.status)
  // 4-6 근무시간 답 재촉 (우리 근무자에게 글이 가지 않음)
  const r6 = await call(m, 'admin', 'remindShiftAnswer', [J, today, null])
  ok('다른 회사: 근무시간 답 재촉 막힘', r6.text.includes('공고를 찾을 수 없습니다') && ((await rest(`messages?company_id=eq.${C1}`)) ?? []).length === msgs0, String(r6.status))
  // 4-7 근무자 정보 고치기
  const r7 = await call(m, 'admin', 'updateWorker', [W, null], { name: '해킹487', phone: uw.phone })
  let [wNow] = await rest(`users?id=eq.${W}`)
  ok('다른 회사: 우리 근무자 정보 고치기 막힘', r7.text.includes('이 회사에 지원한 근무자가 아닙니다') && wNow.name === keep.name, wNow.name)
  // 4-8 빠른 평가
  await call(m, 'admin', 'rateQuick', [W, J], { score: '1' })
  const mRates = (await rest(`worker_ratings?user_id=eq.${W}&rater_id=eq.${M}`)) ?? []
  ok('다른 회사: 우리 공고로 빠른 평가 막힘', mRates.length === 0, String(mRates.length))
  // 4-9 회사 쿠키를 우리 회사로 바꿔도 막힘 (골라서 종료 · 현장 동의)
  await m.context().addCookies([{ name: 'hw_company', value: C1, url: D }])
  await call(m, 'admin', 'bulkClockOutPicked', [J, today], { user_ids: [W] })
  await call(m, 'admin', 'answerShiftByAdmin', [SC])
  ;[wAtt] = await attOf(W)
  ;[sc] = await rest(`shift_changes?id=eq.${SC}`)
  ok('쿠키를 우리 회사로 바꿔도 종료·동의 막힘', wAtt?.clock_out === wAtt0.clock_out && sc?.status === 'pending', `${wAtt?.clock_out} ${sc?.status}`)
  const mLogs = ((await rest('audit_logs')) ?? []).filter((l) => l.actor_id === M && (l.company_id === C1 || l.target_id === W))
  ok('다른 회사 대표의 우리 회사 기록 없음', mLogs.length === 0, mLogs.map((l) => l.action).join())

  // ── 5. 대조: 우리 대표는 빠른 평가를 할 수 있음
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await call(a, 'admin', 'rateQuick', [W, J], { score: '5' })
  // (가짜 DB는 onConflict를 모르고 새 줄을 더하므로 그중 5점이 있는지로 봄 · 실제 DB는 같은 줄을 고침)
  const aRates = (await rest(`worker_ratings?user_id=eq.${W}&job_id=eq.${J}&rater_id=eq.${A}`)) ?? []
  ok('대조: 우리 대표의 빠른 평가는 저장됨', aRates.some((r) => r.score === 5), aRates.map((r) => r.score).join())

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  // 가짜 DB는 테스트마다 초기화되지 않으므로 만든 자료를 지우고 바꾼 값을 되돌림
  for (const r of aRates) if (!rate0 || r.id !== rate0.id) await rest(`worker_ratings?id=eq.${r.id}`, 'DELETE')
  if (rate0) await rest(`worker_ratings?id=eq.${rate0.id}`, 'PATCH', { score: rate0.score, comment: rate0.comment })
  await rest(`shift_changes?id=eq.${SC}`, 'DELETE')
  await rest(`company_members?user_id=eq.${M}`, 'DELETE')
  await rest(`users?id=eq.${M}`, 'DELETE')
  await rest(`users?id=eq.${X}`, 'DELETE')
  await rest(`companies?id=eq.${C2}`, 'DELETE')
  await rest(`users?id=eq.${W}`, 'PATCH', keep)
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
