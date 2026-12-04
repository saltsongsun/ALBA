// 묶음 481 (정기 개선 2026-12-04 10:36 KST)
// 디자인·인터랙션 · 옆으로 미는 칩 줄(ChipInView): 고른 칩이 360px 화면 오른쪽 밖에 숨어 있으면 또렷한 곳까지 그 줄만 밀어 줌
//   근무자 명단 거르기('알림 꺼짐') · 지원자 정렬('성실한 순') · 근무자 '지난 근무' 회사 칩(여러 회사) — 처음엔 바로, 누르면 부드럽게
//   이미 보이면 그대로 · 페이지 위아래는 안 움직임 · 움직임 줄이기도 같은 자리 · 360px 옆으로 안 밀림
// 기능 · 회사 간 자료 분리 점검 9 (지원자 결정·문의): 우리 회사(C1) 소속이 아닌 다른 회사 대표가 서버 동작을 직접 불러도
//   모두 확정 · 한 명 확정/미선발 · 고른 사람 확정·보류 · 보류 · 대기 미선발 정리 · 번호로 추가 · 근무자 화면에서 확정 ·
//   공지 · 새 모집 알림 · 답장 · 모두 읽음이 모두 막힘 (지원·문의 그대로 · 기록 없음) · 대조: 같은 방법으로 우리 회사 대표는 됨
// node scripts/qa/batch481.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const AP = '33333333-0000-4000-8000-000000000011', APP2 = '11111111-0000-4000-8000-000000000012'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004810c2', M = 'aaaaaaaa-0000-4000-8000-0000004810a2'
// 근무자 '지난 근무' 회사 칩용 회사 셋 (이름이 길어 360px 한 줄을 넘김)
const HC = ['99999999-0000-4000-8000-0000004811c1', '99999999-0000-4000-8000-0000004811c2', '99999999-0000-4000-8000-0000004811c3']
const HJ = ['cccccccc-0000-4000-8000-0000004811f1', 'cccccccc-0000-4000-8000-0000004811f2', 'cccccccc-0000-4000-8000-0000004811f3']
const HA = ['eeeeeeee-0000-4000-8000-0000004811e1', 'eeeeeeee-0000-4000-8000-0000004811e2', 'eeeeeeee-0000-4000-8000-0000004811e3']
const HN = ['한빛행사기획481', '푸른무대이벤트481', '가람축제운영481']
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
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
const kst = (d = new Date()) => new Date(d.getTime() + 9 * 3600e3).toISOString().slice(0, 10)
// 줄 안에서 고른 칩이 또렷한 곳(끝 흐림 안쪽)에 다 보이는지 · 줄이 얼마나 밀렸는지
const chipState = (p, row, sel = '[aria-current]') =>
  p.evaluate(
    ({ row, sel }) => {
      const r = document.querySelector(row)
      const c = r?.querySelector(sel)
      if (!r || !c) return null
      const a = r.getBoundingClientRect(), b = c.getBoundingClientRect()
      const end = r.scrollLeft + r.clientWidth >= r.scrollWidth - 1
      return { left: b.left - a.left, right: a.right - b.right, scroll: Math.round(r.scrollLeft), end, over: r.scrollWidth > r.clientWidth + 1, text: c.textContent.trim(), y: Math.round(scrollY) }
    },
    { row, sel },
  )
// 끝 흐림(.fade-x)은 맨 앞에선 왼쪽이, 맨 끝에선 오른쪽이 없음 → 그때는 줄 끝에 붙어도 다 보임
const inView = (s) => !!s && (s.left >= 18 || (s.scroll === 0 && s.left >= 0)) && (s.right >= 18 || (s.end && s.right >= 0))

