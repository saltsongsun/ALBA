// 묶음 488 (정기 개선 2026-12-05 07:36 KST)
// 기능 · 근무자 휴대폰(가입·지원): 현장 긴급 투입 QR이 안 될 때 이유마다 다르게 안내 + 다음에 할 일
//   code(행사 날인데 QR이 맞지 않음 · QR은 날마다 바뀜): 'QR이 만료됐어요' 그대로 + '오늘 QR을 다시' + 모집 중이면 '공고에서 지원하기'
//   future(아직 행사 날이 아님): '아직 행사 날이 아니에요' + 'D-n' + '공고에서 미리 지원하기'
//   ended(지난 행사 · 끝나거나 취소된 공고): '끝난 행사예요' + '모집 중인 알바 보기'
//   머리 카드 날짜: 오늘이 행사 날이 아니면 오늘 날짜 대신 행사 날짜 (예전: 늘 오늘 날짜)
//   QR 확인(joinOk)은 그대로: 미래 공고에 오늘 날짜로 만든 코드를 넣어도 합류 안 됨
// 디자인·인터랙션 · 이유 카드 아이콘 톡(pop 0.25초 · 움직임 줄이기면 끔) · 360px 옆으로 안 밀림
// 기능 · 자료 분리 점검 14 (사람·회사 사이):
//   다른 근무자 X2가 서버 동작을 직접 불러도 남의 근무 종료·시각 정정·끝까지 일함 요청·지난 근무 종료·연장 답·서명·지원 취소·날짜 바꾸기·
//   출근 약속·근무시간 변경 답·공지 확인이 모두 막힘 · 확정 안 된 공고에 근무 시작·출근 확인 요청·지각 알림 막힘 · 틀린 QR 합류 막힘
//   다른 회사 대표 M: 우리 단체방 글 지우기·안 읽음 알림·참여·나가기·공지 내리기 막힘 (회사 쿠키를 바꿔도)
//   대조: 본인(W)의 공지 확인 · 우리 대표의 단체방 글 지우기는 됨
// node scripts/qa/batch488.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const joinCode = (jobId, date) => createHmac('sha256', SECRET).update(`join|${jobId}|${date}`).digest('base64url').slice(0, 12)
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const K = '33333333-0000-4000-8000-000000000011'
const C1 = '99999999-0000-4000-8000-000000000099'
const ATT = 'eeeeeeee-0000-4000-8000-000000000006' // W의 오늘 근무 (근무 중)
const DOC = 'dddddddd-0000-4000-8000-000000000004' // W의 서명 대기 서류
const APP_K = '11111111-0000-4000-8000-000000000012' // K의 지원 (대기)
const C2 = '99999999-0000-4000-8000-0000004880c2', M = 'aaaaaaaa-0000-4000-8000-0000004880a2'
const X2 = 'bbbbbbbb-0000-4000-8000-0000004880b2' // 우리 공고와 관계없는 다른 근무자
const ATT2 = 'eeeeeeee-0000-4000-8000-0000004880e2' // W의 어제 근무 (종료됨 · 미지급)
const SC = 'dddddddd-0000-4000-8000-0000004880d1' // K의 근무시간 변경 (답 기다림)
const JF = 'cccccccc-0000-4000-8000-0000004880f1' // 이틀 뒤 행사 (모집 중)
const JE = 'cccccccc-0000-4000-8000-0000004880e1' // 사흘 전 행사
const JC = 'cccccccc-0000-4000-8000-0000004880c1' // 오늘 행사 · 취소됨
const JL = 'cccccccc-0000-4000-8000-0000004880a1' // 오늘 행사 · 모집 마감 (진행 중)
const NOTE = 48801 // 담당자 → W 공지 (안 읽음)
const RM = 48802 // 우리 단체방 글 (W · 고정)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const MAN = JSON.parse(fs.readFileSync(path.join(__dirname, '../../.next/server/server-reference-manifest.json'), 'utf8')).node
const idOf = (file, name) => Object.entries(MAN).find(([, v]) => v.filename === `src/app/actions/${file}.ts` && v.exportedName === name)?.[0]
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
const fmt = (d) => { const [, m, day] = d.split('-').map(Number); return `${m}/${day}(${'일월화수목금토'[new Date(d + 'T00:00:00Z').getUTCDay()]})` }
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=='

