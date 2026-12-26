// 묶음 622 (사용자 요청 2026-12-22 "버튼위주로 하고 누르면 나오는 식으로해서 심플하게 … 상황별로 버튼을 잘 정리해줘") — 3단계
// 넓은 화면 위쪽 관리자 메뉴를 묶음 버튼으로
//   - 묶음: 현장 · 사람 · 돈 · 서류 · 설정 (+ 최상위 관리자는 맨 뒤 칸막이 뒤 '운영') · 메뉴 이름·주소·차례는 예전 그대로
//   - 지금 보는 화면이 든 묶음만 펼침 (그 안 메뉴가 버튼 옆에) · 다른 묶음은 버튼만 (메뉴는 숨김이지만 자리에 그대로)
//   - 묶음 버튼을 누르면 그 묶음만 펼침 · 다시 누르면 닫힘 · 주소는 그대로 · 키보드 Enter도 됨
//   - 닫힌 묶음 버튼에 안의 숫자 합 (문의 → 사람 빨강 · 가입 신청 → 서류·설정 주황 · 신고 → 운영) · 지금 화면 묶음이 닫혀 있으면 점
//   - 화면을 옮기면 그 화면의 묶음이 펼침 · 지금 메뉴는 진한 바탕
//   - 한 줄 · 메뉴 줄 옆 밀림 없음 (1280 · 1024) · 휴대폰은 위쪽 메뉴 숨김 (아래 탭 그대로)
//   - 펼칠 때 메뉴가 0.2초 차례로 올라옴 · 움직임 줄이기면 없음
// 회사별 자료 분리: 숫자는 그 회사 것만 (다른 회사 대표 화면엔 우리 회사 문의 숫자가 안 붙음)
// node scripts/qa/batch622.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const C1 = '99999999-0000-4000-8000-000000000099'
const id = (p, n) => `${p}-0000-4000-8000-${(0x6220000 + n).toString(16).padStart(12, '0')}`
const C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2), JR = id('aaaaaaaa', 3)
const P1 = id('bbbbbbbb', 1), RT = id('eeeeeeee', 1)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const path = (p) => new URL(p.url()).pathname
const OLD = ['/admin', '/admin/jobs', '/admin/weekly', '/admin/workers', '/admin/chat', '/admin/reports', '/admin/vendors', '/admin/docs', '/admin/settings']

