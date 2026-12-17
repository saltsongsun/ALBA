// 묶음 584 (✏️ 사용자 요청 2026-12-17 "기다림안내 너무 많이 안나가게 해줘")
// 결과가 늦을 때 근무자에게 가는 '🙏 지원 결과 안내'(기다림 안내)를 줄임
// · 저녁 안내(크론): 한 번 돌 때 한 사람에게 한 통만 (가장 오래 기다린 공고 하나 · 그 공고 회사 문의함으로)
//   예전: 결과 전인 공고마다 한 통씩 → 여러 곳에 지원한 사람은 저녁마다 여러 통·여러 번 휴대폰 알림
// · 기다림 안내를 받은 지 3일이 안 된 사람은 저녁 안내를 건너뜀 (어느 회사·공고에서 받았든) · 3일 지나면 아직 안내 안 한 공고 하나
// · 같은 공고엔 여전히 한 번만 · 막 지원한 사람(24시간 전)은 그대로 안 보냄
// · '확정 여부가 궁금해요' 자동 답장: 같은 회사엔 하루 한 번 (예전: 같은 공고엔 하루 한 번 — 다른 공고로 또 물으면 또 갔음)
// 자료 분리: 안내는 그 공고 회사 문의함에만 (company_id = 공고의 회사)
// node scripts/qa/batch584.cjs <default 앱> <default 가짜>
const { chromium, devices } = require('playwright')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD] = process.argv.slice(2)
const W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5840000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1)
const X = id('bbbbbbbb', 1), Y = id('bbbbbbbb', 2), Z = id('bbbbbbbb', 3), N = id('bbbbbbbb', 4), V = id('bbbbbbbb', 5)
const HEAD = '🙏 지원 결과 안내'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const ago = (h) => new Date(Date.now() - h * 3600e3).toISOString()
const notes = async (uid) => ((await rest(`messages?thread_user_id=eq.${uid}`)) ?? []).filter((m) => m.from_admin && (m.body ?? '').startsWith(HEAD)).sort((a, b) => String(a.created_at).localeCompare(String(b.created_at)))
const cron = () => fetch(`${D}/api/cron/remind`, { headers: { authorization: 'Bearer test-cron' } }).then((r) => r.json()).catch((e) => ({ error: String(e) }))