;(async () => {
  const today = kst(), yday = kst(-1)
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const clone = (id, over) => ({ ...j0, id, created_at: at, ...over })
  await rest('jobs', 'POST', clone(JF, { start_date: kst(2), end_date: kst(2), status: 'open', title: '이틀 뒤 행사 488' }))
  await rest('jobs', 'POST', clone(JE, { start_date: kst(-3), end_date: kst(-3), status: 'open', title: '지난 행사 488' }))
  await rest('jobs', 'POST', clone(JC, { start_date: today, end_date: today, status: 'cancelled', title: '취소된 행사 488' }))
  await rest('jobs', 'POST', clone(JL, { start_date: today, end_date: today, status: 'closed', title: '마감된 행사 488' }))
  await rest('users', 'POST', { ...uw, id: X2, name: '다른근무488', phone: '01048800002', created_at: at, bank_account_enc: null })
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째488', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4881', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표488', phone: '01048800003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  const [att0] = await rest(`attendance?id=eq.${ATT}`)
  await rest('attendance', 'POST', { ...att0, id: ATT2, work_date: yday, clock_in: `${yday}T00:00:00Z`, clock_out: `${yday}T09:00:00Z`, paid: false, ot_status: null, adj_in: null, adj_out: null })
  await rest('shift_changes', 'POST', { id: SC, company_id: C1, job_id: J, user_id: K, work_date: today, start_time: '10:00', end_time: '19:00', status: 'pending', created_at: at })
  await rest('messages', 'POST', { id: NOTE, company_id: C1, thread_user_id: W, sender_id: A, from_admin: true, job_id: J, body: '내일은 30분 일찍 모여 주세요 488', read_at: null, created_at: at })
  await rest('job_chat', 'POST', { id: RM, company_id: C1, job_id: J, sender_id: W, from_admin: false, body: '안녕하세요 488', pinned_at: at, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e)))
    return p
  }
  const why = async (p) => {
    const card = p.locator('[data-join-why]').first()
    return {
      n: await p.locator('[data-join-why]').count(),
      why: await card.getAttribute('data-join-why').catch(() => null),
      text: one(await card.innerText().catch(() => '')),
      next: await card.locator('[data-join-next]').getAttribute('href').catch(() => null),
      date: one(await p.locator('[data-join-date]').innerText().catch(() => '')),
      dday: one(await p.locator('[data-join-dday]').innerText().catch(() => '')),
    }
  }

  // ── 1. 행사 날인데 QR이 맞지 않음 (로그인 전)
  const g = await mk(null)
  await g.goto(`${D}/join/${J}?c=wrongcode000`, { waitUntil: 'networkidle' })
  let w = await why(g)
  ok("틀린 QR: 'QR이 만료됐어요' 그대로 + '오늘 QR을 다시'", w.why === 'code' && w.text.includes('QR이 만료됐어요') && w.text.includes('오늘 QR을 다시'), w.text)
  ok("모집 중이면 '공고에서 지원하기' → 공고", w.next === `/jobs/${J}` && w.text.includes('공고에서 지원하기'), String(w.next))
  ok('머리 카드 날짜는 오늘 (행사 날)', w.date.startsWith(fmt(today)) && !w.dday, w.date)
  const icon = await g.locator('[data-join-why] > span').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('아이콘 톡 (pop)', icon === 'pop', icon)
  ok('360px 옆으로 안 밀림 (틀린 QR)', await noSide(g))
  if (SHOTS) await g.screenshot({ path: `${SHOTS}/488-join-code.png` }).catch(() => {})
  // 맞는 QR이면 예전처럼 가입·로그인
  await g.goto(`${D}/join/${J}?c=${joinCode(J, today)}`, { waitUntil: 'networkidle' })
  ok('맞는 QR: 이유 카드 없이 1분 가입·로그인 (예전 그대로)', (await g.locator('[data-join-why]').count()) === 0 && (await g.getByRole('link', { name: '1분 가입' }).count()) === 1)

  // ── 2. 아직 행사 날이 아님 (오늘 날짜로 만든 코드를 넣어도)
  await g.goto(`${D}/join/${JF}?c=${joinCode(JF, today)}`, { waitUntil: 'networkidle' })
  w = await why(g)
  ok("미래 행사: '아직 행사 날이 아니에요'", w.why === 'future' && w.text.includes('아직 행사 날이 아니에요'), w.text)
  ok(`머리 카드는 행사 날짜 ${fmt(kst(2))} + D-2 (오늘 날짜 아님)`, w.date.startsWith(fmt(kst(2))) && !w.date.startsWith(fmt(today)) && w.dday === 'D-2', `${w.date} / ${w.dday}`)
  ok("'공고에서 미리 지원하기' (파란 버튼) → 공고", w.next === `/jobs/${JF}` && (await g.locator('[data-join-next]').getAttribute('class')).includes('btn-primary'), String(w.next))
  ok('360px 옆으로 안 밀림 (미래 행사)', await noSide(g))
  if (SHOTS) await g.screenshot({ path: `${SHOTS}/488-join-future.png` }).catch(() => {})

  // ── 3. 끝난 행사 (지난 날짜 · 취소)
  await g.goto(`${D}/join/${JE}?c=${joinCode(JE, kst(-3))}`, { waitUntil: 'networkidle' })
  w = await why(g)
  ok("지난 행사: '끝난 행사예요' + '모집 중인 알바 보기'", w.why === 'ended' && w.text.includes('끝난 행사예요') && w.next === '/', `${w.text} → ${w.next}`)
  ok('지난 행사: 머리 카드는 그 행사 날짜', w.date.startsWith(fmt(kst(-3))), w.date)
  await g.goto(`${D}/join/${JC}?c=${joinCode(JC, today)}`, { waitUntil: 'networkidle' })
  w = await why(g)
  ok('취소된 공고(오늘): 끝난 행사 · 공고 링크 없음', w.why === 'ended' && w.next === '/', `${w.why} ${w.next}`)
  // 모집 마감(진행 중) 오늘 행사에 틀린 QR: 'QR이 만료됐어요' · 공고 지원 링크는 없음
  await g.goto(`${D}/join/${JL}?c=wrongcode000`, { waitUntil: 'networkidle' })
  w = await why(g)
  ok('모집 마감 오늘 행사: 만료 안내 · 지원 링크 없음', w.why === 'code' && w.next === null, `${w.why} ${w.next}`)

  // ── 4. 움직임 줄이기면 톡 없음
  const rm = await mk(null, { reducedMotion: 'reduce' })
  await rm.goto(`${D}/join/${JF}?c=x`, { waitUntil: 'networkidle' })
  const rIcon = await rm.locator('[data-join-why] > span').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  const rDay = await rm.locator('[data-join-dday]').evaluate((el) => getComputedStyle(el).animationName).catch(() => '')
  ok('움직임 줄이기: 아이콘·D-n 톡 없음', rIcon === 'none' && rDay === 'none', `${rIcon} ${rDay}`)

  // ── 5. 로그인한 근무자 X2: 틀린 QR이면 '바로 합류하기' 대신 이유 · 맞는 QR이면 예전처럼 합류 버튼
  const x = await mk(X2)
  await x.goto(`${D}/join/${J}?c=wrongcode000`, { waitUntil: 'networkidle' })
  ok('로그인: 틀린 QR이면 합류 버튼 없음', (await x.locator('[data-join-why="code"]').count()) === 1 && (await x.getByRole('button', { name: '바로 합류하기' }).count()) === 0)
  await x.goto(`${D}/join/${J}?c=${joinCode(J, today)}`, { waitUntil: 'networkidle' })
  ok('로그인: 맞는 QR이면 바로 합류하기 (누르지 않음)', (await x.getByRole('button', { name: '바로 합류하기' }).count()) === 1 && (await x.locator('[data-join-why]').count()) === 0)
  // 서버 동작으로 틀린 QR·미래 공고 합류 → 막힘
  await call(x, 'worker', 'joinNow', [J, 'wrongcode000'])
  await call(x, 'worker', 'joinNow', [JF, joinCode(JF, today)])
  const xApps = (await rest(`applications?user_id=eq.${X2}`)) ?? []
  ok('틀린 QR·미래 공고로 합류 막힘', xApps.length === 0, String(xApps.length))

  // ── 6. 자료 분리 점검 14: 다른 근무자 X2가 W·K의 기록에 서버 동작을 직접 부름
  await x.goto(`${D}/me`, { waitUntil: 'networkidle' })
  const msgCount = async () => ((await rest(`messages?company_id=eq.${C1}`)) ?? []).length
  const msgs0 = await msgCount()
  const r1 = await call(x, 'worker', 'clockOut', [ATT, null, null])
  let [att] = await rest(`attendance?id=eq.${ATT}`)
  ok('남의 근무 종료 막힘', r1.text.includes('근무 기록을 찾을 수 없습니다') && att.clock_out === null, String(att?.clock_out))
  const r2 = await call(x, 'worker', 'requestFix', [ATT2, null], { field: 'out', time: '17:30', reason: '해킹' })
  ok('남의 근무 시각 정정 요청 막힘', r2.text.includes('근무 기록을 찾을 수 없습니다'), r2.text.slice(-80))
  const r3 = await call(x, 'worker', 'requestFullTime', [ATT2, null], { reason: '해킹' })
  ok("남의 '끝까지 일함' 요청 막힘", r3.text.includes('근무 기록을 찾을 수 없습니다'), r3.text.slice(-80))
  const r4 = await call(x, 'worker', 'closeForgotten', [ATT, null], { time: '17:00' })
  ;[att] = await rest(`attendance?id=eq.${ATT}`)
  ok('남의 지난 근무 종료 막힘', r4.text.includes('근무 기록을 찾을 수 없습니다') && att.clock_out === null, r4.text.slice(-60))
  await call(x, 'worker', 'answerOvertime', [ATT2, 'request'])
  const [att2] = await rest(`attendance?id=eq.${ATT2}`)
  ok('남의 연장 근무 답 막힘', att2.ot_status == null, String(att2.ot_status))
  const r6 = await call(x, 'worker', 'signDocument', [DOC, null], { signature: PNG, agree: 'on' })
  const [doc] = await rest(`signed_docs?id=eq.${DOC}`)
  ok('남의 서류 서명 막힘', r6.text.includes('서류를 찾을 수 없습니다') && doc.status === 'pending', doc?.status)
  const [appK0] = await rest(`applications?id=eq.${APP_K}`)
  await call(x, 'worker', 'cancelApplication', [APP_K])
  await call(x, 'worker', 'changeDates', [APP_K], { dates: kst(1) })
  await call(x, 'worker', 'confirmComing', [APP_K])
  const [appK] = await rest(`applications?id=eq.${APP_K}`)
  ok('남의 지원 취소·날짜 바꾸기 막힘', appK.status === appK0.status && JSON.stringify(appK.available_dates) === JSON.stringify(appK0.available_dates), `${appK.status} ${appK.available_dates}`)
  await call(x, 'worker', 'answerShift', [SC, 'agree'])
  const [sc] = await rest(`shift_changes?id=eq.${SC}`)
  ok('남의 근무시간 변경 답 막힘', sc.status === 'pending', sc.status)
  await call(x, 'worker', 'ackNotice', [NOTE])
  let [note] = await rest(`messages?id=eq.${NOTE}`)
  ok('남에게 온 공지 확인 막힘', note.read_at === null, String(note.read_at))
  // 확정 안 된 공고: 근무 시작 · 출근 확인 요청 · 지각 알림
  await call(x, 'worker', 'clockIn', [J, null, null])
  await call(x, 'worker', 'requestClockIn', [J, null, null])
  await call(x, 'worker', 'notifyLate', [J, null], { minutes: '10' })
  const xAtt = (await rest(`attendance?user_id=eq.${X2}`)) ?? []
  const xMsgs = ((await rest(`messages?company_id=eq.${C1}`)) ?? []).filter((m) => m.sender_id === X2)
  ok('확정 안 된 공고에 근무 시작·출근 요청·지각 알림 막힘', xAtt.length === 0 && xMsgs.length === 0 && (await msgCount()) === msgs0, `${xAtt.length} ${xMsgs.length}`)

  // ── 7. 다른 회사 대표 M: 우리 단체방
  const m = await mk(M)
  await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const reads0 = ((await rest(`job_chat_reads?job_id=eq.${J}`)) ?? []).length
  const d1 = await call(m, 'room', 'deleteRoomMessage', [J, RM])
  const n1 = await call(m, 'room', 'nudgeRoomUnread', [J, RM])
  await call(m, 'room', 'joinRoom', [J])
  await call(m, 'room', 'leaveRoom', [J])
  await call(m, 'room', 'unpinRoom', [J])
  let [rmsg] = await rest(`job_chat?id=eq.${RM}`)
  const mReads = ((await rest(`job_chat_reads?job_id=eq.${J}`)) ?? []).filter((r) => r.user_id === M)
  ok('다른 회사: 우리 단체방 글 지우기 막힘', d1.text.includes('들어갈 수 없어요') && rmsg.body === '안녕하세요 488', rmsg.body)
  ok('다른 회사: 안 읽음 알림 막힘', n1.text.includes('공고를 찾을 수 없어요'), n1.text.slice(-60))
  ok('다른 회사: 참여·나가기 기록 없음', mReads.length === 0 && ((await rest(`job_chat_reads?job_id=eq.${J}`)) ?? []).length === reads0)
  ok('다른 회사: 고정 공지 내리기 막힘', rmsg.pinned_at !== null, String(rmsg.pinned_at))
  await m.context().addCookies([{ name: 'hw_company', value: C1, url: D }])
  await call(m, 'room', 'deleteRoomMessage', [J, RM])
  await call(m, 'room', 'unpinRoom', [J])
  ;[rmsg] = await rest(`job_chat?id=eq.${RM}`)
  ok('쿠키를 우리 회사로 바꿔도 막힘', rmsg.body === '안녕하세요 488' && rmsg.pinned_at !== null, `${rmsg.body} ${rmsg.pinned_at}`)
  const badLogs = ((await rest('audit_logs')) ?? []).filter((l) => l.actor_id === M || l.actor_id === X2)
  ok('X2·M의 기록 없음', badLogs.length === 0, badLogs.map((l) => l.action).join())

  // ── 8. 대조: 본인 W는 공지 확인 · 우리 대표는 단체방 글 지우기
  const wp = await mk(W)
  await wp.goto(`${D}/me`, { waitUntil: 'networkidle' })
  await call(wp, 'worker', 'ackNotice', [NOTE])
  ;[note] = await rest(`messages?id=eq.${NOTE}`)
  ok('대조: 본인은 공지 확인됨', note.read_at !== null, String(note.read_at))
  const a = await mk(A)
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const d2 = await call(a, 'room', 'deleteRoomMessage', [J, RM])
  ;[rmsg] = await rest(`job_chat?id=eq.${RM}`)
  ok('대조: 우리 대표는 단체방 글 지울 수 있음', d2.text.includes('지웠어요') && rmsg.body !== '안녕하세요 488', rmsg.body)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  // 가짜 DB는 테스트마다 초기화되지 않으므로 만든 자료를 지움
  for (const l of ((await rest('audit_logs')) ?? []).filter((l) => l.actor_id === A && l.action === 'room.delete_other' && String(l.detail ?? '').includes(j0.title))) if (l.id != null && String(l.created_at) > at) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE')
  await rest(`job_chat?id=eq.${RM}`, 'DELETE')
  await rest(`messages?id=eq.${NOTE}`, 'DELETE')
  await rest(`shift_changes?id=eq.${SC}`, 'DELETE')
  await rest(`attendance?id=eq.${ATT2}`, 'DELETE')
  for (const id of [JF, JE, JC, JL]) await rest(`jobs?id=eq.${id}`, 'DELETE')
  await rest(`company_members?user_id=eq.${M}`, 'DELETE')
  await rest(`users?id=eq.${M}`, 'DELETE')
  await rest(`users?id=eq.${X2}`, 'DELETE')
  await rest(`companies?id=eq.${C2}`, 'DELETE')
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\nALL PASSED')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
