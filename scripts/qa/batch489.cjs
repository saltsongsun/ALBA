// 묶음 489 (정기 개선 2026-12-05 10:36 KST)
// 디자인·인터랙션 · 회사 설정 '관리자 초대 코드' (대표 관리자만):
//   방금(10분 안) 바꿨으면 제목 줄 오른쪽 초록 '방금 바꿈'(톡 0.25초) + 새 코드 글자가 차례로 톡 + '새 코드를 다시 알려 주세요' + 공유 버튼 파랗게
//   30일 안에 바꿨으면 'M/D 바꿈' (오늘이면 '오늘 HH:MM 바꿈') · 그보다 오래됐거나 바꾼 적 없으면 아무것도 없음 (예전처럼)
//   움직임 줄이기면 안 움직임 · 360px 옆으로 안 밀림
//   다른 회사가 코드를 바꾼 기록은 우리 회사 화면에 안 보임 (회사별 기록만)
// 기능 · 자료 분리 점검 15 (커뮤니티·관리자 초대·서식):
//   다른 회사 대표 M이 서버 동작을 직접 불러도(회사 쿠키를 우리 회사로 바꿔도) 우리 회사 초대 코드 바꾸기·가입 신청 승인/거절·기본 서식 넣기가 우리 회사에 안 닿음
//   최고 관리자가 아닌 M·근무자 X2: 커뮤니티 글 가리기·기능 켜기 막힘 · X2: 남의 글 지우기·고치기·댓글 지우기 막힘 · 남의 관리자 가입 신청 취소 안 됨
//   대조: 최고 관리자 A의 글 가리기·되돌리기 · 본인(W)의 댓글 지우기 · 본인(Y)의 신청 취소는 됨
// node scripts/qa/batch489.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-0000004890c2', M = 'aaaaaaaa-0000-4000-8000-0000004890a2'
const X2 = 'bbbbbbbb-0000-4000-8000-0000004890b2' // 관계없는 근무자
const Y = 'bbbbbbbb-0000-4000-8000-0000004890b3' // 우리 회사(C1)에 관리자 가입 신청한 사람
const P = 'dddddddd-0000-4000-8000-000000489001' // W의 커뮤니티 글
const CM = 'dddddddd-0000-4000-8000-000000489002' // W의 댓글
const RENEW = 'company.join_code_renew'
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
const iso = (msAgo) => new Date(Date.now() - msAgo).toISOString()
const kstMD = (msAgo) => { const d = new Date(Date.now() - msAgo + 9 * 3600e3); return `${d.getUTCMonth() + 1}/${d.getUTCDate()}` }