;(async () => {
  const [base] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const { applications: _a, attendance: _t, company: _c, ...jb } = base
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '주식회사 둘째584', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ5841', created_at: ago(24 * 30) })
  for (const [k, [u, n]] of [[X, '오팔사'], [Y, '오팔사둘'], [Z, '오팔사셋'], [N, '오팔사넷'], [V, '오팔사다섯']].entries())
    await rest('users', 'POST', { ...uw, id: u, name: n, phone: `0105840000${k + 1}`, nickname: null, photo_at: null, careers: [], attendance: [], ratings: [], created_at: '2026-09-01T00:00:00Z' })
  const coName = { [C1]: '주식회사 테스트', [C2]: '주식회사 둘째584' }
  const jobs = [], apps = []
  const job = async (n, co, title) => {
    const jid = id('cccccccc', n)
    await rest('jobs', 'POST', { ...jb, id: jid, company_id: co, company: { company_name: coName[co] }, title, status: 'open', start_date: kday(5), end_date: kday(5), start_time: '10:00:00', end_time: '18:00:00', applications: [], attendance: [], created_at: ago(24 * 5) })
    jobs.push(jid)
    return jid
  }
  const app = async (n, jid, u, created) => {
    const [full] = await rest(`jobs?id=eq.${jid}`)
    const aid = id('eeeeeeee', n)
    await rest('applications', 'POST', { id: aid, job_id: jid, company_id: full.company_id, user_id: u, status: 'applied', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, decided_at: null, held_at: null, created_at: created, job: full, user: { id: u, name: 'x', phone: '0' } })
    apps.push(aid)
    return aid
  }
  const note = (u, co, jid, at) => rest('messages', 'POST', { id: id('dddddddd', apps.length + Math.floor(Math.random() * 9000) + 100), thread_user_id: u, sender_id: null, from_admin: true, company_id: co, job_id: jid, body: `${HEAD}\n지원해 주셔서 감사드려요.`, created_at: at, read_at: null })

  const JA = await job(1, C1, '가 행사584'), JB = await job(2, C1, '나 행사584'), JC = await job(3, C2, '다 행사584')
  // X: 결과 전 지원 세 곳 (우리 회사 2 · 둘째 회사 1) — 가장 오래 기다린 건 JA(50시간) → JC(40시간) → JB(30시간)
  await app(1, JA, X, ago(50)); await app(2, JB, X, ago(30)); await app(3, JC, X, ago(40))
  // Y: 하루 전에 다른 회사(둘째)에서 기다림 안내를 받음 → 3일 안 지나서 이번엔 안 보냄
  await app(4, JB, Y, ago(30)); await note(Y, C2, JC, ago(24))
  // Z: 4일 전에 받음 → 3일 지났으니 이번엔 보냄 (아직 안내 안 한 공고 JB)
  await app(5, JB, Z, ago(30)); await note(Z, C2, JC, ago(24 * 4))
  // N: 막 지원(2시간) → 안 보냄
  await app(6, JA, N, ago(2))
  // V: 방금 지원한 두 공고(같은 회사) → 자동 답장 확인용
  await app(7, JA, V, ago(1)); await app(8, JB, V, ago(1))

  const b = await chromium.launch()
  const errs = []
  try {
    // ── 1. 저녁 안내 한 번: 한 사람에게 한 통 (가장 오래 기다린 공고 · 그 회사 문의함) ──
    const r1 = await cron()
    const x1 = await notes(X)
    ok('여러 곳에 지원한 사람(X): 한 번에 한 통만 (예전: 공고 수만큼 3통)', x1.length === 1, JSON.stringify(r1) + ' ' + x1.length)
    ok('그 한 통은 가장 오래 기다린 공고(JA) · 그 공고 회사 문의함', x1[0]?.job_id === JA && x1[0]?.company_id === C1, JSON.stringify(x1.map((m) => [m.job_id?.slice(-4), m.company_id?.slice(-4)])))
    ok('문장은 그대로 세 줄 (감사 · 까닭 · 약속) + 공고 이름', (x1[0]?.body ?? '').split('\n').length === 4 && (x1[0]?.body ?? '').includes('가 행사584'))
    ok('하루 전에 다른 회사에서 받은 사람(Y): 3일 안 지나서 건너뜀', (await notes(Y)).length === 1)
    const z1 = await notes(Z)
    ok('4일 전에 받은 사람(Z): 다시 한 통 (아직 안내 안 한 JB · 우리 회사)', z1.length === 2 && z1[1]?.job_id === JB && z1[1]?.company_id === C1, JSON.stringify(z1.map((m) => m.job_id?.slice(-4))))
    ok('막 지원한 사람(N, 2시간): 안 보냄', (await notes(N)).length === 0)
    ok('방금 지원한 사람(V): 안 보냄', (await notes(V)).length === 0)

    // ── 2. 또 돌려도: 3일 안엔 같은 사람에게 더 안 감 ──
    await cron()
    ok('다음 저녁(3일 안): X에게 더 안 감 (예전: 남은 공고 두 개도 따로)', (await notes(X)).length === 1)
    ok('다음 저녁(3일 안): Z에게도 더 안 감', (await notes(Z)).length === 2)

    // ── 3. 3일이 지나면: 아직 안내 안 한 공고 중 가장 오래 기다린 것 하나 (같은 공고엔 다시 안 감) ──
    await rest(`messages?id=eq.${x1[0].id}`, 'PATCH', { created_at: ago(24 * 4) })
    await cron()
    const x2 = await notes(X)
    ok('3일 지나면 X에게 한 통 더 (JC · 둘째 회사 문의함)', x2.length === 2 && x2[1]?.job_id === JC && x2[1]?.company_id === C2, JSON.stringify(x2.map((m) => [m.job_id?.slice(-4), m.company_id?.slice(-4)])))
    ok('같은 공고(JA)엔 다시 안 감', x2.filter((m) => m.job_id === JA).length === 1)
    await cron()
    ok('그다음 저녁: 또 3일 쉼', (await notes(X)).length === 2)

    // ── 4. '확정 여부가 궁금해요' 자동 답장: 같은 회사엔 하루 한 번 ──
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(V), url: D }, { name: 'alba_roster', value: roster(V), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    const ask = async (jid) => {
      await p.goto(`${D}/me/chat?job=${jid}&ask=confirm`, { waitUntil: 'networkidle' })
      const chip = p.locator('[data-quick-lead], [data-quick-replies] button').first()
      await chip.waitFor({ timeout: 15000 }).catch(() => {})
      await chip.click()
      await p.locator('textarea[name=body]').press('Enter')
      await p.waitForTimeout(1500)
      await p.waitForLoadState('networkidle').catch(() => {})
    }
    await ask(JA)
    const v1 = await notes(V)
    ok('결과 전에 물으면 바로 한 번 답장 (JA · 우리 회사)', v1.length === 1 && v1[0]?.job_id === JA && v1[0]?.company_id === C1, JSON.stringify(v1.map((m) => m.job_id?.slice(-4))))
    await ask(JB)
    ok('같은 회사 다른 공고(JB)로 하루 안에 또 물어도 답장은 한 번만 (예전: 또 감)', (await notes(V)).length === 1)
    const asked = ((await rest(`messages?thread_user_id=eq.${V}`)) ?? []).filter((m) => !m.from_admin)
    ok('근무자가 보낸 문의는 두 번 다 담당자에게 그대로 감', asked.length === 2, String(asked.length))
    await ctx.close()

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const x of apps) await rest(`applications?id=eq.${x}`, 'DELETE')
    for (const x of jobs) await rest(`jobs?id=eq.${x}`, 'DELETE')
    for (const u of [X, Y, Z, N, V]) { await rest(`messages?thread_user_id=eq.${u}`, 'DELETE'); await rest(`users?id=eq.${u}`, 'DELETE') }
    await rest(`companies?id=eq.${C2}`, 'DELETE')
  }
  console.log(fails ? `\n${fails} FAIL` : '\nALL PASS')
  process.exit(fails ? 1 : 0)
})()
