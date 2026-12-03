// 묶음 479 (정기 개선 2026-12-04 04:36 KST)
// 기능·디자인 · 새 회사 '서류 > 서식' 탭: 서식이 하나도 없으면 빈 화면 대신 안내 카드 하나
//   ('아직 서식이 없어요' · 기본 서식 종류 칩 · '기본 서식 n개 불러오기' · '직접 만들기' · 0.25초 올라옴, 움직임 줄이기면 바로 · 360px)
//   누르면 이 회사에만 들어가고 카드는 사라짐 · 서식이 있는 회사엔 카드 없음
// 기능 · 회사 간 자료 분리 점검 7 (서식·서류·관리자·평가·배치): 우리 회사(C1) 소속이 아닌 다른 회사 대표가 서버 동작을 직접 불러도
//   서류 화면 '서식 가져오기'(copyTemplate) · 서식 고치기 · 서류 무효 · 관리자 빼기 · 근무자 평가 · 현장 배치가 모두 막힘 (자료·기록 그대로)
//   · 대조: 우리 회사 대표는 배치·평가가 되고, 두 회사 소속이면 다른 회사 화면에서 우리 서식을 가져올 수 있음
// 근무자 휴대폰 · 오늘 근무 카드: 현장 담당자 이름 칸에 '담당'을 그대로 적은 공고도 '현장 담당 담당'처럼 겹치지 않음
// node scripts/qa/batch479.cjs <default 앱> <default 가짜> <shots>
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
const C1 = '99999999-0000-4000-8000-000000000099', TPL = 'ffffffff-0000-4000-8000-000000000007', DOC = 'dddddddd-0000-4000-8000-000000000004'
const APP = '11111111-0000-4000-8000-000000000008'
const C2 = '99999999-0000-4000-8000-0000004790c2', M = 'aaaaaaaa-0000-4000-8000-0000004790a2', X = 'aaaaaaaa-0000-4000-8000-0000004790a3'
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
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const [t0] = await rest(`doc_templates?id=eq.${TPL}`)
  const [app0] = await rest(`applications?id=eq.${APP}`)
  const at = new Date(Date.now() - 3600e3).toISOString()
  // 다른 회사 C2(확인됨 · 서식·공고 없음) + 그 대표 M · 우리 회사 C1의 다른 관리자 X
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째479', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: M, name: '둘째대표479', phone: '01047900002', is_super: false })
  await rest('users', 'POST', { ...ua, id: X, name: '우리관리자479', phone: '01047900003', is_super: false })
  await rest('company_members', 'POST', { company_id: C2, user_id: M, role: 'owner', created_at: at })
  await rest('company_members', 'POST', { company_id: C1, user_id: X, role: 'admin', created_at: at })
  const tplsOf = async (c) => ((await rest(`doc_templates?company_id=eq.${c}`)) ?? [])
  const c1Tpls = (await tplsOf(C1)).length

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

  // ── 1. 새 회사 서식 탭: 안내 카드 ──
  const m = await mk(M)
  await m.goto(`${D}/admin/docs?tab=tpl`, { waitUntil: 'networkidle' })
  const card = m.locator('[data-tpl-empty]')
  const kinds = await card.locator('[data-tpl-empty-kinds] li').allTextContents().catch(() => [])
  const btn = card.locator('form button[type=submit]')
  ok("서식 0개 회사: '아직 서식이 없어요' 카드 하나", (await card.count()) === 1 && one(await card.textContent()).includes('아직 서식이 없어요'))
  ok('기본 서식 종류 칩 (근로계약서·서약서·동의서·용역계약서)', kinds.map(one).join(',') === '근로계약서,서약서,동의서,용역계약서', kinds.join(','))
  ok("'기본 서식 4개 불러오기' + '직접 만들기'", one(await btn.textContent().catch(() => '')) === '기본 서식 4개 불러오기' && (await card.locator('a[href="/admin/docs/new"]').count()) === 1)
  ok('다른 회사 서식이 없으면 가져오기 안내 줄 없음 · 우리 회사 서식은 안 보임', (await card.locator('[data-tpl-empty-import]').count()) === 0 && (await m.locator(`a[href="/admin/docs/${TPL}"]`).count()) === 0)
  const anim = await card.evaluate((e) => [getComputedStyle(e).animationName, getComputedStyle(e).animationDuration])
  ok('0.25초 올라옴', anim[0] === 'rise' && anim[1] === '0.25s', anim.join(' '))
  const h = await btn.evaluate((e) => e.getBoundingClientRect().height)
  ok('360px 옆으로 안 밀림 · 버튼 한 줄', (await noSide(m)) && h < 44, `h=${h}`)
  if (SHOTS) {
    await m.waitForTimeout(350)
    await m.screenshot({ path: `${SHOTS}/479-tpl-empty.png` }).catch(() => {})
  }
  const mr = await mk(M, { reducedMotion: 'reduce' })
  await mr.goto(`${D}/admin/docs?tab=tpl`, { waitUntil: 'networkidle' })
  ok('움직임 줄이기면 바로 (올라옴 없음)', (await mr.locator('[data-tpl-empty]').evaluate((e) => getComputedStyle(e).animationName).catch(() => '')) === 'none')
  await mr.close()
  // 누르면 이 회사에만 4개 · 카드는 사라짐
  await btn.click()
  await m.waitForURL(/m=/, { timeout: 15000 }).catch(() => {})
  await m.waitForLoadState('networkidle').catch(() => {})
  const c2t = await tplsOf(C2)
  ok("누르면 이 회사(C2)에만 기본 서식 4개 · '추가했습니다' 안내", c2t.length === 4 && c2t.every((t) => t.company_id === C2) && (decodeURIComponent(m.url()) + one(await m.locator('body').innerText())).includes('기본 서식 4개를 추가했습니다'), `${c2t.length}개`)
  ok('우리 회사(C1) 서식 수 그대로 · 안내 카드는 사라짐 · 서식 카드 4개', (await tplsOf(C1)).length === c1Tpls && (await m.locator('[data-tpl-empty]').count()) === 0 && (await m.locator('a.card-link[href^="/admin/docs/"]').count()) === 4)
  // 서식이 있는 회사엔 카드 없음
  const a = await mk(A)
  await a.goto(`${D}/admin/docs?tab=tpl`, { waitUntil: 'networkidle' })
  ok('서식이 있는 회사(우리 회사)엔 안내 카드 없음', (await a.locator('[data-tpl-empty]').count()) === 0 && (await a.locator(`a[href="/admin/docs/${TPL}"]`).count()) === 1)

  // ── 2. 회사 간 자료 분리 점검 7 (다른 회사 대표 M이 서버 동작을 직접) ──
  ok('점검 준비: 서버 주소를 찾음', ['copyTemplate', 'saveTemplate', 'voidDoc', 'rateWorker', 'setPosition'].every((n) => !!idOf('admin', n)) && !!idOf('team', 'removeTeamAdmin'))
  const before = (await tplsOf(C2)).length
  const r1 = await call(m, 'admin', 'copyTemplate', [], { id: TPL })
  ok("서류 화면 '서식 가져오기'로 우리 서식을 가져가려 해도 막힘", (r1.redirect + r1.text).includes('가져올 서식을 찾을 수 없어요') && (await tplsOf(C2)).length === before, r1.redirect.slice(0, 100))
  const r2 = await call(m, 'admin', 'saveTemplate', [TPL, null], { title: '위조479', body: '위조 내용', kind: 'contract' })
  const [t1] = await rest(`doc_templates?id=eq.${TPL}`)
  ok('우리 서식을 고치려 해도 막힘 (제목·내용·회사 그대로)', r2.text.includes('서식을 찾을 수 없습니다') && t1?.title === t0.title && t1?.body === t0.body && t1?.company_id === C1, t1?.title)
  await call(m, 'admin', 'voidDoc', [DOC])
  const [d1] = await rest(`signed_docs?id=eq.${DOC}`)
  ok('우리 회사 서명 대기 서류를 무효로 하려 해도 그대로', d1?.status === 'pending' && d1?.company_id === C1, d1?.status)
  const r4 = await call(m, 'team', 'removeTeamAdmin', [X])
  ok('우리 회사 관리자를 빼려 해도 막힘 (그대로 관리자)', (r4.redirect + r4.text).includes('이 회사 관리자가 아니에요') && ((await rest(`company_members?company_id=eq.${C1}&user_id=eq.${X}`)) ?? []).length === 1, r4.redirect.slice(0, 100))
  const r5 = await call(m, 'admin', 'rateWorker', [W, null], { score: '1', comment: '위조479' })
  ok('우리 회사 근무자를 평가하려 해도 막힘 (평가 안 남음)', r5.text.includes('이 회사에 지원한 근무자가 아닙니다') && ((await rest('worker_ratings')) ?? []).every((x) => x.comment !== '위조479' && x.company_id !== C2))
  const r6 = await call(m, 'admin', 'setPosition', [APP, null], { position: '위조479' })
  const [app1] = await rest(`applications?id=eq.${APP}`)
  ok('우리 회사 근무자 배치를 바꾸려 해도 그대로', r6.text.includes('지원 내역을 찾을 수 없습니다') && app1?.position === app0.position, app1?.position)
  const logs = ((await rest('audit_logs')) ?? []).filter((l) => l.actor_id === M && /^(template\.|doc\.|company\.admin_remove)/.test(String(l.action)))
  ok('다른 회사 대표 이름으로 남은 기록 없음', logs.length === 0, JSON.stringify(logs.map((l) => l.action)))

  // ── 3. 대조: 같은 방법으로 우리 회사 대표는 됨 ──
  await a.goto(`${D}/admin/docs`, { waitUntil: 'networkidle' })
  const r7 = await call(a, 'admin', 'setPosition', [APP, null], { position: 'B게이트' })
  ok('대조: 우리 회사 대표는 배치가 바뀜', r7.text.includes('배치했어요') && ((await rest(`applications?id=eq.${APP}`)) ?? [])[0]?.position === 'B게이트')
  await rest(`applications?id=eq.${APP}`, 'PATCH', { position: app0.position })
  const r8 = await call(a, 'admin', 'rateWorker', [W, null], { score: '5', comment: '대조479' })
  ok('대조: 우리 회사 대표는 평가가 저장됨 (우리 회사로)', r8.text.includes('평가를 저장했습니다') && ((await rest('worker_ratings')) ?? []).some((x) => x.comment === '대조479' && x.company_id === C1))
  // 두 회사 소속(A를 C2 관리자로) → C2 화면에서 우리 서식 가져오기
  await rest('company_members', 'POST', { company_id: C2, user_id: A, role: 'admin', created_at: at })
  const a2 = await mk(A, {}, C2)
  await a2.goto(`${D}/admin/docs?tab=tpl`, { waitUntil: 'networkidle' })
  ok('대조: 두 회사 소속이면 C2 서식 탭에 우리 서식 가져오기 목록', (await a2.locator(`[data-tpl-src="${TPL}"]`).count()) === 1)
  const r9 = await call(a2, 'admin', 'copyTemplate', [], { id: TPL })
  const got = (await tplsOf(C2)).filter((t) => t.title.startsWith(t0.title))
  ok('대조: 같은 방법으로 부르면 C2에 복사됨 (원래 서식 그대로)', got.length === 1 && r9.redirect.includes(`/admin/docs/${got[0]?.id}`) && ((await rest(`doc_templates?id=eq.${TPL}`)) ?? [])[0]?.company_id === C1, r9.redirect.slice(0, 100))

  // ── 4. 근무자 오늘 카드: '현장 담당 담당' 겹침 없음 ──
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const w = await mk(W)
  await w.goto(`${D}/me`, { waitUntil: 'networkidle' })
  const site = w.locator('[data-today-contact="site"]').first()
  if ((await site.count()) === 1) {
    ok(`이름 칸이 '${j0.manager_name}'인 공고: '현장 담당' (겹치지 않음)`, one(await site.textContent()) === (j0.manager_name === '담당' ? '현장 담당' : `현장 담당 ${j0.manager_name}`), one(await site.textContent()))
    await rest(`jobs?id=eq.${J}`, 'PATCH', { manager_name: '담당자 김현장' })
    await w.reload({ waitUntil: 'networkidle' })
    ok("'담당자 김현장' → '현장 담당 김현장'", one(await w.locator('[data-today-contact="site"]').first().textContent()) === '현장 담당 김현장')
    await rest(`jobs?id=eq.${J}`, 'PATCH', { manager_name: '김담당' })
    await w.reload({ waitUntil: 'networkidle' })
    ok("이름 속 '담당'은 그대로: '김담당' → '현장 담당 김담당'", one(await w.locator('[data-today-contact="site"]').first().textContent()) === '현장 담당 김담당')
    await rest(`jobs?id=eq.${J}`, 'PATCH', { manager_name: j0.manager_name })
  } else ok('(기본 가짜 데이터에 오늘 근무 카드가 없어 건너뜀)', true)

  ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  await b.close()
  console.log(fails ? `\n${fails} FAILED` : '\n== batch479: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