;(async () => {
  const at = iso(3600e3)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const code0 = c1.join_code ?? null // 처음 화면을 열 때 만들어질 수 있음 (끝에 이 값으로 되돌림)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  // 앞선 테스트가 남긴 우리 회사 코드 바꾼 기록은 잠시 빼 두고 끝에 되돌림 (처음 상태를 '바꾼 적 없음'으로)
  const oldRenews = ((await rest('audit_logs')) ?? []).filter((l) => l.action === RENEW && l.company_id === C1)
  for (const l of oldRenews) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE')
  const tplC1 = ((await rest(`doc_templates?company_id=eq.${C1}`)) ?? []).length
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째489', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ4891', created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표489', phone: '01048900003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  await rest('users', 'POST', { ...uw, id: X2, name: '다른근무489', phone: '01048900002', created_at: at, bank_account_enc: null })
  await rest('users', 'POST', { ...ua, id: Y, name: '신청자489', phone: '01048900004', is_super: false, created_at: at })
  await rest('company_join_requests', 'POST', { company_id: C1, user_id: Y, created_at: at })
  await rest('community_posts', 'POST', { id: P, author_id: W, category: 'free', title: '글489', body: '내용이에요 489', hidden_at: null, created_at: at })
  await rest('community_comments', 'POST', { id: CM, post_id: P, author_id: W, body: '댓글489', hidden_at: null, created_at: at })
  const fixtureAudit = []
  const addRenew = async (company, msAgo, actor = A) => {
    const r = await rest('audit_logs', 'POST', { actor_id: actor, action: RENEW, target_user_id: null, detail: null, ip: '1.1.1.1', company_id: company, created_at: iso(msAgo) })
    const row = Array.isArray(r) ? r[0] : r
    if (row?.id != null) fixtureAudit.push(row.id)
    return row
  }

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
  const team = async (p) => {
    await p.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    const card = p.locator('[data-join-code]').first()
    return {
      code: one(await card.innerText().catch(() => '')).replace(/\s/g, ''),
      renewed: await p.locator('[data-join-code-renewed]').getAttribute('data-join-code-renewed').catch(() => null),
      label: one(await p.locator('[data-join-code-renewed]').innerText().catch(() => '')),
      hint: await p.locator('[data-join-code-hint]').count(),
      chars: await p.locator('[data-join-code-char]').count(),
      share: (await p.locator('[data-join-tools] button').first().getAttribute('class').catch(() => '')) ?? '',
    }
  }

  // ── 1. 바꾼 적 없음: 예전 그대로
  const a = await mk(A)
  let t = await team(a)
  const codeSeen = (await rest(`companies?id=eq.${C1}`))[0].join_code
  ok('바꾼 적 없으면 표시 없음 · 코드 글자 그대로 · 공유는 연한 버튼 (예전 그대로)', !t.renewed && t.chars === 0 && t.hint === 0 && t.share.includes('btn-soft') && t.code === `${codeSeen.slice(0, 4)}-${codeSeen.slice(4)}`, JSON.stringify(t))
  ok("'직원에게 이 코드를 알려 주세요' 그대로", (await a.getByText('직원에게 이 코드를 알려 주세요').count()) === 1)

  // ── 2. 사흘 전에 바꿈 → 'M/D 바꿈' (작게)
  await addRenew(C1, 3 * 864e5)
  // 다른 회사(C2)가 방금 바꾼 기록은 우리 회사 화면에 안 보여야 함
  const c2Just = await addRenew(C2, 60e3, M)
  t = await team(a)
  ok(`사흘 전에 바꿈 → '${kstMD(3 * 864e5)} 바꿈' (방금 아님)`, t.renewed === 'past' && t.label === `${kstMD(3 * 864e5)} 바꿈` && t.chars === 0 && t.share.includes('btn-soft'), JSON.stringify(t))
  ok("다른 회사(C2)가 방금 바꾼 기록은 우리 회사에 '방금 바꿈'으로 안 보임", t.renewed !== 'just')
  ok('360px 옆으로 안 밀림 (M/D 바꿈)', await noSide(a))

  // ── 3. 대표 A가 '새 코드' → 방금 바꿈
  const r1 = await call(a, 'team', 'renewJoinCode', [])
  const [c1b] = await rest(`companies?id=eq.${C1}`)
  ok('새 코드로 바뀜 (서버 동작 · 메시지)', c1b.join_code !== codeSeen && r1.redirect.includes('/admin/settings'), r1.redirect.slice(0, 80))
  t = await team(a)
  const newFmt = `${c1b.join_code.slice(0, 4)}-${c1b.join_code.slice(4)}`
  ok("방금 바꿈: 초록 '방금 바꿈' + 새 코드 글자 9칸 차례로 + '새 코드를 다시 알려 주세요'", t.renewed === 'just' && t.label === '방금 바꿈' && t.chars === 9 && t.code === newFmt && t.hint === 1, JSON.stringify(t))
  ok('공유 버튼이 파랗게 (다음에 할 일)', t.share.includes('btn-primary'), t.share)
  const anim = await a.evaluate(() => ({
    badge: getComputedStyle(document.querySelector('[data-join-code-renewed]')).animationName,
    badgeDur: getComputedStyle(document.querySelector('[data-join-code-renewed]')).animationDuration,
    ch: getComputedStyle(document.querySelector('[data-join-code-char]')).animationName,
    chDur: getComputedStyle(document.querySelector('[data-join-code-char]')).animationDuration,
    last: getComputedStyle([...document.querySelectorAll('[data-join-code-char]')].pop()).animationDelay,
  }))
  ok('톡 (pop 0.25초 · 마지막 글자도 0.16초 안에 시작)', anim.badge === 'pop' && anim.badgeDur === '0.25s' && anim.ch === 'pop' && anim.chDur === '0.25s' && parseFloat(anim.last) <= 0.16, JSON.stringify(anim))
  ok('360px 옆으로 안 밀림 (방금 바꿈)', await noSide(a))
  ok("메시지 '예전 코드로는 이제 가입할 수 없어요' (예전 그대로)", (await a.goto(`${D}${r1.redirect}`, { waitUntil: 'networkidle' }).then(() => a.getByText('예전 코드로는 이제 가입할 수 없어요').count())) >= 1)
  if (SHOTS) {
    await a.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
    await a.locator('#admins').scrollIntoViewIfNeeded().catch(() => {})
    await a.waitForTimeout(400)
    await a.screenshot({ path: `${SHOTS}/489-code-renewed.png` }).catch(() => {})
  }
  // 움직임 줄이기
  const ar = await mk(A, { reducedMotion: 'reduce' })
  await ar.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  const still = await ar.evaluate(() => [getComputedStyle(document.querySelector('[data-join-code-renewed]')).animationName, getComputedStyle(document.querySelector('[data-join-code-char]')).animationName])
  ok('움직임 줄이기면 안 움직임', still.every((x) => x === 'none'), still.join(','))

  // ── 4. 다른 회사 대표 M: 우리 회사가 방금 바꾼 것이 M의 화면엔 안 보임 (C2의 방금 기록은 빼고 봄)
  await rest(`audit_logs?id=eq.${c2Just.id}`, 'DELETE')
  const m = await mk(M)
  t = await team(m)
  ok("다른 회사 대표 M 화면: 우리 회사(C1)가 방금 바꾼 것은 안 보임 · M 회사 코드", !t.renewed && t.code === 'ZZZZ-4891', JSON.stringify(t))

  // ── 5. 오늘 바꿈 / 오래됨
  const renewA = ((await rest('audit_logs')) ?? []).filter((l) => l.action === RENEW && l.company_id === C1 && !fixtureAudit.includes(l.id))
  for (const l of renewA) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE')
  for (const id of fixtureAudit.splice(0)) await rest(`audit_logs?id=eq.${id}`, 'DELETE')
  // 자정 직후에도 '오늘'이 되게: 오늘 0시 이후 · 10분보다 전 (오늘 0시에서 12분이 안 지났으면 이 확인은 건너뜀)
  const sinceMidnight = (Date.now() + 9 * 3600e3) % 864e5
  if (sinceMidnight > 12 * 60e3) {
    await addRenew(C1, Math.min(2 * 3600e3, sinceMidnight - 60e3))
    t = await team(a)
    ok("오늘 바꿈 → '오늘 HH:MM 바꿈'", t.renewed === 'past' && /^오늘 \d{2}:\d{2} 바꿈$/.test(t.label), t.label)
  } else ok("오늘 바꿈 확인은 자정 직후라 건너뜀", true)
  for (const id of fixtureAudit.splice(0)) await rest(`audit_logs?id=eq.${id}`, 'DELETE')
  await addRenew(C1, 40 * 864e5)
  t = await team(a)
  ok('40일 전에 바꿈 → 표시 없음', !t.renewed && t.chars === 0, JSON.stringify(t))

  // ── 6. 자료 분리 점검 15
  const mc = await mk(M)
  await mc.goto(`${D}/admin/settings`, { waitUntil: 'networkidle' })
  const codeBefore = (await rest(`companies?id=eq.${C1}`))[0].join_code
  for (const withCookie of [false, true]) {
    if (withCookie) await mc.context().addCookies([{ name: 'hw_company', value: C1, url: D }])
    const tag = withCookie ? ' (회사 쿠키 C1)' : ''
    await call(mc, 'team', 'renewJoinCode', [])
    ok(`M의 새 코드 → 우리 회사(C1) 코드 그대로${tag}`, (await rest(`companies?id=eq.${C1}`))[0].join_code === codeBefore)
    await call(mc, 'team', 'decideJoin', [Y, true])
    await call(mc, 'team', 'decideJoin', [Y, false])
    const reqs = ((await rest(`company_join_requests?company_id=eq.${C1}`)) ?? []).filter((r) => r.user_id === Y)
    const mem = ((await rest(`company_members?company_id=eq.${C1}`)) ?? []).filter((r) => r.user_id === Y)
    ok(`M의 승인·거절 → 우리 회사 가입 신청 그대로 · 관리자 안 됨${tag}`, reqs.length === 1 && mem.length === 0)
    await call(mc, 'admin', 'restoreDefaultTemplates', [])
    ok(`M의 기본 서식 넣기 → 우리 회사 서식 수 그대로${tag}`, ((await rest(`doc_templates?company_id=eq.${C1}`)) ?? []).length === tplC1)
  }
  const renewM = ((await rest('audit_logs')) ?? []).filter((l) => l.action === RENEW && l.actor_id === M)
  ok('M의 코드 바꾼 기록은 M 회사(C2)로만', renewM.length >= 1 && renewM.every((l) => l.company_id === C2), JSON.stringify(renewM.map((l) => l.company_id)))
  const x = await mk(X2)
  await x.goto(`${D}/community`, { waitUntil: 'networkidle' })
  for (const [who, p] of [['M', mc], ['X2', x]]) {
    await call(p, 'community', 'moderate', ['post', P, 'hide'])
    await call(p, 'community', 'moderate', ['comment', CM, 'hide'])
    await call(p, 'community', 'setFeature', ['coworkers', true]).catch(() => null)
    ok(`${who}의 글·댓글 가리기 막힘`, (await rest(`community_posts?id=eq.${P}`))[0]?.hidden_at == null && (await rest(`community_comments?id=eq.${CM}`))[0]?.hidden_at == null)
  }
  await call(x, 'community', 'deletePost', [P])
  await call(x, 'community', 'deleteComment', [CM, P])
  await call(x, 'community', 'updatePost', [P, null], { category: 'free', title: '바꿈489', body: '바꾼 내용' })
  const [p1] = await rest(`community_posts?id=eq.${P}`)
  ok('X2: 남의 글 지우기·고치기 막힘', !!p1 && p1.title === '글489' && p1.body === '내용이에요 489', p1 && p1.title)
  ok('X2: 남의 댓글 지우기 막힘', ((await rest(`community_comments?id=eq.${CM}`)) ?? []).length === 1)
  await call(x, 'team', 'cancelJoin', [C1])
  await call(x, 'team', 'nudgeJoin', [C1])
  ok('X2: 남(Y)의 관리자 가입 신청 취소 안 됨', ((await rest(`company_join_requests?company_id=eq.${C1}`)) ?? []).filter((r) => r.user_id === Y).length === 1)
  const bad = ((await rest('audit_logs')) ?? []).filter((l) => (l.actor_id === M || l.actor_id === X2) && /^(feature\.|community\.|company\.join_(approve|reject))/.test(l.action))
  ok('M·X2 이름으로 남은 기능 켜기·가리기·승인 기록 없음', bad.length === 0, bad.map((l) => l.action).join(','))

  // 대조
  await a.goto(`${D}/admin/community`, { waitUntil: 'networkidle' }).catch(() => {})
  await call(a, 'community', 'moderate', ['post', P, 'hide'])
  ok('대조: 최고 관리자 A의 글 가리기는 됨', (await rest(`community_posts?id=eq.${P}`))[0]?.hidden_at != null)
  await call(a, 'community', 'moderate', ['post', P, 'show'])
  ok('대조: 되돌리기도 됨', (await rest(`community_posts?id=eq.${P}`))[0]?.hidden_at == null)
  const w = await mk(W)
  await w.goto(`${D}/community`, { waitUntil: 'networkidle' })
  await call(w, 'community', 'deleteComment', [CM, P])
  ok('대조: 본인(W)의 댓글 지우기는 됨', ((await rest(`community_comments?id=eq.${CM}`)) ?? []).length === 0)
  const yy = await mk(Y)
  await yy.goto(`${D}/start/wait`, { waitUntil: 'networkidle' }).catch(() => {})
  await call(yy, 'team', 'cancelJoin', [C1])
  ok('대조: 본인(Y)의 신청 취소는 됨', ((await rest(`company_join_requests?company_id=eq.${C1}`)) ?? []).filter((r) => r.user_id === Y).length === 0)

  ok('자바스크립트 오류 없음', errs.length === 0, errs.slice(0, 2).join(' | '))
  await b.close()

  // ── 정리 (가짜 DB는 서버를 다시 띄울 때까지 남으므로 만든 것은 모두 지움 · 우리 회사 코드·기록은 처음대로)
  await rest('companies', 'POST', { ...(await rest(`companies?id=eq.${C1}`))[0], join_code: code0 })
  for (const l of ((await rest('audit_logs')) ?? []).filter((l) => l.created_at > iso(41 * 864e5) && (fixtureAudit.includes(l.id) || [M, X2, Y].includes(l.actor_id) || (l.actor_id === A && ['company.join_code_renew', 'community.hide', 'community.show'].includes(l.action) && String(l.created_at) > at))))
    if (l.id != null) await rest(`audit_logs?id=eq.${l.id}`, 'DELETE')
  for (const l of oldRenews) await rest('audit_logs', 'POST', l)
  for (const t2 of (await rest(`doc_templates?company_id=eq.${C2}`)) ?? []) await rest(`doc_templates?id=eq.${t2.id}`, 'DELETE')
  await rest(`community_comments?id=eq.${CM}`, 'DELETE')
  await rest(`community_reports?target_id=eq.${P}`, 'DELETE')
  await rest(`community_posts?id=eq.${P}`, 'DELETE')
  await rest(`company_join_requests?user_id=eq.${Y}`, 'DELETE')
  await rest(`company_members?user_id=eq.${M}`, 'DELETE')
  for (const u of [M, X2, Y]) await rest(`users?id=eq.${u}`, 'DELETE')
  await rest(`companies?id=eq.${C2}`, 'DELETE')
  const [c1z] = await rest(`companies?id=eq.${C1}`)
  ok('정리: 우리 회사 코드 처음대로', c1z.join_code === code0)
  console.log(fails ? `${fails} FAILED` : 'ALL PASSED')
  process.exit(fails ? 1 : 0)
})()