;(async () => {
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const [uap] = await rest(`users?id=eq.${AP}`)
  const [app0] = await rest(`applications?id=eq.${APP2}`)
  const at = new Date(Date.now() - 3600e3).toISOString()
  // 다른 회사 C2(확인됨) + 그 대표 M
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째481', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표481', phone: '01048100002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  // 우리 회사에 온 읽지 않은 문의 하나 (모두 읽음 점검용)
  await rest('messages', 'POST', { id: 48101, thread_user_id: W, sender_id: W, from_admin: false, company_id: C1, job_id: J, body: '문의481 내일 몇 시까지 가면 되나요?', read_at: null, created_at: new Date().toISOString() })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }

  // ── 1. 고른 칩이 화면 밖에 숨지 않게 ──
  const a = await mk(A)
  const FR = '[data-filter-row]'
  await a.goto(`${D}/admin/workers`, { waitUntil: 'networkidle' })
  let s = await chipState(a, FR)
  ok("명단 '전체'(이미 보임): 줄은 그대로 (안 밀림)", inView(s) && s.scroll === 0 && s.text === '전체', JSON.stringify(s))
  ok('고른 칩 표시(aria-current)는 하나만', (await a.locator(`${FR} [aria-current]`).count()) === 1)
  await a.goto(`${D}/admin/workers?f=nopush`, { waitUntil: 'networkidle' })
  await a.waitForTimeout(150)
  s = await chipState(a, FR)
  ok("'알림 꺼짐'을 고르고 열면: 그 칩이 또렷한 곳까지 밀려 보임 (처음엔 바로)", s?.over && inView(s) && s.scroll > 0 && s.text === '알림 꺼짐', JSON.stringify(s))
  ok('페이지 위아래는 그대로 (맨 위)', s?.y === 0)
  ok('360px 옆으로 안 밀림 (명단)', await noSide(a))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/481-filter.png`, clip: { x: 0, y: 0, width: 360, height: 420 } }).catch(() => {})

  // 지원자 정렬: '성실한 순'을 고르고 열면 보임 → 맨 앞으로 되돌려 둔 뒤 '경험 많은 순'을 누르면 부드럽게 따라감
  const SR = '[data-sort-chips]'
  await a.goto(`${D}/admin/jobs/${J}?tab=apps&sort=reliable`, { waitUntil: 'networkidle' })
  await a.waitForTimeout(150)
  s = await chipState(a, SR)
  ok("지원자 정렬 '성실한 순': 칩이 보임", s?.over && inView(s) && s.scroll > 0 && s.text === '성실한 순', JSON.stringify(s))
  await a.evaluate((sel) => { document.querySelector(sel).scrollLeft = 0 }, SR)
  // 누르기 (줄을 미리 밀지 않도록 화면 클릭 대신 그 칩을 바로 누름)
  await a.evaluate((sel) => [...document.querySelectorAll(`${sel} a`)].find((e) => e.textContent.trim() === '경험 많은 순').click(), SR)
  await a.waitForFunction((sel) => document.querySelector(`${sel} [aria-current]`)?.textContent.trim() === '경험 많은 순', SR, { timeout: 8000 }).catch(() => {})
  await a.waitForTimeout(700)
  s = await chipState(a, SR)
  ok("'경험 많은 순'을 누르면: 그 칩이 또렷한 곳으로 (부드럽게 밀림)", inView(s) && s.text === '경험 많은 순', JSON.stringify(s))
  await a.waitForURL(/sort=exp/, { timeout: 8000 }).catch(() => {})
  ok('주소도 바뀜 (sort=exp)', /sort=exp/.test(a.url()))
  ok('360px 옆으로 안 밀림 (지원자)', await noSide(a))
  // 움직임 줄이기: 같은 자리 (바로)
  const ar = await mk(A, { reducedMotion: 'reduce' })
  await ar.goto(`${D}/admin/workers?f=nopush`, { waitUntil: 'networkidle' })
  await ar.waitForTimeout(150)
  s = await chipState(ar, FR)
  ok("움직임 줄이기: '알림 꺼짐'도 보임", inView(s) && s.scroll > 0, JSON.stringify(s))
  await ar.close()

  // 근무자 '지난 근무' 회사 칩 (여러 회사)
  const past = kst(new Date(Date.now() - 3 * 864e5))
  const [t1] = await rest(`attendance?job_id=eq.${J}&user_id=eq.${W}`)
  for (let i = 0; i < 3; i++) {
    await rest('companies', 'POST', { ...c1, id: HC[i], company_name: HN[i], seal_image: null, join_code: null, created_at: at })
    const jx = { ...j0, id: HJ[i], company_id: HC[i], company: { company_name: HN[i] }, title: `지난 행사 ${i + 1}`, start_date: past, end_date: past, applications: [], required_docs: [] }
    await rest('jobs', 'POST', jx)
    await rest('attendance', 'POST', { ...t1, id: HA[i], job_id: HJ[i], company_id: HC[i], work_date: past, clock_in: `${past}T00:00:00Z`, clock_out: `${past}T09:00:00Z`, paid: true, job: jx })
  }
  const w = await mk(W)
  const HR = '[data-history-companies]'
  await w.goto(`${D}/me/history?co=${HC[2]}`, { waitUntil: 'networkidle' })
  await w.waitForTimeout(150)
  s = await chipState(w, HR)
  ok(`근무자 지난 근무: 마지막 회사 '${HN[2]}'를 고르면 그 칩이 보임`, s?.over && inView(s) && s.scroll > 0 && s.text.includes(HN[2]), JSON.stringify(s))
  ok('360px 옆으로 안 밀림 (지난 근무)', await noSide(w))
  if (SHOTS) await w.screenshot({ path: `${SHOTS}/481-history.png`, clip: { x: 0, y: 0, width: 360, height: 420 } }).catch(() => {})
  // '전체'를 누르면 맨 앞으로 따라옴
  await w.evaluate((sel) => document.querySelector(`${sel} a`).click(), HR)
  await w.waitForFunction((sel) => document.querySelector(`${sel} [aria-current]`)?.textContent.includes('전체'), HR, { timeout: 8000 }).catch(() => {})
  await w.waitForTimeout(700)
  s = await chipState(w, HR)
  ok("'전체'를 누르면 줄이 맨 앞으로", inView(s) && s.scroll === 0 && s.text.includes('전체'), JSON.stringify(s))
  for (let i = 0; i < 3; i++) {
    await rest(`attendance?id=eq.${HA[i]}`, 'DELETE')
    await rest(`jobs?id=eq.${HJ[i]}`, 'DELETE')
  }

  // ── 2. 회사 간 자료 분리 점검 9 (다른 회사 대표 M이 서버 동작을 직접) ──
  const names = [
    ['admin', 'approveAllApplied'], ['admin', 'decideApplication'], ['admin', 'holdApplication'], ['admin', 'decideSelected'], ['admin', 'holdSelected'],
    ['admin', 'rejectWaiting'], ['admin', 'addWorkerToJob'], ['admin', 'assignWorkerToJob'],
    ['chat', 'announceToJob'], ['chat', 'inviteToJob'], ['chat', 'replyInquiry'], ['chat', 'sendReply'], ['chat', 'markAllInquiriesRead'],
  ]
  ok('점검 준비: 서버 주소를 찾음', names.every(([f, n]) => !!idOf(f, n)), names.filter(([f, n]) => !idOf(f, n)).map(([, n]) => n).join(','))
  const m = await mk(M)
  await m.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  const appNow = async () => ((await rest(`applications?id=eq.${APP2}`)) ?? [])[0]
  await call(m, 'admin', 'approveAllApplied', [J])
  await call(m, 'admin', 'decideApplication', [APP2, 'approved'])
  await call(m, 'admin', 'decideApplication', [APP2, 'rejected'])
  let x = await appNow()
  ok('우리 지원자를 모두 확정·한 명 확정/미선발 하려 해도 그대로 (대기)', x?.status === 'applied' && x?.decided_at == null, x?.status)
  await call(m, 'admin', 'holdApplication', [APP2, true])
  await call(m, 'admin', 'holdSelected', [J], { app: [APP2] })
  await call(m, 'admin', 'holdSelected', ['dashboard'], { app: [APP2] })
  x = await appNow()
  ok('보류(한 명 · 고른 사람 · 대시보드)도 그대로', (x?.held_at ?? null) === null)
  await call(m, 'admin', 'decideSelected', [J, 'approved'], { app: [APP2] })
  await call(m, 'admin', 'decideSelected', ['dashboard', 'rejected'], { app: [APP2] })
  ok('고른 사람 확정·미선발(공고 · 대시보드)도 그대로', (await appNow())?.status === 'applied')
  await call(m, 'admin', 'rejectWaiting', [J, true])
  const [j1] = await rest(`jobs?id=eq.${J}`)
  ok('대기자 미선발 정리 + 모집 마감도 그대로 (대기 · 공고 상태)', (await appNow())?.status === 'applied' && j1?.status === j0.status, j1?.status)
  const appsBefore = ((await rest(`applications?job_id=eq.${J}`)) ?? []).length
  await call(m, 'admin', 'addWorkerToJob', [J], { phone: uap.phone })
  await call(m, 'admin', 'assignWorkerToJob', [AP], { job_id: J })
  const appsAfter = (await rest(`applications?job_id=eq.${J}`)) ?? []
  ok('번호로 추가 · 근무자 화면에서 확정도 그대로 (지원 수 · 대기)', appsAfter.length === appsBefore && (await appNow())?.status === 'applied', `${appsBefore}→${appsAfter.length}`)
  const r1 = await call(m, 'chat', 'announceToJob', [J, {}], { body: '위조481 공지', target: 'all' })
  const r2 = await call(m, 'chat', 'inviteToJob', [J, {}], { uid: [W, AP] })
  const r3 = await call(m, 'chat', 'replyInquiry', [W, {}], { body: '위조481 답장' })
  await call(m, 'chat', 'sendReply', [W, '위조481 한 번에'])
  await call(m, 'chat', 'markAllInquiriesRead', [])
  const msgs = (await rest('messages')) ?? []
  ok('우리 확정자에게 공지 · 새 모집 알림 · 답장을 보내려 해도 안 감', !msgs.some((g) => String(g.body).includes('위조481') || (g.sender_id === M)), msgs.filter((g) => g.sender_id === M).map((g) => g.body).join('|'))
  ok('막힌 이유를 알려 줌 (공고 없음 · 우리 회사 근무자 아님)', /공고를 찾을 수 없습니다/.test(r1.text) && /공고를 찾을 수 없습니다/.test(r2.text) && /이 회사에 문의하거나 지원한 근무자가 아닙니다/.test(r3.text))
  ok('우리 회사 문의를 모두 읽음으로 바꾸려 해도 그대로 (안 읽음)', msgs.find((g) => g.id === 48101)?.read_at == null)
  const logs = ((await rest('audit_logs')) ?? []).filter((l) => l.actor_id === M)
  ok('다른 회사 대표 이름으로 남은 기록 없음', logs.length === 0, JSON.stringify(logs.map((l) => l.action)))

  // ── 3. 대조: 같은 방법으로 우리 회사 대표는 됨 ──
  await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  await call(a, 'admin', 'holdApplication', [APP2, true])
  ok('대조: 우리 회사 대표는 보류가 됨', !!(await appNow())?.held_at)
  await call(a, 'admin', 'holdApplication', [APP2, false])
  ok('대조: 보류 풀기도 됨 (원래대로)', (await appNow())?.held_at == null && (await appNow())?.status === 'applied')
  await call(a, 'chat', 'markAllInquiriesRead', [])
  ok('대조: 우리 회사 대표는 모두 읽음이 됨', ((await rest('messages?id=eq.48101')) ?? [])[0]?.read_at != null)
  await rest('messages?id=eq.48101', 'DELETE')
  await rest(`applications?id=eq.${APP2}`, 'PATCH', { status: app0.status, held_at: app0.held_at ?? null, decided_at: app0.decided_at ?? null })

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch481: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
