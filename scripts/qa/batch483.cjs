// 묶음 483 (정기 개선 2026-12-04 16:36 KST)
// 디자인·인터랙션 · 탭 밑줄 미끄러짐(TabSlide): 공고 화면 탭(지원자·출퇴근·정산·서류)과 외주 탭(견적 요청·대금 지급·업체)을 바꾸면
//   밑줄이 옛 탭에서 새 탭으로 0.25초 미끄러짐 · 그동안만 진짜 밑줄을 숨김 · 끝나면 그대로 · 처음 열 때·움직임 줄이기면 안 움직임 · 360px 옆으로 안 밀림
// 기능 · 회사 간 자료 분리 점검 11 (현장 운영 · 관리자 가입 승인 · 단체방 공지): 다른 회사 대표가 서버 동작을 직접 불러도
//   서류 보내기 · 행사 종료 · 내일 안내 · 공고 복사 · 행사 취소 · 시각 한꺼번에 고치기 · 출근 승인 · 고침 요청 결정 · 한꺼번에 퇴근 · 근무시간 바꾸기 ·
//   계좌 요청 · 계약서 받음 · 서류 다시 받기 · 평가 지우기 · 관리자 가입 승인 · 단체방 공지 내리기·다시 알림이 모두 막힘
//   초대 코드 바꾸기는 자기 회사 것만 · 대조: 같은 방법으로 우리 회사 대표는 됨
// node scripts/qa/batch483.cjs <default 앱> <default 가짜> <shots>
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
const WAPP = '11111111-0000-4000-8000-000000000008', ATT = 'eeeeeeee-0000-4000-8000-000000000006'
const DOC = 'dddddddd-0000-4000-8000-000000000004', DOC_SIGNED = 'dddddddd-0000-4000-8000-000000000005'
const RATING = '22222222-0000-4000-8000-000000000009'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004830c2', M = 'aaaaaaaa-0000-4000-8000-0000004830a2'
const JU = 'bbbbbbbb-0000-4000-8000-0000004830b1' // 우리 회사(C1)에 관리자 가입을 신청한 사람
const PIN = '77777777-0000-4000-8000-000000048301' // 우리 공고 단체방 고정 공지
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = async (p) => ((await rest(p)) ?? [])[0]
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

