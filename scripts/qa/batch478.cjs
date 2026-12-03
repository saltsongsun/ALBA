// 묶음 478 (정기 개선 2026-12-04 01:36 KST)
// 기능 · 여러 회사: 관리자 홈 '알림 받는 정도' — 소속 회사가 2곳 이상이면 제목 옆 '회사 n곳 모두 적용' (최고 관리자로 들러 본 회사는 안 셈 · 근무자 화면엔 없음)
// 기능 · 회사 간 자료 분리 점검 6 (다른 회사 공고 가져오기·복사 · 회사 코드 미리보기): 우리 회사(C1) 소속이 아닌 다른 회사 대표가
//   ① 새 공고 화면·관리자 홈에서 우리 회사 공고를 못 봄 ② 서버 동작을 직접 불러도 우리 공고 가져오기·복사가 막힘 (공고·기록 그대로)
//   ③ 회사 코드 미리보기는 그 사람 자신의 소속만 알려 줌 · 대조: 두 회사 모두 소속인 관리자는 같은 방법으로 가져와짐
// 디자인 · 고른 알림 단계 옆 ✓ (직접 고르면 0.2초 톡 · 처음 열 때·움직임 줄이기면 가만히) · 대금 시트 연동 화면 빈 안내가 연결 전/후에 맞게 · 360px
// node scripts/qa/batch478.cjs <default 앱> <default 가짜> <shots>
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
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004780c2', C3 = '99999999-0000-4000-8000-0000004780c3', M = 'aaaaaaaa-0000-4000-8000-0000004780a2'
const CODE = 'HWTEST78'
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
        for (const [k, v] of Object.entries(form)) body.append(`_1_${k}`, v)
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

