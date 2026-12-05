// 묶음 495 (정기 개선 2026-12-06 05:35 KST)
// 기능 · 인사이트(최고 관리자): 이름이 없던 화면도 이름표 ('/admin/weekly' → '주간 근무 · 주휴' 등) · 앱에 없는 주소는 회색 주소 + '없는 주소' 표 ·
//   위쪽 알림에 '없는 주소로 들어온 기록 n번 · '/jobs' 외 n곳 (공유된 링크나 버튼 주소를 확인해 보세요)'
// 디자인 · 근무자 '내 근무' > '이번 주' 칸을 누르면 그 근무 카드로 부드럽게 내려간 뒤 테두리가 짧게 한 번 퍼짐 (0.3초 기다렸다 0.3초 · 움직임 줄이기면 없음)
// 자료 분리 점검 21 (내려받기·인쇄·사진·달력 주소를 직접 쳐서 들어올 때):
//   다른 회사 관리자: 단체방 대화 저장 · 정산 CSV · 서류 PDF · 종이 출석부/계약서/증명서/명세서 · 얼굴 사진(확인 전 회사) 모두 막힘
//   다른 근무자: 남의 달력 파일(.ics) · 남의 단체방 대화 저장 · 남의 얼굴 사진 막힘
//   대조: 그 회사 관리자 · 근무자 본인은 열림 (검사가 헛돌지 않게)
// node scripts/qa/batch495.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099', WDOC = 'dddddddd-0000-4000-8000-000000000005'
const id = (p, n) => `${p}-0000-4000-8000-${(0x4950000 + n).toString(16).padStart(12, '0')}`
// C2: 확인된 둘째 회사(대표 M) · C3: 아직 확인 전 셋째 회사(대표 U) · N: 우리 회사(C1) 보통 관리자 · P: 새 근무자 · Q: 어디에도 지원 안 한 근무자
const [C2, C3] = [1, 2].map((n) => id('99999999', n))
const [M, N, U] = [1, 2, 3].map((n) => id('aaaaaaaa', n))
const [P, Q] = [1, 2].map((n) => id('bbbbbbbb', n))
const [JA, JM, JW] = [1, 2, 3].map((n) => id('cccccccc', n))
const [PA, PM, PW] = [1, 2, 3].map((n) => id('11111111', n))
const SESS = ['qa495-1', 'qa495-2', 'qa495-3']
const tiny = '/9j/4AAQSkZJRgABAQEASABIAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
// 주소를 직접 부름 (로그인한 사람으로 · 넘겨주기는 따라가지 않음)
const get = async (uid, path) => {
  const r = await fetch(`${D}${path}`, { headers: { cookie: `alba_session=${cookie(uid)}` }, redirect: 'manual' })
  const type = r.headers.get('content-type') ?? ''
  const body = /text|json|calendar|html/.test(type) ? await r.text() : `[${(await r.arrayBuffer()).byteLength} bytes]`
  return { status: r.status, type, body, loc: r.headers.get('location') ?? '' }
}

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const wName = uw.name, wPhone = uw.phone
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째495', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4951', created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째495', verified: false, seal_image: null, business_no: null, join_code: 'ZZZZ4952', created_at: at })
  for (const [uid, name, phone, co, role] of [[M, '둘째대표495', '01049500003', C2, 'owner'], [N, '우리관리자495', '01049500004', C1, 'admin'], [U, '셋째대표495', '01049500005', C3, 'owner']]) {
    await rest('users', 'POST', { ...ua, id: uid, name, phone, is_super: false })
    await rest('company_members', 'POST', { company_id: co, user_id: uid, role, created_at: at })
  }
  for (const [uid, name, phone] of [[P, '사구오', '01049500001'], [Q, '사구큐', '01049500002']]) {
    await rest('users', 'POST', { ...uw, id: uid, name, phone, nickname: null, photo_at: at, careers: [], created_at: '2026-09-01T00:00:00Z' })
    await rest('user_photos', 'POST', { user_id: uid, data: tiny, updated_at: at })
  }
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  // P의 이번 주: 이틀 뒤 우리 회사(확정 · 다음 근무 큰 카드) · 사흘 뒤 우리 회사(확정 대기) · 나흘 뒤 둘째 회사(확정 · 예정된 근무 목록)
  const jobs = [
    [JA, PA, C1, '이번주 행사A495', kday(2), 'approved'],
    [JW, PW, C1, '이번주 대기W495', kday(3), 'applied'],
    [JM, PM, C2, '둘째회사 행사495', kday(4), 'approved'],
  ]
  for (const [jid, aid, co, title, date, status] of jobs) {
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: co === C2 ? '둘째495' : c1.company_name }, title, status: 'open', start_date: date, end_date: date, pay_day: null, applications: [], attendance: [], created_at: at })
    const [full] = await rest(`jobs?id=eq.${jid}`)
    await rest('applications', 'POST', { id: aid, job_id: jid, user_id: P, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: status === 'approved' ? at : null, created_at: at, job: full, user: { id: P, name: '사구오', phone: '01049500001' } })
  }
  // 인사이트: 앱에 있는 화면(이름 없던 '/admin/weekly') · 앱에 없는 주소('/jobs' 40번, '/me/old495' 1번)
  let evId = 4950000
  const ev = (session, path, prev = null) => rest('usage_events', 'POST', { id: evId++, at: new Date().toISOString(), session, role: 'worker', gender: null, age_band: null, path, prev, kind: 'view', ms: null, depth: null, label: null })
  for (let i = 0; i < 40; i++) await ev(SESS[i % 3], '/jobs', i % 3 === 0 ? '/' : null)
  for (const s of SESS) await ev(s, '/admin/weekly')
  await ev(SESS[0], '/me/old495')

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  try {
    // ── 1. 인사이트 (최고 관리자 A) ──
    const a = await mk(A)
    await a.goto(`${D}/admin/insights`, { waitUntil: 'networkidle' })
    const main = one(await a.locator('main').innerText())
    const unk = a.locator('[data-unknown-screen="/jobs"]').first()
    ok("앱에 없는 주소 '/jobs'는 회색 주소 + '없는 주소' 표", (await unk.count()) === 1 && one(await unk.innerText()) === '/jobs 없는 주소', one(await unk.innerText().catch(() => '')))
    const tone = await unk.evaluate((el) => ({ addr: getComputedStyle(el.firstElementChild).fontWeight, badge: el.lastElementChild.className })).catch(() => null)
    ok("주소는 보통 굵기 · 표는 주황 작은 딱지", !!tone && Number(tone.addr) === 400 && tone.badge.includes('bg-amber-50') && tone.badge.includes('text-amber-700'), JSON.stringify(tone))
    ok("이름 없던 화면 '/admin/weekly' → '주간 근무 · 주휴' (없는 주소로 보지 않음)", main.includes('주간 근무 · 주휴') && (await a.locator('[data-unknown-screen="/admin/weekly"]').count()) === 0)
    const hint = main.match(/없는 주소로 들어온 기록 (\d+)번 · '([^']+)'( 외 (\d+)곳)? \(공유된 링크나 버튼 주소를 확인해 보세요\)/)
    ok("위쪽 알림 '없는 주소로 들어온 기록 n번 · '/jobs' 외 n곳'", !!hint && Number(hint[1]) >= 41 && hint[2] === '/jobs' && Number(hint[4] ?? 0) >= 1, hint?.[0] ?? '')
    ok('예전 이름은 그대로 (홈 · 알바 찾기)', main.includes('홈 · 알바 찾기'))
    ok('인사이트 360px 옆으로 안 밀림', await noSide(a))
    if (SHOTS) {
      const s = await mk(A, { deviceScaleFactor: 2 })
      await s.goto(`${D}/admin/insights`, { waitUntil: 'networkidle' })
      await s.addStyleTag({ content: '[data-bottom-nav],[data-admin-tabbar]{visibility:hidden!important}' })
      const h = s.getByText('없는 주소로 들어온 기록').first()
      await h.scrollIntoViewIfNeeded().catch(() => {})
      await s.screenshot({ path: `${SHOTS}/495-insights-hint.png` }).catch(() => {})
      await s.locator('[data-unknown-screen="/jobs"]').first().evaluate((el) => el.closest('table,ol,ul,section')?.scrollIntoView({ block: 'start' })).catch(() => {})
      await s.waitForTimeout(300)
      await s.screenshot({ path: `${SHOTS}/495-insights-unknown.png` }).catch(() => {})
      await s.context().close()
    }
    await a.context().close()
    const ni = await get(N, '/admin/insights')
    ok('보통 관리자 N은 인사이트를 못 봄 (예전 그대로)', !ni.body.includes('없는 주소로 들어온 기록') && !ni.body.includes('data-unknown-screen'))

    // ── 2. 이번 주 칸 → 근무 카드 테두리 ──
    const p = await mk(P)
    await p.goto(`${D}/me`, { waitUntil: 'networkidle' })
    const lands = await p.$$eval('[data-target-land]', (els) => els.map((e) => e.id))
    ok('다음 근무 큰 카드 · 대기 카드 · 예정된 근무 카드에 표시', [`work-${PA}`, `wait-${PW}`, `work-${PM}`].every((x) => lands.includes(x)), lands.join(','))
    const chip = p.locator(`[data-week] a[href="#work-${PM}"]`)
    ok('이번 주 칸에 둘째 회사 근무(나흘 뒤) 칸이 있음', (await chip.count()) === 1)
    await chip.click()
    await p.waitForTimeout(120)
    const an = await p.evaluate((x) => {
      const el = document.getElementById(x)
      const cs = getComputedStyle(el)
      return { target: el.matches(':target'), name: cs.animationName, dur: cs.animationDuration, delay: cs.animationDelay }
    }, `work-${PM}`)
    ok('누른 칸의 근무 카드가 대상 · 테두리 0.3초 (0.3초 기다렸다)', an.target && an.name.includes('flash-ring') && an.dur === '0.3s' && an.delay === '0.3s', JSON.stringify(an))
    await p.waitForTimeout(900)
    const vis = await p.evaluate((x) => { const r = document.getElementById(x).getBoundingClientRect(); return r.top >= 0 && r.top < innerHeight }, `work-${PM}`)
    ok('그 카드가 화면 안으로 내려옴', vis)
    await p.locator(`[data-week] a[href="#wait-${PW}"]`).click()
    await p.waitForTimeout(120)
    const aw = await p.evaluate((x) => { const el = document.getElementById(x); return { target: el.matches(':target'), name: getComputedStyle(el).animationName } }, `wait-${PW}`)
    ok('대기 칸 → 대기 카드도 같은 테두리', aw.target && aw.name.includes('flash-ring'), JSON.stringify(aw))
    ok("예전 고리(target:ring-2)는 그대로", (await p.locator(`#work-${PM}`).getAttribute('class')).includes('target:ring-2'))
    ok('내 근무 360px 옆으로 안 밀림', await noSide(p))
    const r = await mk(P, { reducedMotion: 'reduce' })
    await r.goto(`${D}/me#work-${PM}`, { waitUntil: 'networkidle' })
    const rn = await r.evaluate((x) => { const el = document.getElementById(x); const cs = getComputedStyle(el); return { target: el.matches(':target'), name: cs.animationName, dur: cs.animationDuration } }, `work-${PM}`)
    ok('움직임 줄이기면 퍼지는 움직임 없음', rn.target && (rn.name === 'none' || parseFloat(rn.dur) <= 0.01), JSON.stringify(rn))
    await r.context().close()
    const other = await p.evaluate(() => getComputedStyle(document.querySelector('[data-week]')).animationName)
    ok('다른 곳에는 테두리 움직임 없음', !other.includes('flash-ring'), other)
    if (SHOTS) {
      const s = await mk(P, { deviceScaleFactor: 2 })
      await s.goto(`${D}/me`, { waitUntil: 'networkidle' })
      await s.addStyleTag({ content: '[data-bottom-nav]{visibility:hidden!important}' })
      await s.locator('[data-week]').scrollIntoViewIfNeeded()
      await s.screenshot({ path: `${SHOTS}/495-week-before.png` }).catch(() => {})
      await s.locator(`[data-week] a[href="#work-${PM}"]`).click()
      await s.waitForTimeout(470)
      await s.screenshot({ path: `${SHOTS}/495-week-land.png` }).catch(() => {})
      await s.context().close()
    }
    await p.context().close()

    // ── 3. 자료 분리 점검 21 ──
    const hasW = (x) => x.body.includes(wName) || x.body.includes(wPhone)
    // 3-1 단체방 대화 저장 (관리자)
    const mRoom = await get(M, `/admin/chat/room/${J}/export`)
    ok('둘째 회사 대표 M: 우리 회사 단체방 대화 저장 막힘', mRoom.status !== 200 && !mRoom.body.includes(base.title), `${mRoom.status}`)
    const mRoomOwn = await get(M, `/admin/chat/room/${JM}/export`)
    ok('대조: M은 자기 회사 단체방 대화는 저장됨', mRoomOwn.status === 200 && mRoomOwn.body.includes('둘째회사 행사495'), `${mRoomOwn.status}`)
    const nRoom = await get(N, `/admin/chat/room/${JM}/export`)
    ok('우리 회사 관리자 N: 둘째 회사 단체방 대화 저장 막힘', nRoom.status !== 200 && !nRoom.body.includes('둘째회사 행사495'), `${nRoom.status}`)
    // 3-2 정산 CSV
    const mCsv = await get(M, `/admin/export/settlement?job=${J}`)
    ok('M: 우리 회사 공고 정산 CSV 막힘 (공고를 찾을 수 없음)', mCsv.status === 404 && !hasW(mCsv), `${mCsv.status} ${mCsv.body.slice(0, 30)}`)
    const nCsv = await get(N, `/admin/export/settlement?job=${J}`)
    ok('대조: N은 그 공고를 찾음 (명단 잠금 화면으로)', nCsv.status === 303 && nCsv.loc.includes('unlock=csv'), `${nCsv.status} ${nCsv.loc}`)
    // 3-3 서류 PDF (다른 회사 서류 번호를 직접 넣어도)
    const mPdf = await get(M, `/admin/docs/pdf?id=${WDOC}`)
    ok('M: 우리 회사 서류 PDF 막힘', mPdf.status === 404 && !mPdf.type.includes('pdf'), `${mPdf.status} ${mPdf.type}`)
    const nPdf = await get(N, `/admin/docs/pdf?id=${WDOC}`)
    ok('대조: N은 그 서류 PDF를 받음', nPdf.status === 200 && nPdf.type.includes('pdf'), `${nPdf.status} ${nPdf.type}`)
    // 3-4 종이 서류 (출석부·계약서·증명서·명세서)
    for (const path of [`/print/roster/${J}`, `/print/contract/${J}`, `/print/cert/${J}/${W}`, `/print/payslip/${J}`, `/print/payslip/${J}/${W}`]) {
      const x = await get(M, path)
      ok(`M: ${path.replace(/[0-9a-f-]{36}/g, '…')} 에 근무자 이름·번호 없음`, !hasW(x), `${x.status}`)
    }
    const nRoster = await get(N, `/print/roster/${J}`)
    ok('대조: N의 종이 출석부에는 근무자 이름이 있음', nRoster.status === 200 && nRoster.body.includes(wName), `${nRoster.status}`)
    // 3-5 얼굴 사진
    const uq = await get(U, `/photo/${Q}`)
    ok('확인 전 회사 대표 U: 지원 안 한 근무자 사진 막힘', uq.status === 404, `${uq.status}`)
    const up = await get(U, `/photo/${P}`)
    ok('U: 다른 회사에 지원한 근무자 사진도 막힘', up.status === 404, `${up.status}`)
    const wq = await get(W, `/photo/${Q}`)
    ok('다른 근무자 W: 남의 사진 막힘', wq.status === 404, `${wq.status}`)
    const qq = await get(Q, `/photo/${Q}`)
    const mp = await get(M, `/photo/${P}`)
    ok('대조: 본인 Q · P가 지원한 회사 대표 M은 사진이 보임', qq.status === 200 && qq.type.includes('image') && mp.status === 200 && mp.type.includes('image'), `${qq.status} ${mp.status}`)
    // 3-6 근무자: 달력 파일 · 단체방 대화 저장
    const wCal = await get(W, `/me/calendar/${PA}`)
    ok('다른 근무자 W: P의 달력 파일(.ics) 막힘', wCal.status === 404 && !wCal.body.includes('이번주 행사A495'), `${wCal.status}`)
    const mCal = await get(M, `/me/calendar/${PM}`)
    ok('관리자 M도 근무자 달력 파일 주소로는 못 받음', mCal.status === 404 && !mCal.body.includes('둘째회사 행사495'), `${mCal.status}`)
    const pCal = await get(P, `/me/calendar/${PA}`)
    ok('대조: P 본인은 달력 파일을 받음', pCal.status === 200 && pCal.type.includes('calendar') && pCal.body.includes('이번주 행사A495'), `${pCal.status} ${pCal.type}`)
    const pWaitCal = await get(P, `/me/calendar/${PW}`)
    ok('확정 전(대기) 근무는 본인도 달력 파일 없음 (예전 그대로)', pWaitCal.status === 404, `${pWaitCal.status}`)
    const wRoom = await get(W, `/me/chat/room/${JM}/export`)
    ok('다른 근무자 W: P의 단체방 대화 저장 막힘', wRoom.status !== 200 && !wRoom.body.includes('둘째회사 행사495'), `${wRoom.status}`)
    const pwRoom = await get(P, `/me/chat/room/${JW}/export`)
    ok('확정 전(대기) 공고 단체방은 P도 저장 못 함', pwRoom.status !== 200, `${pwRoom.status}`)
    const pRoom = await get(P, `/me/chat/room/${JM}/export`)
    ok('대조: P 본인은 확정된 단체방 대화를 저장함', pRoom.status === 200 && pRoom.body.includes('둘째회사 행사495'), `${pRoom.status}`)
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of [PA, PM, PW]) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of [JA, JM, JW]) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const x of [P, Q]) await rest(`user_photos?user_id=eq.${x}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C2}&user_id=eq.${M}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C1}&user_id=eq.${N}`, 'DELETE')
    await rest(`company_members?company_id=eq.${C3}&user_id=eq.${U}`, 'DELETE')
    for (const u of [M, N, U, P, Q]) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of [C2, C3]) await rest(`companies?id=eq.${c}`, 'DELETE')
    const evs = ((await rest('usage_events')) ?? []).filter((e) => SESS.includes(e.session) || (e.id >= 4950000 && e.id < 4950100))
    for (const e of evs) await rest(`usage_events?id=eq.${e.id}`, 'DELETE')
    const logs = ((await rest('audit_logs')) ?? []).filter((l) => [P, Q, M, N, U, JA, JM, JW].some((x) => JSON.stringify(l).includes(x)) || (l.actor_id === N && /doc\.pdf|export/.test(l.action ?? '')))
    for (const l of logs) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE')
    const left = [
      ...((await rest(`applications?id=in.(${[PA, PM, PW].join(',')})`)) ?? []),
      ...((await rest(`jobs?id=in.(${[JA, JM, JW].join(',')})`)) ?? []),
      ...((await rest(`users?id=in.(${[M, N, U, P, Q].join(',')})`)) ?? []),
      ...((await rest(`user_photos?user_id=in.(${P},${Q})`)) ?? []),
      ...((await rest(`company_members?user_id=in.(${M},${N},${U})`)) ?? []),
      ...((await rest(`companies?id=in.(${C2},${C3})`)) ?? []),
      ...((await rest('usage_events')) ?? []).filter((e) => SESS.includes(e.session)),
    ]
    ok('정리: 만든 자료가 남지 않음', left.length === 0, String(left.length))
  }
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED')
  process.exit(fails ? 1 : 0)
})()