;(async () => {
  const today = kst()
  const nowIso = new Date().toISOString(), at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  // 다른 회사 C2(확인됨) + 그 대표 M
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째483', verified: true, seal_image: null, join_code: 'ZZZZ4831', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표483', phone: '01048300002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  // 우리 회사에 관리자 가입 신청 하나 · 우리 공고 단체방 고정 공지 하나 · 우리 회사 초대 코드
  await rest('users', 'POST', { ...uw, id: JU, name: '신청자483', phone: '01048300003', role: 'worker' })
  await rest('company_join_requests', 'POST', { company_id: C1, user_id: JU, created_at: nowIso })
  await rest('job_chat', 'POST', { id: PIN, job_id: J, company_id: C1, sender_id: A, from_admin: true, body: '고정 공지483 · 정문 앞 집결', pinned_at: nowIso, created_at: nowIso, sender: { name: ua.name } })
  await rest(`companies?id=eq.${C1}`, 'PATCH', { join_code: 'AAAA4830' })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    // 밑줄 미끄러짐 기록: 탭 줄에 data-tab-sliding이 붙는 순간의 막대 모양 (처음 열 때부터)
    await ctx.addInitScript(() => {
      window.__slides = []
      new MutationObserver((ms) => {
        for (const m of ms) {
          const el = m.target
          if (m.attributeName === 'data-tab-sliding' && !el.hasAttribute('data-tab-sliding')) {
            // 밑줄을 다시 켠 순간: 막대가 아직 보여야 함 (진짜 밑줄이 나타나는 동안 빈틈 없게)
            const bar = el.querySelector('[data-tab-slide]')
            window.__ends = (window.__ends ?? []).concat(bar?.style.opacity ?? '')
            continue
          }
          if (m.attributeName !== 'data-tab-sliding') continue
          const bar = el.querySelector('[data-tab-slide]')
          const cur = el.querySelector('[aria-current]')
          const others = [...el.querySelectorAll('a:not([aria-current])')].map((x) => getComputedStyle(x).borderBottomColor)
          window.__slides.push({ row: el.hasAttribute('data-job-tabs') ? 'job' : 'other', transition: bar?.style.transition ?? '', opacity: bar?.style.opacity ?? '', curBorder: cur ? getComputedStyle(cur).borderBottomColor : '', othersClear: others.every((c) => c === 'rgba(0, 0, 0, 0)') })
        }
      }).observe(document, { attributes: true, subtree: true, attributeFilter: ['data-tab-sliding'] })
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const slides = (p) => p.evaluate(() => window.__slides)
  const clickTab = (p, row, re) => p.evaluate(({ row, re }) => [...document.querySelectorAll(`${row} a`)].find((e) => new RegExp(re).test(e.textContent.trim())).click(), { row, re })
  const barState = (p, row) =>
    p.evaluate((row) => {
      const r = document.querySelector(row), bar = r?.querySelector('[data-tab-slide]'), cur = r?.querySelector('[aria-current]')
      if (!r || !bar || !cur) return null
      return { sliding: r.hasAttribute('data-tab-sliding'), opacity: getComputedStyle(bar).opacity, cur: cur.textContent.trim(), border: getComputedStyle(cur).borderBottomColor, n: r.querySelectorAll('[aria-current]').length }
    }, row)

  // ── 1. 탭 밑줄 미끄러짐 ──
  const a = await mk(A)
  const JT = '[data-job-tabs]'
  await a.goto(`${D}/admin/jobs/${J}?tab=apps`, { waitUntil: 'networkidle' })
  let s = await barState(a, JT)
  ok('공고 탭: 고른 탭 표시(aria-current)는 하나 · 지원자', s?.n === 1 && /^지원자/.test(s.cur), JSON.stringify(s))
  ok('처음 열 때는 밑줄이 안 움직임 (막대 숨김 · 진짜 밑줄 그대로)', (await slides(a)).length === 0 && s?.opacity === '0' && !s.sliding && s.border === 'rgb(25, 31, 40)', JSON.stringify(s))
  await clickTab(a, JT, '^정산')
  await a.waitForURL(/tab=pay/, { timeout: 10000 }).catch(() => {})
  await a.waitForFunction((row) => /^정산/.test(document.querySelector(`${row} [aria-current]`)?.textContent.trim() ?? ''), JT, { timeout: 10000 }).catch(() => {})
  await a.waitForTimeout(600)
  let sl = await slides(a)
  ok("'정산'을 누르면: 밑줄이 옛 탭에서 미끄러짐 (0.25초 · 그동안 진짜 밑줄은 숨김)", sl.length >= 1 && sl.every((x) => x.row === 'job') && /250ms/.test(sl[0].transition) && sl[0].opacity === '1' && sl[0].curBorder === 'rgba(0, 0, 0, 0)' && sl[0].othersClear, JSON.stringify(sl))
  const ends = await a.evaluate(() => window.__ends ?? [])
  ok('밑줄을 다시 켜는 순간에도 막대가 그 위에 있음 (밑줄이 잠깐 비지 않음)', ends.length >= 1 && ends.every((o) => o === '1'), JSON.stringify(ends))
  s = await barState(a, JT)
  ok('다 움직인 뒤: 막대는 사라지고 진짜 밑줄이 정산 탭에', s?.cur === '정산' && s.opacity === '0' && !s.sliding && s.border === 'rgb(25, 31, 40)', JSON.stringify(s))
  ok('360px 옆으로 안 밀림 (공고)', await noSide(a))
  // 외주 탭 (밑선과 겹치는 -mb-px 탭): 막대가 탭 아래 끝에 딱 맞음
  const VT = 'div:has(> a[href^="/admin/vendors?tab="])'
  await a.goto(`${D}/admin/vendors`, { waitUntil: 'networkidle' })
  await a.evaluate(() => { window.__slides = [] })
  await a.evaluate(() => {
    // 막대가 보이는 동안의 위치를 기록 (탭 아래 끝과 같은지)
    window.__pos = []
    new MutationObserver(() => {
      const bar = document.querySelector('[data-tab-slide]'), row = bar?.parentElement, cur = row?.querySelector('[aria-current]')
      if (row?.hasAttribute('data-tab-sliding') && cur) window.__pos.push(Math.round(bar.getBoundingClientRect().bottom - cur.getBoundingClientRect().bottom))
    }).observe(document.documentElement, { attributes: true, subtree: true, attributeFilter: ['data-tab-sliding'] })
  })
  await clickTab(a, VT, '^대금 지급')
  await a.waitForURL(/tab=pay/, { timeout: 10000 }).catch(() => {})
  await a.waitForTimeout(600)
  sl = await slides(a)
  const pos = await a.evaluate(() => window.__pos ?? [])
  ok("외주 '대금 지급'을 누르면: 밑줄이 미끄러짐", sl.length >= 1 && /250ms/.test(sl[0].transition), JSON.stringify(sl))
  ok('막대가 탭 아래 끝(진짜 밑줄 자리)에 맞음', pos.length >= 1 && pos.every((d) => Math.abs(d) <= 1), JSON.stringify(pos))
  s = await barState(a, VT)
  ok('다 움직인 뒤 외주 탭도 진짜 밑줄만', s?.cur.startsWith('대금 지급') && s.opacity === '0' && !s.sliding, JSON.stringify(s))
  ok('360px 옆으로 안 밀림 (외주)', await noSide(a))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/483-vendor-tab.png` }).catch(() => {})
  // 움직임 줄이기: 그대로 바뀜 (미끄러짐 없음)
  const ar = await mk(A, { reducedMotion: 'reduce' })
  await ar.goto(`${D}/admin/jobs/${J}?tab=apps`, { waitUntil: 'networkidle' })
  await clickTab(ar, JT, '^서류')
  await ar.waitForURL(/tab=docs/, { timeout: 10000 }).catch(() => {})
  await ar.waitForTimeout(600)
  s = await barState(ar, JT)
  ok('움직임 줄이기: 밑줄이 미끄러지지 않고 바로 서류 탭에', (await slides(ar)).length === 0 && /^서류/.test(s?.cur ?? '') && s.border === 'rgb(25, 31, 40)', JSON.stringify(s))
  await ar.close()
  if (SHOTS) {
    await a.goto(`${D}/admin/jobs/${J}?tab=apps`, { waitUntil: 'networkidle' })
    await a.evaluate((row) => document.querySelector(row).scrollIntoView({ block: 'center' }), JT)
    await clickTab(a, JT, '^출퇴근')
    await a.waitForTimeout(110)
    await a.screenshot({ path: `${SHOTS}/483-job-tab-mid.png` }).catch(() => {})
  }

  // ── 2. 회사 간 자료 분리 점검 11 (현장 운영 · 관리자 가입 승인 · 단체방 공지) ──
  const names = [
    ['admin', 'issueDocsNow'], ['admin', 'endEvent'], ['admin', 'nudgeComing'], ['admin', 'duplicateJob'], ['admin', 'cancelEvent'], ['admin', 'bulkAdjustTimes'],
    ['admin', 'approveArrival'], ['admin', 'decideFix'], ['admin', 'decideFullTimeAll'], ['admin', 'changeShift'], ['admin', 'bulkClockOut'], ['admin', 'requestAccount'],
    ['admin', 'setContractReceivedSelected'], ['admin', 'rerequestDoc'], ['admin', 'rerequestDocs'], ['admin', 'deleteRating'],
    ['team', 'decideJoin'], ['team', 'renewJoinCode'], ['room', 'unpinRoom'], ['room', 'nudgePinned'],
  ]
  ok('점검 준비: 서버 주소를 찾음', names.every(([f, n]) => !!idOf(f, n)), names.filter(([f, n]) => !idOf(f, n)).map(([, n]) => n).join(','))
  const count = async (t) => ((await rest(t)) ?? []).length
  const j0 = await one(`jobs?id=eq.${J}`), att0 = await one(`attendance?id=eq.${ATT}`)
  const before = { jobs: await count('jobs'), atts: await count('attendance'), docs: await count('signed_docs'), msgs: await count('messages'), ratings: await count('worker_ratings') }
  const m = await mk(M)
  await m.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  await call(m, 'admin', 'issueDocsNow', [J])
  await call(m, 'admin', 'endEvent', [J])
  await call(m, 'admin', 'nudgeComing', [J])
  await call(m, 'admin', 'duplicateJob', [J])
  await call(m, 'admin', 'cancelEvent', [J], { reason: '위조483 취소' })
  let j1 = await one(`jobs?id=eq.${J}`)
  ok('우리 공고를 종료·취소·복사하려 해도 그대로', j1?.status === j0.status && (await count('jobs')) === before.jobs, `${j0.status}→${j1?.status}`)
  const r1 = await call(m, 'admin', 'bulkAdjustTimes', [J, today, null], { uid: [W], in_time: '08:00', out_time: '' })
  await call(m, 'admin', 'approveArrival', [J, W, today])
  await call(m, 'admin', 'decideFix', [J, W, today, true])
  await call(m, 'admin', 'decideFullTimeAll', [J, today])
  await call(m, 'admin', 'bulkClockOut', [J, today])
  const r2 = await call(m, 'admin', 'changeShift', [J, null], { start_time: '06:00', end_time: '07:00', scope: 'all', reason: '위조483' })
  const att1 = await one(`attendance?id=eq.${ATT}`)
  j1 = await one(`jobs?id=eq.${J}`)
  ok('출근 시각 고치기 · 출근 승인 · 고침 요청 결정 · 한꺼번에 퇴근 · 근무시간 바꾸기도 그대로',
    att1?.clock_in === att0.clock_in && att1?.clock_out == null && (await count('attendance')) === before.atts && j1?.start_time === j0.start_time && j1?.end_time === j0.end_time,
    JSON.stringify({ in: att1?.clock_in === att0.clock_in, out: att1?.clock_out, n: await count('attendance'), t: `${j1?.start_time}-${j1?.end_time}` }))
  ok('막힌 이유 (공고를 찾을 수 없습니다)', /공고를 찾을 수 없습니다/.test(r1.text) && /공고를 찾을 수 없습니다/.test(r2.text))
  await call(m, 'admin', 'requestAccount', [W])
  await call(m, 'admin', 'setContractReceivedSelected', [J], { rcv: [WAPP] })
  await call(m, 'admin', 'rerequestDoc', [DOC_SIGNED])
  await call(m, 'admin', 'rerequestDocs', [J, [DOC_SIGNED]])
  await call(m, 'admin', 'deleteRating', [RATING, W])
  const ds = await one(`signed_docs?id=eq.${DOC_SIGNED}`), dp = await one(`signed_docs?id=eq.${DOC}`)
  ok('서류 보내기 · 다시 받기 · 계약서 받음 · 평가 지우기도 그대로',
    ds?.status === 'signed' && dp?.status === 'pending' && (await count('signed_docs')) === before.docs && (await one(`applications?id=eq.${WAPP}`))?.contract_received_at == null && (await count('worker_ratings')) === before.ratings,
    JSON.stringify({ ds: ds?.status, dp: dp?.status, docs: await count('signed_docs') }))
  ok('우리 근무자에게 간 알림·문자 없음 (계좌 요청 · 내일 안내 · 취소 안내)', (await count('messages')) === before.msgs && !((await rest('messages')) ?? []).some((g) => g.sender_id === M))
  // 관리자 가입 승인 · 초대 코드 · 단체방 공지
  await call(m, 'team', 'decideJoin', [JU, true])
  await call(m, 'team', 'renewJoinCode', [])
  await call(m, 'room', 'unpinRoom', [J])
  const r3 = await call(m, 'room', 'nudgePinned', [J, null], {})
  const mem = ((await rest('company_members')) ?? []).filter((x) => x.user_id === JU)
  const req = ((await rest('company_join_requests')) ?? []).filter((x) => x.user_id === JU)
  ok('우리 회사에 온 관리자 신청을 승인하려 해도 안 됨 (신청 그대로 · 어느 회사 관리자도 아님)', mem.length === 0 && req.length === 1 && req[0].company_id === C1 && (await one(`users?id=eq.${JU}`))?.role === 'worker', JSON.stringify({ mem, req: req.length }))
  const c1now = await one(`companies?id=eq.${C1}`), c2now = await one(`companies?id=eq.${C2}`)
  ok('초대 코드 바꾸기는 자기 회사 것만 바뀜 (우리 코드 그대로)', c1now?.join_code === 'AAAA4830' && c2now?.join_code !== 'ZZZZ4831', `${c1now?.join_code} · ${c2now?.join_code}`)
  ok('우리 단체방 고정 공지를 내리거나 다시 알리려 해도 그대로', !!(await one(`job_chat?id=eq.${PIN}`))?.pinned_at && /공고를 찾을 수 없어요/.test(r3.text))
  const logs = ((await rest('audit_logs')) ?? []).filter((l) => l.actor_id === M)
  ok('다른 회사 대표 이름으로 남은 기록은 자기 회사 초대 코드 바꾸기뿐', logs.length === 1 && logs[0].action === 'company.join_code_renew' && logs[0].company_id === C2, JSON.stringify(logs.map((l) => `${l.action}@${l.company_id}`)))

  // ── 3. 대조: 같은 방법으로 우리 회사 대표는 됨 ──
  await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  await call(a, 'admin', 'setContractReceivedSelected', [J], { rcv: [WAPP] })
  ok('대조: 우리 회사 대표는 계약서 받음 표시가 됨', (await one(`applications?id=eq.${WAPP}`))?.contract_received_at != null)
  await rest(`applications?id=eq.${WAPP}`, 'PATCH', { contract_received_at: null })
  await call(a, 'room', 'unpinRoom', [J])
  ok('대조: 우리 회사 대표는 고정 공지 내리기가 됨', (await one(`job_chat?id=eq.${PIN}`))?.pinned_at == null)
  await rest(`job_chat?id=eq.${PIN}`, 'DELETE')

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch483: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
