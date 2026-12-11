// 묶음 541 (✏️ 정기 개선 2026-12-12 01:35 KST)
// 기능 · 근무자 휴대폰 / 관리자 정산: 계좌번호와 은행 칸이 엇갈려 보이면 알려 줌 (잘못된 은행 → 입금이 되돌아와 급여가 늦어지는 일을 막음)
//   · 짐작은 틀리기 어려운 번호 모양만: 앞자리 3333 · 13자리 = 카카오뱅크 / 앞자리 1002 · 13자리 = 우리은행 (자리 수가 다르면 안 봄)
//   · 가입·내 정보·업체 등록 계좌 칸 아래: '카카오뱅크 계좌 같아요 · 지금 고른 은행: …' + '카카오뱅크로 고르기/바꾸기' · '그대로'
//     고르기 → 은행 칸이 바뀌고 반짝 · '✓ 카카오뱅크로 골랐어요' · 막지는 않음 (저장·가입은 그대로)
//   · 관리자 정산 탭·근무자 상세 계좌 옆: '⚠ 은행 확인 · 카카오뱅크?' (엇갈린 사람만 · 번호는 가린 그대로 · 다른 회사 정산 탭은 원래대로 못 봄)
// 디자인 · 고르기 전 은행 칸('은행 선택')은 흐린 글자 → 고르면 진한 글자 · 안내 0.25초 톡 (쓰다가 엇갈릴 때만 · 처음 열 때는 조용히)
//   · 움직임 줄이기면 안 움직임 · 360px 옆으로 안 밀림
// node scripts/qa/batch541.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac, createCipheriv, randomBytes } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const ENC = 'AAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAA='
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const encrypt = (plain) => { const iv = randomBytes(12); const c = createCipheriv('aes-256-gcm', Buffer.from(ENC, 'base64'), iv); const b = Buffer.concat([c.update(plain, 'utf8'), c.final()]); return 'v1:' + Buffer.concat([iv, c.getAuthTag(), b]).toString('base64') }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x5410000 + n).toString(16).padStart(12, '0')}`
const C2 = id('99999999', 1), M2 = id('aaaaaaaa', 1)
const WK = id('bbbbbbbb', 1), WW = id('bbbbbbbb', 2), WN = id('bbbbbbbb', 3), WT = id('bbbbbbbb', 4), WX = id('bbbbbbbb', 5)
const J2 = id('cccccccc', 1), J3 = id('cccccccc', 2)
const att = (n) => id('dddddddd', n)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

;(async () => {
  const yday = kday(-1)
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...jbase } = j1
  const [a0] = await rest(`attendance?job_id=eq.${J}`)
  const { job: _j, user: _u, ...abase } = a0

  // 근무자 넷: WK 카카오 번호인데 NH 고름(엇갈림) · WW 우리 번호 + 우리은행(맞음) · WN 카카오 번호 + 카카오뱅크(맞음) · WT 12자리(모름)
  const acct = (bank, no) => ({ bank_name: bank, bank_account_enc: encrypt(no), account_holder: null, bank_changed_at: null })
  const people = [
    [WK, '엇갈림541', 'NH농협은행', '3333011234567'],
    [WW, '우리맞음541', '우리은행', '1002123456789'],
    [WN, '카뱅맞음541', '카카오뱅크', '3333029876543'],
    [WT, '모름541', 'NH농협은행', '333301234567'],
  ]
  for (const [u, name, bank, no] of people) await rest('users', 'POST', { ...uw, id: u, name, phone: `0105410${String(people.findIndex((p) => p[0] === u)).padStart(4, '0')}`, ...acct(bank, no) })
  // 어제 끝난 우리 공고 + 근무 넷 (가짜 DB는 근무 줄에 붙은 user를 그대로 돌려줌)
  const j2 = { ...jbase, id: J2, company_id: C1, title: '어제 끝난 행사541', start_date: yday, end_date: yday, status: 'done', pay_day: '익월 10일' }
  await rest('jobs', 'POST', { ...j2, applications: [{ status: 'approved' }] })
  const work = async (n, uid, job, co) => {
    const [u] = await rest(`users?id=eq.${uid}`)
    return rest('attendance', 'POST', {
      ...abase, id: att(n), job_id: job.id, company_id: co, user_id: uid, work_date: yday,
      clock_in: `${yday}T00:00:00Z`, clock_out: `${yday}T09:00:00Z`, paid: false, paid_at: null,
      job, user: { ...u, rrn_enc: null, is_foreigner: false },
    })
  }
  await work(1, WK, j2, C1)
  await work(2, WW, j2, C1)
  await work(3, WN, j2, C1)
  await work(4, WT, j2, C1)
  // 근무자 상세에서 계좌가 보이려면 우리 회사 공고에 지원 기록이 있어야 함 (원래 규칙)
  for (const [n, u] of [[1, WK], [2, WW]]) {
    const [row] = await rest(`users?id=eq.${u}`)
    await rest('applications', 'POST', { id: id('eeeeeeee', n), job_id: J2, user_id: u, status: 'approved', position: null, available_dates: null, created_at: at, job: j2, user: { ...row, rrn_enc: null, is_foreigner: false } })
  }
  // 다른 회사 C2 + 그 회사 공고 J3 + 엇갈린 계좌 WX (우리 회사 관리자 A는 못 봐야 함)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째541', verified: true, join_code: 'ZZZZ5411', created_at: at })
  await rest('users', 'POST', { ...ua, id: M2, name: '둘째대표541', phone: '01054119999', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M2, role: 'owner', created_at: at })
  await rest('users', 'POST', { ...uw, id: WX, name: '다른회사541', phone: '01054110005', ...acct('신한은행', '1002987654321') })
  const j3 = { ...j2, id: J3, company_id: C2, title: '둘째 행사541' }
  await rest('jobs', 'POST', { ...j3, applications: [{ status: 'approved' }] })
  await work(5, WX, j3, C2)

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
  const typeAcct = async (p, sel, v) => {
    await p.fill(sel, '')
    await p.locator(sel).pressSequentially(v, { delay: 8 })
    await sleep(80)
  }
  const guess = (p) => p.$$eval('[data-bank-guess]', (els) => els.map((e) => ({ bank: e.getAttribute('data-bank-guess'), t: e.textContent.replace(/\s+/g, ' ').trim(), pop: e.className.includes('animate-pop'), anim: getComputedStyle(e).animationName })))

  // ── 1. 관리자 정산 탭: 엇갈린 WK에게만 칩 · 번호는 가린 그대로
  const a = await mk(A)
  await a.goto(`${D}/admin/jobs/${J2}?tab=pay`, { waitUntil: 'networkidle' })
  await a.locator('[data-pay-row]').first().waitFor({ timeout: 15000 }).catch(() => {})
  const chips = await a.$$eval('[data-bank-check]', (els) => els.map((e) => ({ bank: e.getAttribute('data-bank-check'), row: e.closest('tr')?.textContent?.replace(/\s+/g, ' ') ?? '', t: e.textContent.replace(/\s+/g, ' ').trim(), title: e.getAttribute('title') })))
  ok('정산 탭 칩은 엇갈린 한 사람만', chips.length === 1 && chips[0].row.includes('엇갈림541'), JSON.stringify(chips.map((c) => c.row.slice(0, 20))))
  ok("칩 글 '⚠ 은행 확인 · 카카오뱅크?'", chips[0]?.t === '⚠ 은행 확인 · 카카오뱅크?', chips[0]?.t)
  ok('칩 설명(title)에 짐작한 은행', (chips[0]?.title ?? '').includes('카카오뱅크 같아요'), chips[0]?.title)
  const accCell = one(await a.locator('[data-pay-row]', { hasText: '엇갈림541' }).locator('[data-pay-acc]').textContent().catch(() => ''))
  ok('계좌 칸은 은행 + 가린 번호 그대로 (칩은 아래 줄)', accCell.startsWith('NH농협은행') && !accCell.includes('3333011234567') && !accCell.includes('카카오뱅크?'), accCell)
  const under = await a.locator('[data-pay-row]', { hasText: '엇갈림541' }).locator('[data-bank-check]').evaluate((c) => { const acc = c.closest('td').querySelector('[data-pay-acc]').getBoundingClientRect(); const r = c.getBoundingClientRect(); return { below: r.top >= acc.bottom - 1, sameTd: c.closest('td') === c.closest('td').querySelector('[data-pay-acc]').closest('td'), w: r.width, accW: acc.width } }).catch(() => null)
  ok('칩은 같은 칸 계좌 아래 줄 · 계좌 칸보다 많이 넓지 않음', !!under && under.below && under.sameTd && under.w <= under.accW + 40, JSON.stringify(under))
  const html = await a.content()
  ok('화면 어디에도 계좌번호 전체가 안 보임', !html.includes('3333011234567') && !html.includes('3333-01-1234567'))
  ok('맞는 사람(우리·카뱅)·12자리는 칩 없음', !chips.some((c) => /우리맞음541|카뱅맞음541|모름541/.test(c.row.slice(0, 40))))
  ok('정산 탭 360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) await a.locator('[data-bank-check]').first().scrollIntoViewIfNeeded().then(() => a.screenshot({ path: `${SHOTS}/541-pay-chip.png` })).catch(() => {})

  // ── 2. 근무자 상세: WK는 칩 · WW는 없음
  await a.goto(`${D}/admin/workers/${WK}`, { waitUntil: 'networkidle' })
  const wkChip = one(await a.locator('[data-bank-check]').first().textContent({ timeout: 8000 }).catch(() => ''))
  ok("근무자 상세 계좌 옆 '⚠ 은행 확인 · 카카오뱅크?'", wkChip === '⚠ 은행 확인 · 카카오뱅크?', wkChip)
  await a.goto(`${D}/admin/workers/${WW}`, { waitUntil: 'networkidle' })
  ok('맞는 사람 상세는 칩 없음', (await a.locator('[data-bank-check]').count()) === 0)

  // ── 3. 다른 회사 정산 탭은 원래대로 못 봄 (칩도 안 보임)
  await a.goto(`${D}/admin/jobs/${J3}?tab=pay`, { waitUntil: 'networkidle' }).catch(() => {})
  const other = await a.content()
  ok('다른 회사 공고 정산 탭: 그 사람·칩 안 보임', !other.includes('다른회사541') && (await a.locator('[data-bank-check]').count()) === 0)
  // 둘째 회사 대표 M2는 자기 회사 사람의 칩을 봄 (대조)
  const m2 = await mk(M2)
  await m2.goto(`${D}/admin/jobs/${J3}?tab=pay`, { waitUntil: 'networkidle' })
  const m2chips = await m2.$$eval('[data-bank-check]', (els) => els.map((e) => e.getAttribute('data-bank-check')))
  ok('대조: 둘째 회사 대표는 자기 회사 사람 칩(우리은행?)을 봄', m2chips.length === 1 && m2chips[0] === '우리은행', JSON.stringify(m2chips))
  ok('대조: 둘째 회사 정산 탭에 우리 회사 사람 없음', !(await m2.content()).includes('엇갈림541'))
  // 둘째 회사 대표(슈퍼 아님)가 우리 회사 공고 정산 탭·근무자 상세를 열어도 우리 사람·칩이 안 보임
  await m2.goto(`${D}/admin/jobs/${J2}?tab=pay`, { waitUntil: 'networkidle' }).catch(() => {})
  ok('다른 회사 대표: 우리 공고 정산 탭에 우리 사람·칩 없음', !(await m2.content()).includes('엇갈림541') && (await m2.locator('[data-bank-check]').count()) === 0)
  await m2.goto(`${D}/admin/workers/${WK}`, { waitUntil: 'networkidle' }).catch(() => {})
  ok('다른 회사 대표: 우리 근무자 상세에 은행 칩·계좌 없음', (await m2.locator('[data-bank-check]').count()) === 0 && !(await m2.content()).includes('********4567'))

  // ── 4. 근무자 내 정보: 처음 열 때부터 엇갈린 계좌 → 조용히 보임 · 바꾸기 누르면 은행 칸이 바뀌고 반짝
  const wk = await mk(WK)
  await wk.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
  await wk.locator('[data-bank-guess]').waitFor({ timeout: 10000 }).catch(() => {})
  let g = await guess(wk)
  ok('내 정보: 열자마자 카카오뱅크 안내', g.length === 1 && g[0].bank === '카카오뱅크', JSON.stringify(g))
  ok("내 정보: '카카오뱅크 계좌 같아요 · 앞자리 3333 · 13자리 · 지금 고른 은행: NH농협은행'", /카카오뱅크 계좌 같아요/.test(g[0]?.t) && g[0]?.t.includes('앞자리 3333 · 13자리 · 지금 고른 은행: NH농협은행'), g[0]?.t)
  ok("내 정보: 버튼 '카카오뱅크로 바꾸기' · '그대로'", g[0]?.t.includes('카카오뱅크로 바꾸기') && g[0]?.t.includes('그대로'), g[0]?.t)
  ok('내 정보: 처음 열 때는 톡 없음 (조용히)', g[0] && !g[0].pop, JSON.stringify(g[0]))
  ok('내 정보 360px 옆으로 안 밀림', await noSide(wk))
  if (SHOTS) await wk.locator('[data-bank-guess]').scrollIntoViewIfNeeded().then(() => wk.screenshot({ path: `${SHOTS}/541-profile-guess.png` })).catch(() => {})
  await wk.click('[data-bank-guess-pick]')
  await sleep(150)
  const sel = await wk.$eval('#bank_name', (e) => ({ v: e.value, flash: e.hasAttribute('data-flash'), focus: document.activeElement === e }))
  ok('바꾸기 → 은행 칸이 카카오뱅크 · 반짝 · 은행 칸에 초점', sel.v === '카카오뱅크' && sel.flash && sel.focus, JSON.stringify(sel))
  const done = one(await wk.locator('[data-bank-guess-done]').textContent({ timeout: 3000 }).catch(() => ''))
  ok("'✓ 카카오뱅크로 골랐어요' · 안내는 사라짐", done === '✓ 카카오뱅크로 골랐어요' && (await guess(wk)).length === 0, done)
  ok('저장 안 한 변경 → 저장 바가 뜸 (원래 동작 그대로 · 바로 저장되지 않음)', await wk.locator('[data-unsaved]').first().waitFor({ timeout: 3000 }).then(() => true).catch(() => false))
  if (SHOTS) await wk.screenshot({ path: `${SHOTS}/541-profile-fixed.png` })
  // 다시 다른 은행 → 안내가 다시 (이번엔 쓰다가 생겼으니 톡)
  await wk.selectOption('#bank_name', '신한은행')
  await sleep(100)
  g = await guess(wk)
  ok('다른 은행을 고르면 다시 안내 · 톡 0.25초', g.length === 1 && g[0].pop && g[0].t.includes('지금 고른 은행: 신한은행'), JSON.stringify(g))
  await wk.click('[data-bank-guess-skip]')
  await sleep(80)
  ok("'그대로' → 닫힘 (막지 않음)", (await guess(wk)).length === 0)

  // ── 5. 가입: 은행 칸 흐린 글자 → 계좌번호 쓰다가 엇갈리면 톡 · 고르기 · 조사(으로) · 자리 수 다르면 없음
  const s = await mk(null)
  await s.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
  await s.locator('#bank_account').waitFor({ timeout: 10000 })
  const col = () => s.evaluate(() => {
    const sel = document.querySelector('#bank_name')
    const inp = document.querySelector('#account_holder') || document.querySelector('#bank_account')
    const a = getComputedStyle(sel).color, b = getComputedStyle(inp).color
    return { sel: a, ink: b, muted: a !== b }
  })
  const c0 = await col()
  ok("가입: 고르기 전 '은행 선택'은 흐린 글자", c0.muted && (await s.$eval('#bank_name', (e) => e.hasAttribute('data-placeholder'))), JSON.stringify(c0))
  await typeAcct(s, '#bank_account', '3333-01-1234567')
  g = await guess(s)
  ok("가입: 쓰다가 엇갈림 → '카카오뱅크 계좌 같아요 · 지금 고른 은행: 없음'", g.length === 1 && g[0].bank === '카카오뱅크' && g[0].t.includes('지금 고른 은행: 없음'), JSON.stringify(g))
  ok("가입: 버튼 '카카오뱅크로 고르기' · 톡", g[0]?.t.includes('카카오뱅크로 고르기') && g[0]?.pop && g[0]?.anim !== 'none', JSON.stringify(g[0]))
  ok('가입 360px 옆으로 안 밀림 (안내가 떠도)', await noSide(s))
  if (SHOTS) await s.locator('[data-bank-guess]').scrollIntoViewIfNeeded().then(() => s.screenshot({ path: `${SHOTS}/541-signup-guess.png` })).catch(() => {})
  // 버튼이 한 줄에 다 보임 (글자가 잘리거나 칸 밖으로 안 나감)
  const fit = await s.$eval('[data-bank-guess]', (box) => { const r = box.getBoundingClientRect(); return [...box.querySelectorAll('button')].every((bt) => { const q = bt.getBoundingClientRect(); return q.right <= r.right + 0.5 && q.left >= r.left - 0.5 && bt.scrollWidth <= bt.clientWidth + 1 }) })
  ok('안내 버튼이 칸 안에 다 보임', fit)
  await s.click('[data-bank-guess-skip]')
  await sleep(60)
  ok("가입: '그대로' → 닫힘", (await guess(s)).length === 0)
  await typeAcct(s, '#bank_account', '3333-01-12345')
  ok('가입: 12자리면 안 봄', (await guess(s)).length === 0)
  await typeAcct(s, '#bank_account', '3333-01-123456789')
  ok('가입: 15자리면 안 봄', (await guess(s)).length === 0)
  await typeAcct(s, '#bank_account', '1002-123-456789')
  g = await guess(s)
  ok("가입: 1002 · 13자리 → '우리은행으로 고르기' (받침 있으면 '으로')", g.length === 1 && g[0].bank === '우리은행' && g[0].t.includes('우리은행으로 고르기'), JSON.stringify(g))
  await s.click('[data-bank-guess-pick]')
  await sleep(250)
  const c1x = await col()
  const v1 = await s.$eval('#bank_name', (e) => e.value)
  ok('가입: 고르기 → 은행 칸 우리은행 · 진한 글자', v1 === '우리은행' && !c1x.muted, JSON.stringify({ v1, ...c1x }))
  ok("가입: '✓ 우리은행으로 골랐어요'", one(await s.locator('[data-bank-guess-done]').textContent().catch(() => '')) === '✓ 우리은행으로 골랐어요')
  await s.selectOption('#bank_name', 'NH농협은행')
  await sleep(80)
  g = await guess(s)
  ok("가입: 다른 은행 → '우리은행으로 바꾸기' · 지금 고른 은행: NH농협은행", g.length === 1 && g[0].t.includes('우리은행으로 바꾸기') && g[0].t.includes('지금 고른 은행: NH농협은행'), JSON.stringify(g))
  await s.selectOption('#bank_name', '')
  await sleep(250)
  ok("가입: 다시 '은행 선택'이면 흐린 글자로", (await col()).muted)

  // ── 6. 업체 등록(관리자): 같은 안내
  await a.goto(`${D}/admin/vendors?tab=list`, { waitUntil: 'networkidle' })
  const vf = a.locator('form:has(select[name=bank_name])').first()
  await a.evaluate(() => { const f = [...document.querySelectorAll('form')].find((x) => x.querySelector('select[name=bank_name]')); let d = f?.closest('details'); while (d) { d.open = true; d = d.parentElement?.closest('details') } })
  await sleep(350)
  await vf.locator('input[name=bank_account]').scrollIntoViewIfNeeded().catch(() => {})
  await vf.locator('input[name=bank_account]').pressSequentially('3333021112223', { delay: 8 }).catch(() => {})
  await sleep(100)
  const vg = await vf.locator('[data-bank-guess]').getAttribute('data-bank-guess', { timeout: 4000 }).catch(() => null)
  ok('업체 등록: 카카오뱅크 안내', vg === '카카오뱅크', String(vg))
  await vf.locator('[data-bank-guess-pick]').click().catch(() => {})
  await sleep(100)
  ok('업체 등록: 고르기 → 은행 칸 카카오뱅크', (await vf.locator('select[name=bank_name]').inputValue().catch(() => '')) === '카카오뱅크')
  ok('업체 목록 360px 옆으로 안 밀림', await noSide(a))

  // ── 7. 움직임 줄이기: 안내·칩이 안 움직임
  const r = await mk(null, { reducedMotion: 'reduce' })
  await r.goto(`${D}/signup?type=worker`, { waitUntil: 'networkidle' })
  await r.locator('#bank_account').waitFor({ timeout: 10000 })
  await r.locator('#bank_account').pressSequentially('3333011234567', { delay: 8 })
  await sleep(80)
  const rg = await guess(r)
  ok('움직임 줄이기: 안내는 보이고 애니메이션 없음', rg.length === 1 && rg[0].anim === 'none', JSON.stringify(rg))
  const ra = await mk(A, { reducedMotion: 'reduce' })
  await ra.goto(`${D}/admin/jobs/${J2}?tab=pay`, { waitUntil: 'networkidle' })
  const ranim = await ra.$eval('[data-bank-check]', (e) => getComputedStyle(e).animationName).catch(() => 'missing')
  ok('움직임 줄이기: 정산 탭 칩 애니메이션 없음', ranim === 'none', ranim)

  ok('페이지 오류 없음', errs.length === 0, errs.slice(0, 3).join(' | '))
  await b.close()
  console.log(fails ? `${fails} FAIL` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
