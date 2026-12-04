// 묶음 480 (정기 개선 2026-12-04 07:36 KST)
// 디자인·인터랙션 · 관리자 홈 '해피워크 시작하기': 지난번 본 뒤 새로 끝낸 단계만 ✓ 0.25초 톡 · 줄 잠깐 초록 · '방금 완료' (한 번만)
//   처음 보는 회사는 표시 없음 · 회사마다 따로 기억 · 움직임 줄이기면 톡 없이 글만 · 360px
// 근무자 휴대폰 · 공고 화면 '담당자' 줄: 이름 칸에 '담당'만 적은 공고는 '담당 010-…' 대신 번호만 ('담당자 김현장' → '김현장') · 새 공고 담당자 칸에 '이름 (예: 김현장)'
// 기능 · 회사 간 자료 분리 점검 8 (정산·출퇴근·공고 상태): 우리 회사(C1) 소속이 아닌 다른 회사 대표가 서버 동작을 직접 불러도
//   지급 완료(한 명·여러 명) · 하루 확정 · 모집 마감 · 공고 삭제 · 출퇴근 시각 고치기 · 근무 기록 삭제 · 연장 승인 · 계약서 받음 · 귀가 조치가 모두 막힘
//   (자료·기록 그대로) · 대조: 같은 방법으로 우리 회사 대표는 됨
// node scripts/qa/batch480.cjs <default 앱> <default 가짜> <shots>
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
const C1 = '99999999-0000-4000-8000-000000000099', ATT = 'eeeeeeee-0000-4000-8000-000000000006', APP = '11111111-0000-4000-8000-000000000008'
const C2 = '99999999-0000-4000-8000-0000004800c2', M = 'aaaaaaaa-0000-4000-8000-0000004800a2', M2 = 'aaaaaaaa-0000-4000-8000-0000004800a3'
const ATT2 = 'eeeeeeee-0000-4000-8000-0000004800e2', J2 = 'cccccccc-0000-4000-8000-0000004800f2'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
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
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const [att0] = await rest(`attendance?id=eq.${ATT}`)
  const [app0] = await rest(`applications?id=eq.${APP}`)
  const at = new Date(Date.now() - 3600e3).toISOString()
  // 다른 회사 C2(확인됨 · 공고 없음 · 직인 없음) + 그 대표 M
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째480', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표480', phone: '01048000002', is_super: false })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘째관리자480', phone: '01048000003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  // 우리 회사(C1) 어제 근무 기록 (퇴근까지 · 지급 전 · 확정 전 · 연장 대기)
  const yday = kst(new Date(Date.now() - 864e5))
  await rest('attendance', 'POST', {
    ...att0, id: ATT2, work_date: yday, clock_in: `${yday}T00:00:00Z`, clock_out: `${yday}T09:30:00Z`, paid: false, paid_at: null, confirmed: false,
    ot_minutes: 30, ot_status: 'pending', adj_in: null, adj_out: null, company_id: C1,
  })
  const attOf = async (id) => ((await rest(`attendance?id=eq.${id}`)) ?? [])[0]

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

  // ── 1. 시작하기: 방금 끝낸 단계 ──
  const m = await mk(M)
  await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const step = (k) => m.locator(`[data-step-key="${k}"]`)
  ok('새 회사: 시작하기 카드 · 단계마다 표시', (await m.locator('[data-start-steps]').count()) === 1 && (await step('job').count()) === 1 && (await step('info').count()) === 1)
  await m.waitForTimeout(300)
  ok('처음 열면 기억만 (방금 완료 표시 없음)', (await m.locator('[data-step-fresh]').count()) === 0 && (await m.evaluate((c) => localStorage.getItem(`hw_start_done:${c}`), C2)) !== null)
  // 첫 공고를 올림 (이 회사 공고)
  await rest('jobs', 'POST', { ...j0, id: J2, company_id: C2, title: '둘째 첫 공고480', status: 'draft', created_at: new Date().toISOString() })
  await m.reload({ waitUntil: 'networkidle' })
  await m.waitForTimeout(120)
  const jf = step('job')
  const check = jf.locator('[data-step-check]')
  const anim = await check.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration]).catch(() => [])
  ok("첫 공고 올린 뒤: '첫 공고 올리기'만 방금 완료 (✓ · '방금 완료')", (await jf.getAttribute('data-step-fresh')) === '' && one(await jf.locator('[data-step-desc]').textContent()) === '방금 완료' && (await m.locator('[data-step-fresh]').count()) === 1)
  ok('✓ 0.25초 톡', anim[0] === 'pop' && anim[1] === '0.25s', anim.join(' '))
  ok('그 줄 잠깐 초록 → 1.2초 뒤 원래대로', (await jf.locator('a').first().evaluate((e) => e.classList.contains('bg-emerald-50'))) && (await m.waitForFunction(() => !document.querySelector('[data-step-key="job"] a')?.classList.contains('bg-emerald-50'), null, { timeout: 3000 }).then(() => true, () => false)))
  ok('360px 옆으로 안 밀림', await noSide(m))
  // 다시 열면 그냥 '완료'
  await m.reload({ waitUntil: 'networkidle' })
  await m.waitForTimeout(200)
  ok("다시 열면 표시 없음 (그냥 '완료')", (await m.locator('[data-step-fresh]').count()) === 0 && one(await step('job').locator('[data-step-desc]').textContent()) === '완료')
  // 움직임 줄이기: 기억 → 관리자 초대(선택 단계) 끝냄 → 톡 없이 글만
  const mr = await mk(M, { reducedMotion: 'reduce' })
  await mr.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await mr.waitForTimeout(200)
  await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'admin', created_at: new Date().toISOString() })
  await mr.reload({ waitUntil: 'networkidle' })
  await mr.waitForTimeout(150)
  const tf = mr.locator('[data-step-key="team"]')
  ok("움직임 줄이기: 관리자 초대 '방금 완료' · 톡 없음", (await tf.getAttribute('data-step-fresh')) === '' && one(await tf.locator('[data-step-desc]').textContent()) === '방금 완료' && (await tf.locator('[data-step-check]').evaluate((e) => getComputedStyle(e).animationName)) === 'none')
  if (SHOTS) {
    // 화면용: 기억을 '첫 공고 전'으로 되돌려 방금 완료를 한 번 더 보여 줌
    await m.evaluate((c) => localStorage.setItem(`hw_start_done:${c}`, ''), C2)
    await m.reload({ waitUntil: 'networkidle' })
    await m.waitForTimeout(260)
    await m.screenshot({ path: `${SHOTS}/480-start-done.png` }).catch(() => {})
  }
  // 회사마다 따로 기억: 우리 회사 기억은 건드리지 않음
  ok('회사마다 따로 기억 (다른 회사 기억 없음)', (await m.evaluate((c) => localStorage.getItem(`hw_start_done:${c}`), C1)) === null)
  await mr.close()

  // ── 2. 근무자 공고 화면 담당자 줄 ──
  const w = await mk(W)
  const line = () => w.locator('[data-manager-contact]').first().locator('span.whitespace-nowrap').first()
  await w.goto(`${D}/jobs/${J}`, { waitUntil: 'networkidle' })
  ok(`이름 칸이 '${j0.manager_name}'인 공고: 번호만 (겹치지 않음)`, one(await line().textContent()) === (j0.manager_name === '담당' ? '010-5555-6666' : `${j0.manager_name} 010-5555-6666`), one(await line().textContent()))
  await rest(`jobs?id=eq.${J}`, 'PATCH', { manager_name: '담당자 김현장' })
  await w.reload({ waitUntil: 'networkidle' })
  ok("'담당자 김현장' → '김현장 010-…'", one(await line().textContent()) === '김현장 010-5555-6666', one(await line().textContent()))
  await rest(`jobs?id=eq.${J}`, 'PATCH', { manager_name: '김담당' })
  await w.reload({ waitUntil: 'networkidle' })
  ok("이름 속 '담당'은 그대로 ('김담당 010-…')", one(await line().textContent()) === '김담당 010-5555-6666')
  await rest(`jobs?id=eq.${J}`, 'PATCH', { manager_name: j0.manager_name })
  ok('360px 옆으로 안 밀림 (공고 화면)', await noSide(w))
  const a = await mk(A)
  await a.goto(`${D}/admin/jobs/new`, { waitUntil: 'networkidle' })
  ok("새 공고 담당자 칸: '이름 (예: 김현장)'", (await a.locator('input[name=manager_name]').getAttribute('placeholder')) === '이름 (예: 김현장)')

  // ── 3. 회사 간 자료 분리 점검 8 (다른 회사 대표 M이 서버 동작을 직접) ──
  const names = ['setPaid', 'setPaidSelected', 'confirmDay', 'setJobStatus', 'deleteJob', 'saveAttendance', 'deleteAttendance', 'decideOvertime', 'setContractReceived', 'dismissWorker']
  ok('점검 준비: 서버 주소를 찾음', names.every((n) => !!idOf('admin', n)), names.filter((n) => !idOf('admin', n)).join(','))
  await m.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  await call(m, 'admin', 'setPaid', [J, W, true])
  await call(m, 'admin', 'setPaidSelected', [J], { pay: [W] })
  let x = await attOf(ATT2)
  ok('우리 근무자를 지급 완료로 바꾸려 해도 그대로 (한 명 · 여러 명)', x?.paid === false && x?.paid_at === null, String(x?.paid))
  await call(m, 'admin', 'confirmDay', [J, yday])
  ok('우리 공고 하루 확정도 그대로', (await attOf(ATT2))?.confirmed === false)
  await call(m, 'admin', 'setJobStatus', [J, 'closed'])
  await call(m, 'admin', 'deleteJob', [J])
  const [j1] = await rest(`jobs?id=eq.${J}`)
  ok('우리 공고를 마감·삭제하려 해도 그대로', j1?.status === j0.status && j1?.company_id === C1, j1?.status)
  await call(m, 'admin', 'saveAttendance', [ATT2], { adj_in: `${yday}T05:00`, adj_out: `${yday}T20:00` })
  x = await attOf(ATT2)
  ok('우리 근무 기록 시각을 고치려 해도 그대로', x?.adj_in === null && x?.adj_out === null)
  await call(m, 'admin', 'decideOvertime', [ATT2, 'approve'])
  ok('연장 근무 승인도 그대로 (대기)', (await attOf(ATT2))?.ot_status === 'pending')
  await call(m, 'admin', 'deleteAttendance', [ATT2])
  ok('우리 근무 기록을 지우려 해도 그대로', !!(await attOf(ATT2)))
  await call(m, 'admin', 'setContractReceived', [APP, true])
  const [app1] = await rest(`applications?id=eq.${APP}`)
  ok('우리 근무자 계약서 받음 표시도 그대로', (app1?.contract_received_at ?? null) === (app0.contract_received_at ?? null))
  await call(m, 'admin', 'dismissWorker', [ATT], { reason: '기타', memo: '위조480' })
  const att1 = await attOf(ATT)
  ok('오늘 근무 중인 우리 근무자를 귀가 조치하려 해도 그대로 (근무 중)', att1?.clock_out === null)
  const logs = ((await rest('audit_logs')) ?? []).filter((l) => l.actor_id === M && /^(pay\.|attendance\.|overtime\.|contract\.|job\.|worker\.dismiss|dismiss)/.test(String(l.action)))
  ok('다른 회사 대표 이름으로 남은 기록 없음', logs.length === 0, JSON.stringify(logs.map((l) => l.action)))

  // ── 4. 대조: 같은 방법으로 우리 회사 대표는 됨 ──
  await a.goto(`${D}/admin/jobs`, { waitUntil: 'networkidle' })
  await call(a, 'admin', 'confirmDay', [J, yday])
  ok('대조: 우리 회사 대표는 하루 확정이 됨', (await attOf(ATT2))?.confirmed === true)
  await call(a, 'admin', 'setPaid', [J, W, true])
  x = await attOf(ATT2)
  ok('대조: 우리 회사 대표는 지급 완료가 됨 (어제 기록 · 오늘 근무 중은 그대로)', x?.paid === true && (await attOf(ATT))?.paid === false)
  await rest(`attendance?id=eq.${ATT2}`, 'DELETE')

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch480: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
