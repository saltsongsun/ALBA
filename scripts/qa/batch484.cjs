// 묶음 484 (정기 개선 2026-12-04 19:36 KST)
// 기능 · 정산 '새 계좌': 지급 전인데 최근 14일 안에 급여 계좌를 넣거나 바꾼 근무자 → 정산 탭 이름 아래 '새 계좌 M/D →' 칩 ·
//   정산 화면 '지금 정산할 일' 공고 줄에 '새 계좌 n명 →' (예전 계좌로 잘못 보내는 실수 막기)
//   오래전(14일 넘음)에 바꾼 사람 · 이미 지급한 사람은 칩 없음
// 디자인·인터랙션 · '새 계좌' 칩을 누르면 표가 옆으로 밀려 그 사람 계좌 칸이 화면 안에 들어오고 1.2초 동안 노랗게 빛남 ·
//   움직임 줄이기면 바로 옮기고 빛남 대신 노란 바탕만 · 360px 옆으로 안 밀림 · 칩 한 줄
// 기능 · 회사 간 자료 분리 점검 12 (공고 저장 · 서식 · 회사 바꾸기 · 회사 관리자 · 회사 설정): 다른 회사 대표가 서버 동작을 직접 불러도
//   우리 공고 고치기 · 우리 서식을 자기 공고에 붙이기 · 우리 서식 가져오기 · 우리 회사로 바꾸기 · 우리 회사 관리자 넣기·빼기 · 우리 회사 설정 고치기(쿠키 바꿔도)가 모두 막힘
//   빠진 기본 서식 불러오기는 자기 회사에만 · 대조: 우리 회사 대표는 공고에 우리 서식을 붙일 수 있고, 최고 관리자는 관리자를 넣을 수 있음
// node scripts/qa/batch484.cjs <default 앱> <default 가짜> <shots>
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
const TPL = 'ffffffff-0000-4000-8000-000000000007'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004840c2', M = 'aaaaaaaa-0000-4000-8000-0000004840a2'
const J2 = 'cccccccc-0000-4000-8000-000000484002' // 어제 끝난 우리 공고
const W3 = 'bbbbbbbb-0000-4000-8000-0000004840b3' // 20일 전에 계좌를 바꾼 사람
const W4 = 'bbbbbbbb-0000-4000-8000-0000004840b4' // 어제 계좌를 바꿨지만 이미 지급 완료
const att = (n) => `eeeeeeee-0000-4000-8000-00000004840${n}`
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
const kst = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const md = (iso) => { const d = new Date(new Date(iso).getTime() + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}` }

;(async () => {
  const today = kst(), yday = kst(-1)
  const at = new Date(Date.now() - 3600e3).toISOString()
  const recent = new Date(Date.now() - 864e5).toISOString() // 어제 바꿈
  const old = new Date(Date.now() - 20 * 864e5).toISOString() // 20일 전에 바꿈
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...jbase } = j1
  const [a0] = await rest(`attendance?job_id=eq.${J}`)
  const { job: _j, user: _u, ...abase } = a0

  // 근무자 셋: W(어제 새 계좌 · 지급 전) · W3(20일 전에 바꿈 · 지급 전) · W4(어제 바꿈 · 이미 지급)
  const acct = (no, changed) => ({ bank_name: '하나', bank_account_enc: encrypt(no), account_holder: '근무자', bank_changed_at: changed })
  await rest(`users?id=eq.${W}`, 'PATCH', acct('110123456789', recent))
  await rest('users', 'POST', { ...uw, id: W3, name: '오래바꿈484', phone: '01048400003', ...acct('220123456789', old) })
  await rest('users', 'POST', { ...uw, id: W4, name: '지급끝484', phone: '01048400004', ...acct('330123456789', recent) })
  // 어제 끝난 우리 공고 + 퇴근까지 끝난 근무 셋
  const j2 = { ...jbase, id: J2, company_id: C1, title: '어제 끝난 행사484', start_date: yday, end_date: yday, status: 'done', pay_day: '익월 10일' }
  await rest('jobs', 'POST', { ...j2, applications: [{ status: 'approved' }] })
  // 가짜 DB는 근무 줄에 붙은 user를 그대로 돌려주므로 사람 정보 전체를 붙임 (정산 화면 근무자별 합계가 이름으로 줄 세움)
  const work = async (n, uid, paid) => {
    const [u] = await rest(`users?id=eq.${uid}`)
    return rest('attendance', 'POST', {
      ...abase, id: att(n), job_id: J2, company_id: C1, user_id: uid, work_date: yday,
      clock_in: `${yday}T00:00:00Z`, clock_out: `${yday}T09:00:00Z`, paid, paid_at: paid ? at : null,
      job: j2, user: { ...u, rrn_enc: null, is_foreigner: false },
    })
  }
  await work(1, W, false)
  await work(2, W3, false)
  await work(3, W4, true)
  // 우리 서식은 우리 회사 것 · 다른 회사 C2(확인됨) + 그 대표 M
  await rest(`doc_templates?id=eq.${TPL}`, 'PATCH', { company_id: C1 })
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째484', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4841', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표484', phone: '01048400002', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })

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

  // ── 1. 정산 탭: '새 계좌' 칩은 W에게만 (W3 오래전 · W4 지급 완료는 없음)
  const a = await mk(A)
  await a.goto(`${D}/admin/jobs/${J2}?tab=pay`, { waitUntil: 'networkidle' })
  await a.locator('[data-pay-row]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const chips = await a.$$eval('[data-pay-newacc]', (els) => els.map((e) => ({ row: e.closest('tr')?.querySelector('a')?.textContent?.trim(), text: e.textContent.replace(/\s+/g, ' ').trim(), h: e.getBoundingClientRect().height })))
  ok("'새 계좌' 칩은 최근에 바꾼 지급 전 근무자에게만", chips.length === 1 && chips[0].row === uw.name, JSON.stringify(chips))
  ok(`칩 글자 '새 계좌 ${md(recent)} →'`, chips[0]?.text === `새 계좌 ${md(recent)} →`, chips[0]?.text)
  ok('칩은 한 줄', chips[0] && chips[0].h <= 26, String(chips[0]?.h))
  const accText = await a.$$eval('[data-pay-acc]', (els) => els.map((e) => ({ row: e.closest('tr')?.querySelector('a')?.textContent?.trim(), cls: e.className, t: e.textContent.trim() })))
  ok('새 계좌 칸 글자는 노란 갈색 (W만)', accText.filter((x) => /amber-800/.test(x.cls)).map((x) => x.row).join() === uw.name, JSON.stringify(accText))
  ok('계좌는 가려서 보임 (뒷자리만)', accText.every((x) => !/\d{8,}/.test(x.t)), JSON.stringify(accText.map((x) => x.t)))
  ok('360px 옆으로 안 밀림 (정산 탭)', await noSide(a))
  if (SHOTS) await a.locator('[data-pay-newacc]').first().scrollIntoViewIfNeeded().then(() => a.screenshot({ path: `${SHOTS}/484-pay-chip.png` })).catch(() => {})

  // ── 2. 칩을 누르면 표가 옆으로 밀려 계좌 칸이 화면 안 + 빛남
  const cell = a.locator('[data-pay-row]', { hasText: uw.name }).locator('[data-pay-acc]')
  const before = await cell.evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right } })
  ok('누르기 전엔 계좌 칸이 화면 밖 (오른쪽)', before.left > 360, JSON.stringify(before))
  await a.locator('[data-pay-newacc]').first().click()
  const flashed = await cell.evaluate((el) => el.hasAttribute('data-acc-flash') && getComputedStyle(el).animationName)
  ok('누르면 계좌 칸이 빛남 (acc-flash)', flashed === 'acc-flash', String(flashed))
  await a.waitForTimeout(700)
  const after = await cell.evaluate((el) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, pin: el.closest('tr').querySelector('td').getBoundingClientRect().right } })
  ok('표가 밀려 계좌 칸이 화면 안으로 (왼쪽 이름 칸에 가리지 않게)', after.left >= after.pin && after.right <= 360, JSON.stringify(after))
  if (SHOTS) await a.screenshot({ path: `${SHOTS}/484-pay-peek.png` })
  await a.waitForTimeout(900)
  ok('1.3초 뒤 빛남 표시가 사라짐', !(await cell.evaluate((el) => el.hasAttribute('data-acc-flash'))))
  ok('360px 옆으로 안 밀림 (누른 뒤)', await noSide(a))

  // ── 3. 움직임 줄이기: 바로 옮기고 노란 바탕만
  const r = await mk(A, { reducedMotion: 'reduce' })
  await r.goto(`${D}/admin/jobs/${J2}?tab=pay`, { waitUntil: 'networkidle' })
  await r.locator('[data-pay-newacc]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const rc = r.locator('[data-pay-row]', { hasText: uw.name }).locator('[data-pay-acc]')
  await r.locator('[data-pay-newacc]').first().click()
  // ✏️ 정기 개선 2026-12-22 00:35: 화면 두 번 그린 뒤에 읽기 — 움직임 줄이기 전역 규칙(모든 칸 transition 0.01ms)이라 누른 그 순간엔 아직 투명으로 읽힘 (앱은 바로 노랑 · 시험만 고침)
  //   예전: 누르자마자 바로 getComputedStyle (빠른 기계에서만 통과)
  const rs = await rc.evaluate(async (el) => { await new Promise((res) => requestAnimationFrame(() => requestAnimationFrame(res))); const s = getComputedStyle(el); const b = el.getBoundingClientRect(); return { anim: s.animationName, bg: s.backgroundColor, left: b.left, right: b.right, pin: el.closest('tr').querySelector('td').getBoundingClientRect().right } })
  ok('움직임 줄이기: 빛나지 않고 노란 바탕', rs.anim === 'none' && rs.bg === 'rgb(254, 243, 199)', JSON.stringify(rs))
  ok('움직임 줄이기: 바로 계좌 칸이 화면 안', rs.left >= rs.pin && rs.right <= 360, JSON.stringify(rs))
  // 어두운 화면: 글자가 밝은 노랑이 되므로 바탕은 어두운 노랑 (밝은 바탕에 밝은 글자로 안 보이는 일 없게)
  await r.waitForTimeout(1400) // 누른 뒤 1.3초에 빛남 표시가 지워지므로 그 뒤에
  await rc.evaluate((el) => { document.documentElement.setAttribute('data-theme', 'dark'); el.setAttribute('data-acc-flash', '') })
  await r.waitForTimeout(150) // 색 바뀜이 끝난 뒤 읽기
  const dk = await rc.evaluate((el) => { const s = getComputedStyle(el); return { bg: s.backgroundColor, fg: s.color, print: !!document.querySelector('.print-sheet') } })
  ok('어두운 화면: 빛남 바탕이 어두운 노랑 · 글자는 밝은 노랑 (대비)', dk.bg === 'rgb(74, 58, 18)' && dk.fg === 'rgb(252, 211, 77)' && !dk.print, JSON.stringify(dk))

  // ── 4. 정산 화면 '지금 정산할 일': '새 계좌 1명 →' → 그 정산 탭
  await a.goto(`${D}/admin/reports`, { waitUntil: 'networkidle' })
  const row = a.locator(`[data-settle-row="${J2}"]`)
  await row.waitFor({ timeout: 15000 }).catch(() => {})
  const sn = row.locator('[data-settle-newacc]')
  ok("정산 화면 공고 줄에 '새 계좌 1명 →'", ((await sn.textContent().catch(() => '')) ?? '').replace(/\s+/g, ' ').trim() === '새 계좌 1명 →', await sn.textContent().catch(() => 'none'))
  ok('정산 화면 360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await row.scrollIntoViewIfNeeded().then(() => a.screenshot({ path: `${SHOTS}/484-settle-newacc.png` })).catch(() => {})
  await sn.click()
  await a.waitForURL(/tab=pay/, { timeout: 15000 }).catch(() => {})
  ok('누르면 그 공고 정산 탭으로', a.url().includes(`/admin/jobs/${J2}`) && a.url().includes('tab=pay'), a.url())

  // ── 5. 자료 분리 점검 12: 다른 회사 대표 M
  const m = await mk(M)
  await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  const jobForm = (title, extra = {}) => ({ title, start_date: kst(3), end_date: kst(3), start_time: '09:00', end_time: '18:00', hourly_wage: '10320', status: 'open', ...extra })
  // 5-1 우리 공고 고치기
  const r1 = await call(m, 'admin', 'saveJob', [J, null], jobForm('해킹484'))
  const [jNow] = await rest(`jobs?id=eq.${J}`)
  ok('다른 회사: 우리 공고 고치기 막힘', r1.text.includes('공고를 찾을 수 없습니다') && jNow.title === j1.title, `${r1.status} ${jNow.title}`)
  // 5-2 자기 새 공고에 우리 서식 붙이기 → 서식은 빠짐
  const r2 = await call(m, 'admin', 'saveJob', [null, null], jobForm('둘째새공고484', { required_docs: TPL }))
  const [mj] = await rest(`jobs?title=eq.${encodeURIComponent('둘째새공고484')}`)
  ok('다른 회사: 새 공고는 자기 회사에 · 우리 서식은 안 붙음', mj && mj.company_id === C2 && !(mj.required_docs ?? []).includes(TPL), JSON.stringify({ r: r2.redirect.slice(0, 40), co: mj?.company_id, docs: mj?.required_docs }))
  // 5-3 우리 서식 가져오기
  const r3 = await call(m, 'admin', 'copyTemplateHere', [TPL])
  const c2tpl = (await rest(`doc_templates?company_id=eq.${C2}`)) ?? []
  ok('다른 회사: 우리 서식 가져오기 막힘', r3.text.includes('가져올 서식을 찾을 수 없어요') && c2tpl.length === 0, `${c2tpl.length}`)
  // 5-4 빠진 기본 서식 불러오기 → 자기 회사에만
  const c1Before = ((await rest(`doc_templates?company_id=eq.${C1}`)) ?? []).length
  await call(m, 'admin', 'restoreDefaultTemplatesHere', [])
  const c2After = (await rest(`doc_templates?company_id=eq.${C2}`)) ?? []
  const c1After = ((await rest(`doc_templates?company_id=eq.${C1}`)) ?? []).length
  ok('기본 서식 불러오기는 자기 회사에만', c2After.length > 0 && c1After === c1Before, `C2 ${c2After.length} · C1 ${c1Before}→${c1After}`)
  // 5-5 우리 회사로 바꾸기
  const r5 = await call(m, 'company', 'switchCompany', [], { company: C1 })
  const ck = (await m.context().cookies()).find((c) => c.name === 'hw_company')
  ok('다른 회사: 우리 회사로 바꾸기 막힘', r5.redirect.includes('들어갈 수 없는 회사') && ck?.value !== C1, `${r5.redirect.slice(0, 40)} · ${ck?.value ?? '-'}`)
  // 5-6·7 우리 회사 관리자 넣기·빼기 (최고 관리자만)
  const r6 = await call(m, 'company', 'addCompanyAdmin', [C1, null], { phone: '01048400009', name: '몰래관리자484', role: 'owner' })
  const sneak = (await rest('users?phone=eq.01048400009')) ?? []
  ok('다른 회사: 우리 회사 관리자 넣기 막힘', sneak.length === 0 && !r6.text.includes('관리자로 추가'), `${r6.redirect} · ${sneak.length}`)
  await call(m, 'company', 'removeCompanyAdmin', [C1, A])
  const stillA = (await rest(`company_members?company_id=eq.${C1}&user_id=eq.${A}`)) ?? []
  ok('다른 회사: 우리 회사 관리자 빼기 막힘', stillA.length === 1, String(stillA.length))
  // 5-8 회사 설정: 자기 회사만 바뀜 · 쿠키를 우리 회사로 바꿔도 우리 회사는 그대로
  await call(m, 'admin', 'saveSettings', [null], { company_name: '둘째바뀜484', default_hourly_wage: '10320' })
  let [c1n] = await rest(`companies?id=eq.${C1}`)
  let [c2n] = await rest(`companies?id=eq.${C2}`)
  ok('회사 설정 저장은 자기 회사만', c2n.company_name === '둘째바뀜484' && c1n.company_name === c1.company_name, `${c2n.company_name} / ${c1n.company_name}`)
  await m.context().addCookies([{ name: 'hw_company', value: C1, url: D }])
  await call(m, 'admin', 'saveSettings', [null], { company_name: '해킹484', default_hourly_wage: '10320' })
  ;[c1n] = await rest(`companies?id=eq.${C1}`)
  ok('쿠키를 우리 회사로 바꿔도 우리 회사 설정은 그대로', c1n.company_name === c1.company_name, c1n.company_name)
  const mLogs = ((await rest('audit_logs')) ?? []).filter((l) => l.actor_id === M && l.company_id === C1)
  ok('다른 회사 대표의 우리 회사 기록 없음', mLogs.length === 0, mLogs.map((l) => l.action).join())

  // ── 6. 대조: 우리 대표는 우리 서식을 공고에 붙일 수 있음 · 최고 관리자는 관리자를 넣을 수 있음
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await call(a, 'admin', 'saveJob', [null, null], jobForm('우리새공고484', { required_docs: TPL }))
  const [aj] = await rest(`jobs?title=eq.${encodeURIComponent('우리새공고484')}`)
  ok('대조: 우리 대표는 우리 서식을 붙인 공고를 만듦', aj && aj.company_id === C1 && (aj.required_docs ?? []).includes(TPL), JSON.stringify({ co: aj?.company_id, docs: aj?.required_docs }))
  const r8 = await call(a, 'company', 'addCompanyAdmin', [C2, null], { phone: '01048400008', name: '새관리자484', role: 'admin' })
  const [nu] = (await rest('users?phone=eq.01048400008')) ?? []
  const nm = nu ? (await rest(`company_members?company_id=eq.${C2}&user_id=eq.${nu.id}`)) ?? [] : []
  ok('대조: 최고 관리자는 관리자를 넣을 수 있음', nm.length === 1, `${r8.status} ${nm.length}`)

  ok('자바스크립트 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED'); process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
