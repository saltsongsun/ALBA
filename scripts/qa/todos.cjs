// 관리자 대시보드 '확인할 일' 테스트: node scripts/qa/todos.cjs <default 앱> <default 가짜 Supabase> <fresh 앱> <fresh 가짜 Supabase>
const { chromium, devices } = require('playwright')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` } // 근무자 명단 잠금을 푼 상태로 (관리자 화면 테스트용)
const [D, MD, F, MF] = process.argv.slice(2)
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const send = (m, path, method, body) => fetch(`${m}/rest/v1/${path}`, { method, headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
const yesterday = new Date(Date.now() + 9 * 3600e3 - 86400e3).toISOString().slice(0, 10)
const errs = []
;(async () => {
  const b = await chromium.launch()
  const pg = async (base) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], locale: 'ko-KR' })
    // ✏️ 사용자 요청 2026-12-22: 대시보드 '확인할 일'이 상황 버튼 4개로 묶여서 닫힌 상황의 줄은 안 보임 → 이 시험은 줄 내용을 보므로 상황을 모두 펼친 채로 봄 (묶음·버튼 자체는 batch620이 봄)
    //   예전: 이 줄 없음 (모든 줄이 한 목록으로 늘 보였음)
    await ctx.addInitScript(() => { const all = () => document.querySelectorAll('details[data-todo-sit]').forEach((d) => { if (d.hasAttribute('name')) d.removeAttribute('name'); if (!d.open) d.open = true }); new MutationObserver(all).observe(document, { subtree: true, childList: true, attributes: true, attributeFilter: ['open', 'name'] }) })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(A), url: base }, { name: 'alba_roster', value: roster(A), url: base }])
    const p = await ctx.newPage(); p.on('pageerror', (e) => errs.push(e.message.slice(0, 120))); return p
  }
  const a = await pg(D)
  // (새 문의도 할 일에 들어가므로, 처음 들어 있는 근무자 문의를 읽은 것으로)
  await send(MD, 'messages?from_admin=eq.false', 'PATCH', { read_at: new Date().toISOString() })
  // (오늘 근무인데 서명 안 한 확정자도 할 일에 들어가므로 — 묶음 271 — 서명 전 서류를 서명한 것으로)
  await send(MD, 'signed_docs?status=eq.pending', 'PATCH', { status: 'signed', signed_at: new Date().toISOString() })
  // ✏️ 정기 개선 2026-11-28 21:36: 오늘 종료 시각이 지났는데 근무 종료를 안 누른 사람도 할 일에 들어가므로 (저녁에 돌리면 18:00 종료가 지남)
  // 오늘 근무를 하루 종일(00:00~23:59)로 — 아직 근무 시간 안이라 할 일이 아님 (시각과 상관없이 같은 결과)
  await send(MD, `jobs?id=eq.${J}`, 'PATCH', { start_time: '00:00:00', end_time: '23:59:00' })
  // ✏️ 정기 개선 2026-12-02 15:36: 오늘·내일 근무에 확정자가 있는데 집결 장소가 비어 있는 공고도 할 일에 들어가므로 (묶음 466) — 오늘 공고에 집결 장소를 적어 둠
  await send(MD, `jobs?id=eq.${J}`, 'PATCH', { meeting_point: '08:40 정문 앞' })
  // ✏️ 정기 개선 2026-12-09 17:35: 계약서 서식에 꼭 넣을 칸이 빠진 것도 할 일에 들어가므로 (묶음 523) — 가짜 데이터의 이름만 있는 서식에 칸을 다 넣어 둠
  await send(MD, 'doc_templates?id=eq.ffffffff-0000-4000-8000-000000000007', 'PATCH', { body: '# 근로계약서\n\n{{근로자명}}\n- {{근무기간}}\n- {{근무시간}}\n- {{휴게시간}}\n- {{임금}}\n- {{지급일}}\n- {{근무장소}}\n- {{업무내용}}' })
  await a.goto(`${D}/admin`)
  // ✏️ 사용자 요청 2027-01-01: 1/1(신정 · 2027년 최저임금 시작)부터는 날짜 때문에 '공휴일 근무'(가짜 회사 5인 이상 · 오늘 공고)와 '2027년 최저임금보다 낮은 공고'(가짜 공고 시급 10,320원) 줄이 생김
  //   → 그 두 줄만 있으면 '할 일 없음'으로 봄 (묶음 523과 같은 방식 · 다른 줄이 하나라도 있으면 그대로 실패)
  //   예전: ok('할 일이 없으면 카드 없음', (await a.getByText('확인할 일').count()) === 0)
  // ✏️ 정기 개선 2027-01-02 02:35: 2027년부터 가짜 회사 기본 시급(10,320원)이 최저보다 낮아 '회사 기본 시급이 최저보다 낮아요'(wage-default) 줄도 날짜 때문에 생김 → 같은 방식으로 뺌 (묶음 754)
  //   예전: const dateOnly = (await a.locator('[data-todo="wage27"], [data-todo="holiday"]').count()) > 0
  //   예전: ok('할 일이 없으면 카드 없음', (await a.locator('[data-todo]:not([data-todo="wage27"]):not([data-todo="holiday"])').count()) === 0 && ((await a.getByText('확인할 일').count()) === 0 || dateOnly))
  const dateOnly = (await a.locator('[data-todo="wage27"], [data-todo="holiday"], [data-todo="wage-default"]').count()) > 0
  ok('할 일이 없으면 카드 없음', (await a.locator('[data-todo]:not([data-todo="wage27"]):not([data-todo="holiday"]):not([data-todo="wage-default"])').count()) === 0 && ((await a.getByText('확인할 일').count()) === 0 || dateOnly))
  // 어제 근무인데 종료 안 누름 + 연장 확인 요청 + 시간 변경 답 대기 + 종이 계약서 미수령
  await send(MD, `attendance?job_id=eq.${J}`, 'PATCH', { work_date: yesterday, ot_status: 'pending', ot_by: 'worker', ot_minutes: 30 })
  await send(MD, 'shift_changes', 'POST', { job_id: J, user_id: W, work_date: null, start_time: '10:00', end_time: '19:00', prev_start: '09:00', prev_end: '18:00', status: 'pending' })
  await send(MD, `jobs?id=eq.${J}`, 'PATCH', { contract_method: 'paper' })
  await a.reload()
  const card = a.locator('section', { hasText: '확인할 일' })
  const text = (await card.innerText().catch(() => '')) || ''
  ok('근무 종료 안 누름', /근무 종료 안 누름/.test(text))
  ok('연장 근무 확인 요청', /연장 근무 확인 요청/.test(text))
  ok('근무시간 변경 답 기다림', /근무시간 변경 답 기다림/.test(text))
  ok('근로계약서 미수령', /근로계약서 미수령/.test(text))
  await card.getByRole('link', { name: /근무 종료 안 누름/ }).click()
  await a.waitForURL(new RegExp(`tab=att&date=${yesterday}`)).then(() => ok('누르면 그 날짜 출퇴근 화면', true), () => ok('누르면 그 날짜 출퇴근 화면', false, a.url()))
  // 오늘 출근 확인 요청 (fresh: 출근 전)
  await send(MF, 'messages', 'POST', { thread_user_id: W, sender_id: W, from_admin: false, job_id: J, body: '📍 출근 확인 요청\n테스트 · 09:05에 현장에 도착했는데 위치 확인이 안 돼요', read_at: null })
  const f = await pg(F)
  await f.goto(`${F}/admin`)
  // 관리자 화면은 나눠서 그려지므로(loading) 나타날 때까지 기다림
  ok('출근 확인 요청', await f.getByText(/출근 확인 요청 · /).first().waitFor({ timeout: 8000 }).then(() => true, () => false))
  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(2) })
