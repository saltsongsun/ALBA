// 묶음 499 (정기 개선 2026-12-06 17:35 KST)
// 기능 · 관리자 문의 답장 제안: 근무자가 '쉬는 시간 · 식사 · 주차 · 현장 담당'을 물으면 공고에 적힌 대로 답장 한 줄 ('📍 공고에 적힌 대로')
//   '쉬는 시간이 언제인가요?'가 '시간'에 걸려 '시작 시각'을 제안하던 것 고침 · 주차 조건이 없으면 제안 없음
//   근무자 자동 알림(🕒 지각 알림 …)은 빼고 · '담당자님 몇 시까지…'는 시작 시각만 (현장 담당 아님)
// 디자인 · 근무자 문의 목록: 회사 줄에 그 회사에서 확정된 내 다음 근무 날 ('오늘 근무' 초록 점 · '내일 근무' · 'M/D(요일) 근무')
//   확정 안 된 지원 · 취소된 공고 · 남의 근무는 안 보임 · 나타날 때 0.32초 (움직임 줄이기면 없음) · 360px 안에
// 자료 분리: 다른 회사(C2)에 내 확정 근무 + 주차 조건이 있어도 우리 회사 답장 제안에 안 섞임 (우리 공고 값만)
// node scripts/qa/batch499.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const OTHER = 'bbbbbbbb-0000-4000-8000-000000499099' // 남 (C6에서 오늘 확정)
const id = (p, n) => `${p}-0000-4000-8000-${(0x4990000 + n).toString(16).padStart(12, '0')}`
const [C2, C3, C4, C5, C6] = [1, 2, 3, 4, 5].map((n) => id('99999999', n))
const [JB, JC, JD, JE, JF] = [1, 2, 3, 4, 5].map((n) => id('cccccccc', n))
const [PB, PC, PD, PE, PF] = [1, 2, 3, 4, 5].map((n) => id('11111111', n))
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const addDays = (d, n) => new Date(Date.parse(`${d}T00:00:00Z`) + n * 864e5).toISOString().slice(0, 10)
const today = new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10)
const WD = '일월화수목금토'
const fmtDate = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}(${WD[new Date(`${d}T00:00:00Z`).getUTCDay()]})`

;(async () => {
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [base] = await rest(`jobs?id=eq.${J}`)
  const conds0 = base.conditions
  const msgs0 = await rest(`messages?thread_user_id=eq.${W}`)
  const keep = new Set((msgs0 ?? []).map((m) => String(m.id)))
  const { applications: _a, attendance: _t, company: _c, ...jb } = base

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, ...(uid === A ? [{ name: 'alba_roster', value: roster(uid), url: D }] : [])])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(String(e).slice(0, 160)))
    return p
  }
  const leadText = async (p) => one(await p.locator('[data-quick-lead]').first().innerText().catch(() => ''))
  const noteText = async (p) => one(await p.locator('[data-quick-lead-note]').first().innerText().catch(() => ''))
  let mid = 49900
  // 근무자 W가 우리 회사(C1) 문의함에 새 글 → 관리자 화면의 답장 제안 맨 위 한 줄
  const ask = async (p, body, jobId = J) => {
    const m = ++mid
    await rest('messages', 'POST', {
      id: m, thread_user_id: W, sender_id: W, from_admin: false, company_id: C1, job_id: jobId, body, read_at: null, created_at: new Date().toISOString(),
      job: jobId ? { id: jobId, title: base.title } : null, sender: { name: '근무자' }, user: { id: W, name: '근무자', phone: '01033334444' },
    })
    await p.goto(`${D}/admin/chat/${W}`, { waitUntil: 'networkidle' })
    await p.locator('[data-quick-lead], [data-quick-replies]').first().waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(150)
    const r = { lead: await leadText(p), note: await noteText(p), id: m }
    return r
  }
  const drop = (m) => rest(`messages?id=eq.${m}`, 'DELETE')

  try {
    // ── A. 관리자: 근무자 빠른 질문에 공고에 적힌 대로 ──
    const a = await mk(A)
    let r = await ask(a, '쉬는 시간이 언제인가요?')
    ok("'쉬는 시간이 언제인가요?' → '쉬는 시간: 12:00~13:00 점심'", r.lead.includes('쉬는 시간: 12:00~13:00 점심'), r.lead)
    ok("  시작 시각 제안 아님 (예전엔 '시간'에 걸려 '… 09:00 시작')", !r.lead.includes('시작'), r.lead)
    ok("  '공고에 적힌 대로' 한마디", r.note.includes('공고에 적힌 대로'), r.note)
    ok('  360px 옆으로 안 밀림', await noSide(a))
    if (SHOTS) {
      await a.locator('[data-quick-lead]').first().scrollIntoViewIfNeeded().catch(() => {})
      await a.screenshot({ path: `${SHOTS}/499-admin-suggest.png` }).catch(() => {})
    }
    // 누르면 입력칸에 그대로 (기존 동작)
    await a.locator('[data-quick-lead]').first().click().catch(() => {})
    const typed = await a.locator('textarea').first().inputValue().catch(() => '')
    ok('  누르면 입력칸에 그대로', typed === r.lead, typed)
    await drop(r.id)

    r = await ask(a, '식사가 제공되나요?')
    ok("'식사가 제공되나요?' → '식사: 점심 도시락 제공'", r.lead.includes('식사: 점심 도시락 제공') && !r.lead.includes('시작'), r.lead)
    await drop(r.id)

    r = await ask(a, '주차할 수 있나요?')
    ok("'주차할 수 있나요?' · 공고에 주차 조건 없음 → '주차:' 제안 없음", !r.lead.includes('주차:') && !r.note.includes('공고에 적힌'), `${r.lead} | ${r.note}`)
    await drop(r.id)

    // 다른 회사(C2)에 W 확정 근무 + 주차 조건 — 우리 회사 제안에 안 섞여야 함
    await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째499', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4991', created_at: at })
    const otherJob = { ...jb, id: JB, company_id: C2, company: { company_name: '둘째499' }, title: '둘째회사 행사499', status: 'open', start_date: addDays(today, -1), end_date: addDays(today, 5), conditions: [{ label: '주차', value: '둘째 지하 주차장' }, { label: '휴게', value: '15:00~15:30 둘째' }], manager_name: '둘째담당', manager_phone: '01049900002', applications: [], attendance: [], created_at: at }
    await rest('jobs', 'POST', otherJob)
    const [fullB] = await rest(`jobs?id=eq.${JB}`)
    await rest('applications', 'POST', { id: PB, company_id: C2, job_id: JB, user_id: W, status: 'approved', available_dates: [addDays(today, 2), addDays(today, 4)], position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: fullB, user: { id: W, name: '근무자', phone: '01033334444' } })

    r = await ask(a, '주차할 수 있나요?', null)
    ok('자료 분리: 다른 회사 공고의 주차·휴게 글이 우리 제안에 안 섞임', !r.lead.includes('둘째') && !r.lead.includes('주차:'), r.lead)
    await drop(r.id)

    await rest(`jobs?id=eq.${J}`, 'PATCH', { conditions: [...conds0, { label: '주차', value: '정문 주차장 무료' }] })
    r = await ask(a, '주차할 수 있나요?')
    ok("공고에 주차 조건을 적으면 → '주차: 정문 주차장 무료'", r.lead.includes('주차: 정문 주차장 무료'), r.lead)
    await drop(r.id)
    r = await ask(a, '주차할 수 있나요?', null)
    ok('  공고 없이 물어도 우리 회사 다음 근무 공고 값 (둘째 값 아님)', r.lead.includes('주차: 정문 주차장 무료') && !r.lead.includes('둘째'), r.lead)
    await drop(r.id)

    r = await ask(a, '현장 담당자를 못 찾겠어요.')
    ok("'현장 담당자를 못 찾겠어요.' → '현장 담당: 담당 010-5555-6666'", r.lead.includes('현장 담당: 담당 010-5555-6666'), r.lead)
    await drop(r.id)

    r = await ask(a, '담당자님 몇 시까지 가면 되나요?')
    ok("'담당자님 몇 시까지…' → 시작 시각만 (현장 담당 줄 없음 · 예전 그대로)", r.lead.includes(`${fmtDate(base.start_date)} 09:00 시작`) && !r.lead.includes('현장 담당'), r.lead)
    await drop(r.id)

    r = await ask(a, '🕒 지각 알림\n10분 늦어요 (주차 중)')
    ok("근무자 자동 알림(🕒 지각 알림 … 주차 중) → '주차:' 제안 없음", !r.lead.includes('주차:'), r.lead)
    await drop(r.id)

    r = await ask(a, '내일 집결 장소가 어디인가요?')
    ok("예전 제안 그대로: '집결 장소가 어디인가요?' → '집결 장소: …'", r.lead.startsWith('집결 장소:'), r.lead)
    await drop(r.id)
    await a.context().close()

    // ── B. 근무자 문의 목록: 회사 줄 '오늘 근무 · 내일 근무 · M/D(요일) 근무' ──
    const tmr = addDays(today, 1)
    const cos = [[C3, '셋째499', 'ZZZZ4993'], [C4, '넷째499', 'ZZZZ4994'], [C5, '다섯째499', 'ZZZZ4995'], [C6, '여섯째499', 'ZZZZ4996']]
    for (const [co, name, code] of cos) await rest('companies', 'POST', { ...c1, id: co, company_name: name, verified: true, seal_image: null, business_no: null, join_code: code, created_at: at })
    const fx = [
      // C3: 내일 확정 → '내일 근무'
      [JC, PC, C3, '셋째499', 'approved', W, { start_date: tmr, end_date: tmr, status: 'open' }],
      // C4: 내일 지원만 → 없음
      [JD, PD, C4, '넷째499', 'applied', W, { start_date: tmr, end_date: tmr, status: 'open' }],
      // C5: 확정됐지만 취소된 행사 → 없음
      [JE, PE, C5, '다섯째499', 'approved', W, { start_date: tmr, end_date: tmr, status: 'cancelled' }],
      // C6: 남이 오늘 확정 (W는 문의만) → 없음
      [JF, PF, C6, '여섯째499', 'approved', OTHER, { start_date: today, end_date: today, status: 'open' }],
    ]
    for (const [jid, aid, co, cname, status, uid, extra] of fx) {
      await rest('jobs', 'POST', { ...jb, ...extra, id: jid, company_id: co, company: { company_name: cname }, title: `${cname} 행사`, conditions: [], applications: [], attendance: [], created_at: at })
      const [full] = await rest(`jobs?id=eq.${jid}`)
      await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: uid, status, available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: at, created_at: at, job: full, user: { id: uid, name: uid === W ? '근무자' : '남499', phone: '01049909999' } })
    }
    await rest('messages', 'POST', { id: ++mid, thread_user_id: W, sender_id: W, from_admin: false, company_id: C6, job_id: null, body: '여섯째 회사 문의499', read_at: null, created_at: at, job: null, sender: { name: '근무자' }, user: { id: W, name: '근무자', phone: '01033334444' } })

    const w = await mk(W)
    await w.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    await w.locator('[data-chat-row=company]').first().waitFor({ timeout: 15000 }).catch(() => {})
    const rowOf = (name) => w.locator('[data-chat-row=company]').filter({ hasText: name }).first()
    const chipOf = async (name) => {
      const c = rowOf(name).locator('[data-chat-co-work]')
      return (await c.count()) ? { v: await c.getAttribute('data-chat-co-work'), t: one(await c.innerText()) } : null
    }
    const c1n = c1.company_name
    const k1 = await chipOf(c1n)
    ok(`우리 회사(${c1n}): '오늘 근무' (초록)`, k1?.v === 'today' && k1?.t === '오늘 근무', JSON.stringify(k1))
    // 같은 화면에 text-emerald-600 · bg-emerald-500 견본을 잠깐 만들어 색을 맞춰 봄 (색 표기 방식과 상관없이)
    const green = await rowOf(c1n).locator('[data-chat-co-work=today]').evaluate((el) => {
      const ref = (cls, prop) => { const s = document.createElement('span'); s.className = cls; document.body.append(s); const v = getComputedStyle(s)[prop]; s.remove(); return v }
      const dot = el.querySelector('span[aria-hidden]')
      return { text: getComputedStyle(el).color === ref('text-emerald-600', 'color'), dot: !!dot && getComputedStyle(dot).backgroundColor === ref('bg-emerald-500', 'backgroundColor') }
    }).catch(() => null)
    ok('  초록 글씨 + 초록 점', !!green?.text && !!green?.dot, JSON.stringify(green))
    const k2 = await chipOf('둘째499')
    const d2 = addDays(today, 2)
    ok(`둘째: 고른 근무일 중 가장 가까운 날 '${fmtDate(d2)} 근무'`, k2?.v === d2 && k2?.t === `${fmtDate(d2)} 근무`, JSON.stringify(k2))
    const k3 = await chipOf('셋째499')
    ok("셋째: '내일 근무'", k3?.t === '내일 근무' && k3?.v === tmr, JSON.stringify(k3))
    ok('넷째(지원만): 근무 날 없음', (await rowOf('넷째499').count()) === 1 && (await chipOf('넷째499')) === null)
    ok('다섯째(취소된 행사): 근무 날 없음', (await rowOf('다섯째499').count()) === 1 && (await chipOf('다섯째499')) === null)
    ok('여섯째(남의 확정 · 나는 문의만): 근무 날 없음', (await rowOf('여섯째499').count()) === 1 && (await chipOf('여섯째499')) === null)
    const anim = await rowOf(c1n).locator('[data-chat-co-work]').evaluate((el) => { const cs = getComputedStyle(el); return { n: cs.animationName, d: cs.animationDuration } }).catch(() => null)
    ok('나타날 때 0.32초 톡 (pop)', anim?.n === 'pop' && anim?.d === '0.32s', JSON.stringify(anim))
    ok('목록 360px 옆으로 안 밀림', await noSide(w))
    // 회사 이름이 길어도 줄바꿈 없이 한 줄 (이름이 줄어듦)
    const oneLine = await w.locator('[data-chat-row=company]').evaluateAll((rows) => rows.every((r) => { const top = r.querySelector('b')?.parentElement; return !top || top.getBoundingClientRect().height <= 24 }))
    ok('회사 줄 윗줄이 한 줄 (줄바꿈 없음)', oneLine)
    if (SHOTS) await w.screenshot({ path: `${SHOTS}/499-chat-list.png` }).catch(() => {})
    // 눌러 들어가면 그 회사 문의함 (기존 동작)
    await rowOf('셋째499').click()
    await w.waitForURL(/co=/, { timeout: 15000 }).catch(() => {})
    ok('줄을 누르면 그 회사 문의함', w.url().includes(`co=${C3}`), w.url())
    await w.context().close()

    const rm = await mk(W, { reduce: true })
    await rm.goto(`${D}/me/chat`, { waitUntil: 'networkidle' })
    const ra = await rm.locator('[data-chat-co-work]').first().evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
    ok('움직임 줄이기: 근무 날 표시 움직임 없음', ra === 'none', ra)
    await rm.context().close()
    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    await rest(`jobs?id=eq.${J}`, 'PATCH', { conditions: conds0 })
    for (const jid of [JB, JC, JD, JE, JF]) await rest(`jobs?id=eq.${jid}`, 'DELETE')
    for (const aid of [PB, PC, PD, PE, PF]) await rest(`applications?id=eq.${aid}`, 'DELETE')
    for (const co of [C2, C3, C4, C5, C6]) await rest(`companies?id=eq.${co}`, 'DELETE')
    for (const m of (await rest(`messages?thread_user_id=eq.${W}`)) ?? []) if (!keep.has(String(m.id))) await rest(`messages?id=eq.${m.id}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