;(async () => {
  const [j1] = await rest(`jobs?id=eq.${J}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  await rest(`companies?id=eq.${C1}`, 'PATCH', { join_code: CODE })
  // 다른 회사 C2(확인됨 · 공고 없음) + 그 대표 M · 아무도 소속이 아닌 C3 (최고 관리자 A에겐 'super'로만 보임)
  const at = new Date(Date.now() - 3600e3).toISOString()
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째478', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '셋째478', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표478', phone: '01047800002', is_super: false, push_level: 'all' })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  const c1Jobs = ((await rest(`jobs?company_id=eq.${C1}`)) ?? []).length
  const c2Jobs = async () => ((await rest(`jobs?company_id=eq.${C2}`)) ?? [])

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}, company) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    const cs = [{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }]
    if (company) cs.push({ name: 'hw_company', value: company, url: D })
    await ctx.addCookies(cs)
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }

  // ── 1. 대금 시트 연동 화면: 연결 전이면 '지금 연동하기'(없는 버튼) 대신 '연결 방법' 안내 ──
  const a = await mk(A)
  await a.goto(`${D}/admin/ledger`, { waitUntil: 'networkidle' })
  if ((await a.locator('[data-ledger-page]').count()) === 1 && (await a.locator('[data-ledger-run]').count()) === 0) {
    const empty = a.locator('[data-ledger-empty]')
    const t = one(await empty.textContent().catch(() => ''))
    const main = one(await a.locator('main').innerText())
    ok("연결 전 · 기록 없음: 빈 안내가 '위 ‘연결 방법’을 한 번만 하면 … 매일 아침 7시'", (await a.locator('[data-ledger-state="off"]').count()) === 1 && (await empty.getAttribute('data-ledger-empty')) === 'off' && t.includes('연결 방법') && t.includes('아침 7시'), t)
    ok("없는 '지금 연동하기' 버튼을 가리키지 않음 (화면에 그 글자도 버튼도 없음)", !main.includes('지금 연동하기') && (await a.locator('[data-ledger-card] button[type=submit]').count()) === 0)
    ok('360px 옆으로 안 밀림', await noSide(a))
    if (SHOTS) {
      await empty.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await a.waitForTimeout(300)
      await a.screenshot({ path: `${SHOTS}/478-ledger-empty.png` }).catch(() => {})
    }
  } else ok('(이 가짜 데이터에는 장부 화면이 없거나 기록이 있어 빈 안내 확인은 건너뜀)', true)

  // ── 2. 관리자 홈 '알림 받는 정도': 소속 회사 수 ──
  const box = a.locator('[data-push-settings] [data-push-level]')
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await box.scrollIntoViewIfNeeded()
  ok("소속 회사 1곳(+ 최고 관리자로만 보이는 회사): '회사 n곳' 표시 없음", (await box.count()) === 1 && (await a.locator('[data-push-scope]').count()) === 0)
  // A를 C2 대표로도 (두 회사 소속)
  await rest('company_members', 'POST', { company_id: C2, user_id: A, role: 'owner', created_at: at })
  await a.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await box.scrollIntoViewIfNeeded()
  const scope = a.locator('[data-push-scope]')
  const title = box.locator('p').first()
  ok("소속 2곳: 제목 옆 '회사 2곳 모두 적용' (C3처럼 들러 본 회사는 안 셈)", (await scope.getAttribute('data-push-scope')) === '2' && one(await scope.textContent()) === '회사 2곳 모두 적용')
  const tb = await title.evaluate((e) => ({ h: e.getBoundingClientRect().height, w: e.scrollWidth <= e.clientWidth + 1 }))
  ok('제목 줄은 한 줄 (360px · 잘림 없음)', tb.h < 30 && tb.w && (await scope.evaluate((e) => e.scrollWidth <= e.clientWidth + 1)), JSON.stringify(tb))
  // ✓: 처음엔 고른 쪽(전체)에 가만히
  const chk = box.locator('[data-level-check]')
  const anim = () => chk.evaluate((e) => [e.closest('[data-level]').getAttribute('data-level'), getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
  const s0 = await anim().catch(() => [])
  ok("처음 열면 '전체' 옆 ✓ 하나 · 움직임 없음", (await chk.count()) === 1 && s0[0] === 'all' && s0[1] === 'none', JSON.stringify(s0))
  await a.locator('[data-level="min"]').click()
  const s1 = await anim().catch(() => [])
  ok("'최소'를 누르면 ✓가 옮겨 가며 0.2초 톡", (await chk.count()) === 1 && s1[0] === 'min' && s1[1] === 'pop' && s1[2] === '0.2s', JSON.stringify(s1))
  await a.waitForFunction(() => (document.querySelector('[data-push-settings] [aria-live]')?.textContent ?? '').includes('최소 알림만'), null, { timeout: 8000 }).catch(() => {})
  ok('저장됨 (사람마다 하나 → 두 회사 모두 같은 단계)', ((await rest(`users?id=eq.${A}`)) ?? [])[0]?.push_level === 'min')
  ok('360px 옆으로 안 밀림', await noSide(a))
  if (SHOTS) {
    await a.waitForTimeout(300)
    await a.locator('[data-push-settings]').screenshot({ path: `${SHOTS}/478-push-scope.png` }).catch(() => {})
  }
  // 움직임 줄이기: ✓는 바로 (톡 없음)
  const ar = await mk(A, { reducedMotion: 'reduce' })
  await ar.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  await ar.locator('[data-push-settings] [data-level="all"]').click()
  const s2 = await ar.locator('[data-push-settings] [data-level-check]').evaluate((e) => [e.closest('[data-level]').getAttribute('data-level'), getComputedStyle(e).animationName]).catch(() => [])
  ok('움직임 줄이기면 ✓만 옮겨 가고 톡 없음', s2[0] === 'all' && s2[1] === 'none', JSON.stringify(s2))
  await ar.waitForFunction(() => (document.querySelector('[data-push-settings] [aria-live]')?.textContent ?? '').includes('모든 알림'), null, { timeout: 8000 }).catch(() => {})
  ok('다시 전체로 저장됨', ((await rest(`users?id=eq.${A}`)) ?? [])[0]?.push_level === 'all')
  // 근무자 내 정보: 회사 수 표시 없음 (✓는 같음)
  const w = await mk(W)
  await w.goto(`${D}/me/profile`, { waitUntil: 'networkidle' })
  ok("근무자 화면엔 '회사 n곳' 없음 · ✓는 고른 쪽에", (await w.locator('[data-push-level]').count()) === 1 && (await w.locator('[data-push-scope]').count()) === 0 && (await w.locator('[data-push-level] [data-level-check]').count()) === 1)

  // ── 3. 회사 간 자료 분리 점검 6 ──
  const m = await mk(M)
  await m.goto(`${D}/admin`, { waitUntil: 'networkidle' })
  ok("다른 회사 대표 홈: '내 다른 회사 공고로 시작' 없음 · 알림 제목 옆 회사 수 없음 (소속 1곳)", (await m.locator('[data-start-import]').count()) === 0 && (await m.locator('[data-push-scope]').count()) === 0)
  await m.goto(`${D}/admin/jobs/new?import=1`, { waitUntil: 'networkidle' })
  ok('다른 회사 대표 새 공고 화면: 가져오기 목록 없음 · 우리 공고 제목 안 보임', (await m.locator('[data-import-jobs]').count()) === 0 && !(await m.locator('main').innerText()).includes(j1.title))
  ok('점검 준비: 서버 주소를 찾음', !!idOf('admin', 'importJobFromCompany') && !!idOf('admin', 'copyJobToCompany') && !!idOf('team', 'joinCodeCompany'))
  const r1 = await call(m, 'admin', 'importJobFromCompany', [], { job: J })
  ok('다른 회사 대표가 우리 공고 가져오기를 직접 불러도 막힘 (안내만)', (r1.redirect + r1.text).includes('가져올 공고를 찾을 수 없어요') && (await c2Jobs()).length === 0, r1.redirect.slice(0, 120))
  const r2 = await call(m, 'admin', 'copyJobToCompany', [J], { company: C2 })
  ok('다른 회사 대표가 우리 공고 복사를 직접 불러도 막힘', (await c2Jobs()).length === 0 && !r2.redirect.includes('/edit'), r2.redirect.slice(0, 120))
  ok('우리 회사 공고 수 그대로', ((await rest(`jobs?company_id=eq.${C1}`)) ?? []).length === c1Jobs)
  const logs = ((await rest('audit_logs')) ?? []).filter((l) => l.actor_id === M && /^job\.(import|copy)/.test(String(l.action)))
  ok('다른 회사 대표 이름으로 남은 가져오기·복사 기록 없음', logs.length === 0, JSON.stringify(logs.map((l) => l.action)))
  const p1 = await call(m, 'team', 'joinCodeCompany', [CODE])
  ok("회사 코드 미리보기: 소속이 아닌 사람에겐 이름만 ('이미 관리자'·'이미 신청' 없음)", p1.text.includes(c1.company_name) && !p1.text.includes('"mine":true') && !p1.text.includes('"asked":true'), p1.text.slice(-120))
  const p2 = await call(a, 'team', 'joinCodeCompany', [CODE])
  ok("대조: 우리 회사 대표에겐 '이미 관리자'", p2.text.includes('"mine":true'), p2.text.slice(-120))
  // 대조: 두 회사 모두 소속(A)이 C2 화면에서 가져오면 됨
  const a2 = await mk(A, {}, C2)
  await a2.goto(`${D}/admin/jobs/new?import=1`, { waitUntil: 'networkidle' })
  ok('대조: 두 회사 소속 관리자(C2 화면)에겐 우리 공고가 가져오기 목록에', (await a2.locator(`[data-import-job="${J}"]`).count()) === 1)
  const r3 = await call(a2, 'admin', 'importJobFromCompany', [], { job: J })
  const got = await c2Jobs()
  ok('대조: 같은 방법으로 부르면 C2에 임시 저장으로 가져와짐 (고치기 화면으로)', got.length === 1 && got[0].title.startsWith(j1.title) && got[0].status === 'draft' && r3.redirect.includes(`/admin/jobs/${got[0]?.id}/edit`), r3.redirect.slice(0, 120))
  ok('원래 공고는 그대로 (우리 회사)', ((await rest(`jobs?id=eq.${J}`)) ?? [])[0]?.company_id === C1)

  await rest(`users?id=eq.${W}`, 'PATCH', { push_level: uw?.push_level ?? 'all' })
  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch478: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