;(async () => {
  const at = new Date(Date.now() - 5 * 864e5).toISOString()
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  // ── 준비: 보통 관리자 N (C1) · 다른 회사 대표 O (C3) + 가입 신청 1명 · C1에 안 읽은 문의 · 처리 안 한 신고 1건 ──
  await rest('companies', 'POST', { ...c1, id: C3, company_name: '남의회사622', verified: true, seal_image: null, join_code: null, created_at: at })
  await rest('users', 'POST', { ...ua, id: N, name: '보통관리자622', phone: '01062200001', is_super: false })
  await rest('users', 'POST', { ...ua, id: O, name: '남의대표622', phone: '01062200002', is_super: false })
  await rest('users', 'POST', { ...ua, id: JR, name: '가입신청622', phone: '01062200003', is_super: false })
  await rest('users', 'POST', { ...ua, id: P1, name: '문의622', phone: '01062200004', role: 'worker', member_type: 'worker', is_super: false })
  await rest('company_members', 'POST', { company_id: C1, user_id: N, role: 'admin', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_members', 'POST', { company_id: C3, user_id: O, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
  await rest('company_join_requests', 'POST', { company_id: C3, user_id: JR, created_at: new Date(Date.now() - 3600e3).toISOString() })
  await rest('messages', 'POST', { thread_user_id: P1, sender_id: P1, from_admin: false, company_id: C1, body: '메뉴 묶음 시험 문의622', read_at: null, created_at: new Date().toISOString(), user: { id: P1, name: '문의622', phone: '01062200004', photo_at: null } })
  await rest('community_reports', 'POST', { target_type: 'post', target_id: RT, reporter_id: P1, reason: '광고·도배', resolved_at: null })

  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { company, reducedMotion, width = 1280 } = {}) => {
    const ctx = await b.newContext({ ...(width === 360 ? devices['Galaxy S9+'] : {}), viewport: { width, height: width === 360 ? 740 : 900 }, locale: 'ko-KR', ...(reducedMotion ? { reducedMotion } : {}) })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, ...(company ? [{ name: 'hw_company', value: company, url: D }] : [])])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const go = async (p, u) => { await p.goto(`${D}${u}`, { waitUntil: 'networkidle' }).catch(() => {}); await p.locator('header nav[data-nav-groups]').first().waitFor({ state: 'attached', timeout: 15000 }).catch(() => {}); await p.waitForTimeout(450) }
  // 위쪽 메뉴 모양 한꺼번에
  const nav = (p) => p.evaluate(() => {
    const n = document.querySelector('header nav[data-nav-groups]')
    if (!n) return null
    const rr = n.getBoundingClientRect()
    const own = (el) => [...el.childNodes].filter((x) => x.nodeType === 3).map((x) => x.textContent).join('').trim()
    const shown = (el) => el.getClientRects().length > 0
    const groups = [...n.querySelectorAll('[data-nav-group]')].map((g) => {
      const btn = g.querySelector('[data-nav-group-btn]')
      const c = btn.querySelector('[data-nav-group-count]')
      return {
        key: g.getAttribute('data-nav-group'),
        label: own(btn),
        expanded: btn.getAttribute('aria-expanded') === 'true',
        controls: btn.getAttribute('aria-controls'),
        here: g.hasAttribute('data-nav-here'),
        dot: !!btn.querySelector('[data-nav-here-dot]'),
        count: c ? c.textContent.trim() : null,
        countBg: c ? (c.className.match(/bg-(rose|amber)-500/) ?? [])[1] ?? '?' : null,
        divider: !!g.querySelector('[data-super-group]'),
        bg: getComputedStyle(g).backgroundColor,
        gTr: getComputedStyle(g).transitionDuration,
        btnTop: Math.round(btn.getBoundingClientRect().top),
        links: [...g.querySelectorAll('a')].map((a) => ({ href: a.getAttribute('href'), label: own(a), shown: shown(a), active: /\bbg-ink\b/.test(a.className), anim: getComputedStyle(a).animationName, dur: getComputedStyle(a).animationDuration, top: Math.round(a.getBoundingClientRect().top), badge: a.querySelector('span')?.textContent?.trim() ?? null })),
      }
    })
    return { open: n.getAttribute('data-nav-groups'), fits: n.scrollWidth <= n.clientWidth + 1, h: Math.round(rr.height), vis: rr.width > 0 && getComputedStyle(n).display !== 'none', groups }
  })
  const G = (v, k) => v?.groups.find((g) => g.key === k)
  const hrefs = (v) => (v?.groups ?? []).flatMap((g) => g.links.map((l) => l.href))
  const shownHrefs = (v) => (v?.groups ?? []).flatMap((g) => g.links.filter((l) => l.shown).map((l) => l.href))
  const oneRow = (v) => { const tops = (v?.groups ?? []).flatMap((g) => [g.btnTop, ...g.links.filter((l) => l.shown).map((l) => l.top)]); return tops.length > 0 && Math.max(...tops) - Math.min(...tops) <= 6 }
  const btn = (p, k) => p.locator(`header [data-nav-group-btn="${k}"]`)
  try {
    // ── 1. 보통 관리자 N · 대시보드 (1280) ──
    const n = await mk(N, { company: C1 })
    await go(n, '/admin')
    let v = await nav(n)
    ok('넓은 화면: 위쪽 메뉴 보임 · 묶음 4개 현장 · 사람 · 돈 · 서류 · 설정 (운영 없음)', v?.vis && JSON.stringify(v.groups.map((g) => g.label)) === JSON.stringify(['현장', '사람', '돈', '서류 · 설정']) && JSON.stringify(v.groups.map((g) => g.key)) === JSON.stringify(['field', 'people', 'money', 'setup']), JSON.stringify(v?.groups.map((g) => g.label)))
    ok('메뉴 주소·차례는 예전 그대로 (9개)', JSON.stringify(hrefs(v)) === JSON.stringify(OLD), JSON.stringify(hrefs(v)))
    ok('메뉴 이름도 그대로', JSON.stringify(v.groups.flatMap((g) => g.links.map((l) => l.label))) === JSON.stringify(['대시보드', '공고 · 출퇴근', '주간 · 주휴', '근무자', '문의', '정산 · 신고자료', '외주', '서류', '회사 설정']), JSON.stringify(v.groups.flatMap((g) => g.links.map((l) => l.label))))
    ok("대시보드: '현장'만 펼침 (aria-expanded) · 다른 묶음은 닫힘", v.open === 'field' && G(v, 'field').expanded && !G(v, 'people').expanded && !G(v, 'money').expanded && !G(v, 'setup').expanded)
    ok('펼친 묶음 메뉴만 보임 (대시보드 · 공고 · 출퇴근 · 주간 · 주휴) · 닫힌 묶음 메뉴는 숨김이지만 자리에 있음', JSON.stringify(shownHrefs(v)) === JSON.stringify(['/admin', '/admin/jobs', '/admin/weekly']) && (await n.locator('header a[href="/admin/chat"]').count()) === 1 && (await n.locator('header a[href="/admin/docs"]', { hasText: /^서류$/ }).count()) === 1, JSON.stringify(shownHrefs(v)))
    ok("지금 메뉴 '대시보드'만 진한 바탕", JSON.stringify(v.groups.flatMap((g) => g.links.filter((l) => l.active).map((l) => l.href))) === JSON.stringify(['/admin']))
    const ppl = G(v, 'people')
    const chatBadge = (ppl.links.find((l) => l.href === '/admin/chat') ?? {}).badge
    ok("닫힌 '사람' 버튼에 문의 숫자 (빨강) = 문의 메뉴 숫자 · 1 이상", ppl.count != null && ppl.countBg === 'rose' && /^\d+$/.test(ppl.count) && Number(ppl.count) >= 1 && ppl.count === chatBadge, `${ppl.count} / ${chatBadge}`)
    ok("숫자 없는 묶음엔 숫자 없음 · 펼친 '현장'엔 점·숫자 없음 · 보통 관리자는 '서류 · 설정' 숫자 없음", G(v, 'money').count == null && G(v, 'setup').count == null && G(v, 'field').count == null && !G(v, 'field').dot)
    ok('보통 관리자는 칸막이·운영 메뉴 없음', !v.groups.some((g) => g.divider) && (await n.locator('header a[href="/admin/companies"]').count()) === 0)
    ok('한 줄 · 메뉴 줄 옆 밀림 없음 · 높이 48px 이하', v.fits && oneRow(v) && v.h <= 48, `h=${v.h}`)
    const fl = G(v, 'field').links
    ok('펼친 메뉴가 0.2초 올라옴 (rise)', fl.every((l) => l.anim === 'rise' && l.dur === '0.2s'), JSON.stringify(fl.map((l) => l.anim + l.dur)))
    ok('펼친 묶음은 옅은 바탕 상자 · 바탕 바뀜 0.2초', G(v, 'field').bg !== 'rgba(0, 0, 0, 0)' && G(v, 'people').bg === 'rgba(0, 0, 0, 0)' && G(v, 'field').gTr.split(',')[0].trim() === '0.2s', `${G(v, 'field').bg} ${G(v, 'field').gTr}`)
    ok('버튼과 메뉴 묶음이 이어짐 (aria-controls)', v.groups.every((g) => g.controls === `nav-group-${g.key}`) && (await n.locator('#nav-group-people').count()) === 1)
    if (SHOTS) await n.screenshot({ path: `${SHOTS}/622-n-1280.png`, clip: { x: 0, y: 0, width: 1280, height: 130 } })

    // ── 2. '사람' 누르면 그 묶음만 펼침 · 주소 그대로 · 다시 누르면 모두 닫힘 ──
    const u0 = n.url()
    await btn(n, 'people').click()
    await n.waitForTimeout(350)
    v = await nav(n)
    ok("'사람' 누름: 사람만 펼침 · 근무자 · 문의 보임 · 현장 메뉴는 숨김 · 주소 그대로", v.open === 'people' && G(v, 'people').expanded && !G(v, 'field').expanded && JSON.stringify(shownHrefs(v)) === JSON.stringify(['/admin/workers', '/admin/chat']) && n.url() === u0, JSON.stringify(shownHrefs(v)))
    ok("펼치면 '사람' 버튼 숫자는 빠지고 문의 메뉴에 숫자 그대로", G(v, 'people').count == null && /^\d+$/.test(G(v, 'people').links.find((l) => l.href === '/admin/chat').badge ?? ''))
    ok("닫힌 '현장'(지금 화면)에 점 · 버튼 글씨는 진하게", G(v, 'field').dot && G(v, 'field').here)
    ok('펼친 메뉴도 한 줄 · 옆 밀림 없음', v.fits && oneRow(v))
    if (SHOTS) await n.screenshot({ path: `${SHOTS}/622-n-1280-people.png`, clip: { x: 0, y: 0, width: 1280, height: 130 } })
    await btn(n, 'people').click()
    await n.waitForTimeout(300)
    v = await nav(n)
    ok("다시 누르면 모두 닫힘 (메뉴 안 보임 · 버튼 4개만)", v.open === '' && v.groups.every((g) => !g.expanded) && shownHrefs(v).length === 0 && G(v, 'people').count != null)
    await btn(n, 'money').focus()
    await n.keyboard.press('Enter')
    await n.waitForTimeout(300)
    v = await nav(n)
    ok("키보드 Enter로 '돈' 펼침 → 정산 · 신고자료 · 외주", v.open === 'money' && JSON.stringify(shownHrefs(v)) === JSON.stringify(['/admin/reports', '/admin/vendors']))

    // ── 3. 메뉴로 화면을 옮기면 그 화면의 묶음이 펼침 ──
    await btn(n, 'people').click()
    await n.locator('header a[href="/admin/workers"]').click()
    await n.waitForURL((u) => new URL(u).pathname === '/admin/workers', { timeout: 15000 }).catch(() => {})
    await n.waitForTimeout(500)
    v = await nav(n)
    ok("근무자 화면: '사람' 펼침 · 근무자 진한 바탕", path(n) === '/admin/workers' && v.open === 'people' && G(v, 'people').links.find((l) => l.href === '/admin/workers').active && !G(v, 'people').dot, path(n))
    for (const [u, k, act] of [['/admin/jobs', 'field', '/admin/jobs'], ['/admin/weekly', 'field', '/admin/weekly'], ['/admin/reports', 'money', '/admin/reports'], ['/admin/vendors', 'money', '/admin/vendors'], ['/admin/docs', 'setup', '/admin/docs'], ['/admin/settings', 'setup', '/admin/settings'], ['/admin/chat', 'people', '/admin/chat']]) {
      await go(n, u)
      v = await nav(n)
      const g = G(v, k)
      ok(`${u}: '${g?.label}' 펼침 · 그 메뉴 진한 바탕 · 다른 묶음 닫힘`, v.open === k && g.expanded && g.links.find((l) => l.href === act)?.active && v.groups.filter((x) => x.expanded).length === 1 && v.fits, v.open)
    }
    // 공고 안 화면도 '현장'
    await go(n, '/admin/jobs/new')
    v = await nav(n)
    ok("공고 만들기 화면도 '현장' 펼침 · 공고 · 출퇴근 진한 바탕", v.open === 'field' && G(v, 'field').links.find((l) => l.href === '/admin/jobs').active)

    // ── 4. 다른 회사 대표 O (C3): 가입 신청 숫자는 '서류 · 설정'에 주황 · 우리 회사(C1) 문의 숫자는 안 붙음 ──
    const o = await mk(O, { company: C3 })
    await go(o, '/admin')
    v = await nav(o)
    const st = G(v, 'setup')
    ok("대표: 닫힌 '서류 · 설정'에 가입 신청 1 (주황) = 회사 설정 메뉴 숫자", st?.count === '1' && st.countBg === 'amber' && st.links.find((l) => l.href === '/admin/settings').badge === '1', `${st?.count} ${st?.countBg}`)
    ok("회사별 분리: 남의 회사 대표의 '사람'엔 우리 회사 문의 숫자 없음", G(v, 'people').count == null && (G(v, 'people').links.find((l) => l.href === '/admin/chat').badge ?? null) == null)
    await btn(o, 'setup').click()
    await o.waitForTimeout(300)
    v = await nav(o)
    ok("'서류 · 설정' 펼치면 회사 설정 메뉴에 주황 숫자 (관리자 가입 신청 1명)", v.open === 'setup' && (await o.locator('header a[href="/admin/settings"] [aria-label="관리자 가입 신청 1명"]').isVisible()))
    if (SHOTS) await o.screenshot({ path: `${SHOTS}/622-o-1280-setup.png`, clip: { x: 0, y: 0, width: 1280, height: 130 } })

    // ── 5. 최상위 관리자 A: 칸막이 뒤 '운영' 묶음 · 신고 숫자 ──
    const a = await mk(A, { company: C1 })
    await go(a, '/admin')
    v = await nav(a)
    const op = G(v, 'ops')
    ok("최상위 관리자: 묶음 5개 · 맨 뒤 '운영' (칸막이 있음)", JSON.stringify(v.groups.map((g) => g.key)) === JSON.stringify(['field', 'people', 'money', 'setup', 'ops']) && op.divider && v.groups.filter((g) => g.divider).length === 1)
    ok("'운영' 안: 회사 관리 · 인사이트 · 커뮤니티 관리 (예전 차례 그대로 · 운영센터는 주인만)", JSON.stringify(op.links.map((l) => l.href).filter((h) => h !== '/ops')) === JSON.stringify(['/admin/companies', '/admin/insights', '/admin/community']) && (op.links[0].href === '/ops' ? op.links[0].label === '운영센터 ↗' : true) && JSON.stringify(hrefs(v).slice(0, 9)) === JSON.stringify(OLD), JSON.stringify(op.links.map((l) => l.href)))
    const repBadge = (await a.locator('header [data-report-badge]').textContent().catch(() => null))?.trim() ?? null
    ok("닫힌 '운영'에 처리할 신고 숫자 (빨강) = 커뮤니티 관리 숫자", op.count != null && op.count === repBadge && op.countBg === 'rose', `${op.count} / ${repBadge}`)
    ok('최상위 관리자도 한 줄 · 옆 밀림 없음', v.fits && oneRow(v))
    await go(a, '/admin/companies')
    v = await nav(a)
    ok("회사 관리 화면: '운영' 펼침 · 회사 관리 진한 바탕", v.open === 'ops' && G(v, 'ops').links.find((l) => l.href === '/admin/companies').active && v.fits && oneRow(v))
    if (SHOTS) await a.screenshot({ path: `${SHOTS}/622-a-1280-ops.png`, clip: { x: 0, y: 0, width: 1280, height: 130 } })
    // 1024px에서도 한 줄
    const a2 = await mk(A, { company: C1, width: 1024 })
    await go(a2, '/admin/companies')
    v = await nav(a2)
    ok('1024px: 운영 펼쳐도 메뉴 줄 옆 밀림 없음 · 화면 옆 밀림 없음', v.fits && oneRow(v) && (await noSide(a2)), `h=${v.h}`)

    // ── 6. 휴대폰: 위쪽 메뉴 숨김 · 아래 탭 그대로 ──
    const m = await mk(N, { company: C1, width: 360 })
    await go(m, '/admin')
    ok('휴대폰: 위쪽 메뉴 숨김 · 아래 탭 보임 · 옆 밀림 없음', !(await m.locator('header nav[aria-label="관리자 메뉴"]').isVisible()) && (await m.locator('[data-admin-tabbar]').isVisible()) && (await noSide(m)))

    // ── 7. 움직임 줄이기: 올라오는 움직임·바탕 바뀜 없음 ──
    const r = await mk(N, { company: C1, reducedMotion: 'reduce' })
    await go(r, '/admin')
    v = await nav(r)
    ok('움직임 줄이기: 펼친 메뉴 움직임 없음 · 바탕 바뀜 없음', G(v, 'field').links.every((l) => l.anim === 'none') && parseFloat(G(v, 'field').gTr) <= 0.001, JSON.stringify(G(v, 'field').links.map((l) => l.anim)) + ' ' + G(v, 'field').gTr)
    await btn(r, 'people').click()
    await r.waitForTimeout(200)
    v = await nav(r)
    ok('움직임 줄이기: 눌러도 바로 펼침', v.open === 'people' && G(v, 'people').links.every((l) => l.shown && l.anim === 'none'))

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    // ── 정리 ──
    for (const y of ((await rest('messages')) ?? []).filter((x) => x.thread_user_id === P1)) await rest(`messages?id=eq.${y.id}`, 'DELETE').catch(() => {})
    await rest(`community_reports?reporter_id=eq.${P1}`, 'DELETE').catch(() => {})
    await rest(`company_join_requests?user_id=eq.${JR}`, 'DELETE').catch(() => {})
    for (const u of [N, O]) await rest(`company_members?user_id=eq.${u}`, 'DELETE').catch(() => {})
    for (const u of [N, O, JR, P1]) await rest(`users?id=eq.${u}`, 'DELETE').catch(() => {})
    await rest(`audit_logs?company_id=eq.${C3}`, 'DELETE').catch(() => {})
    await rest(`companies?id=eq.${C3}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch622: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
