// 묶음 647 (정기 개선 2026-12-27 00:35 UTC · KST 12/27 09:35)
// 기능(관리자 현장 · 근무자 모바일) · 날짜마다 시간이 다른 공고: 달력 파일(ICS)도 그날 시간으로
//   - 근무자 '달력에 넣기'(한 공고) · '근무 n일 모두 달력에 넣기' · 관리자 '행사 n일 모두 달력에 넣기'
//     → 시간이 다른 날은 그날 시작·끝 (밤샘은 다음날 끝) · 기본 시간인 날은 기본 그대로
//   - 역할 칩(관리자 공고 화면 역할 칩 · 근무자 공고 화면 역할 고르기 · /me 역할 제안 카드): 날짜마다 다른 역할이면 '날짜별 시간' 칩
// 디자인·인터랙션 · 날짜별 시간 입력칸: 바꾼 날 아래 '하루 시간 띠'(기본 시간 테두리 + 그날 시간 채움 · 0.2초 늘어남)
//   + '아래 날도 같게' (뒤의 날을 같은 시간으로 · 맞춘 줄 0.25초 톡 · '✓ n일 맞춤' 2.4초 뒤 사라짐) · 움직임 줄이기면 그냥 보임 · 360px 옆으로 안 밀림
// 회사별 자료 분리: 관리자가 안 맡은 회사(둘째647) 공고는 관리자 달력에 안 들어감
// 가짜 DB 자료만 씀 (실제 DB 안 건드림)
// node scripts/qa/batch647.cjs <default 앱> <default 가짜> <shots>
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const crypto = require('node:crypto')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const C2 = '99999999-0000-4000-8000-000000064701'
const jid = (n) => `cccccccc-0000-4000-8000-00000006470${n}`
const aid = (n) => `11111111-0000-4000-8000-00000006470${n}`
const MSG = 6470001
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
// KST 날짜·시각 → ICS의 UTC 표기 (YYYYMMDDTHHMMSSZ)
const utc = (d, hm) => new Date(`${d}T${hm}:00+09:00`).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
// ICS에서 UID에 key가 든 일정의 시작·끝
const ev = (ics, key) => {
  const b = String(ics ?? '').replace(/\r\n[ \t]/g, '').split('BEGIN:VEVENT').slice(1).find((x) => x.includes(key))
  if (!b) return null
  const g = (k) => (b.match(new RegExp(`\\n${k}:(\\S+)`)) || [])[1] ?? null
  return { s: g('DTSTART'), e: g('DTEND') }
}
const same = (x, s, e) => !!x && x.s === s && x.e === e

;(async () => {
  // 자정 근처는 피함 (내일·모레 날짜 계산)
  for (;;) { const m = kmin(); if (m >= 10 && m <= 1430) break; await wait(20e3) }
  const at = new Date(Date.now() - 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  // 둘째647 = 관리자 A가 안 맡은 회사 (관리자 달력에 안 나와야 함)
  await rest('companies', 'POST', { ...c1, id: C2, company_name: '둘째647', seal_image: null, business_no: null, join_code: 'ZZZZ6471', created_at: at })
  const D1 = day(1), D2 = day(2), D3 = day(3), D4 = day(4), D5 = day(5)
  const role = (r) => [{ label: '역할', value: r }]
  const mkJob = async (n, title, extra = {}, appStatus = null, co = C1) => {
    const job = { ...base, id: jid(n), company_id: co, title, start_date: D1, end_date: D4, start_time: '09:00:00', end_time: '18:00:00', status: 'open', audience: 'worker', event_name: '행사647', day_times: null, created_at: at, ...extra }
    await rest('jobs', 'POST', { ...job, applications: appStatus === 'approved' ? [{ status: 'approved' }] : [] })
    if (appStatus) await rest('applications', 'POST', { ...wa, id: aid(n), job_id: job.id, company_id: co, status: appStatus, available_dates: null, position: null, job })
  }
  // 1 = '설치' 08~17 · 모레만 13~21 (역할 제안 대상 · 근무자는 지원 안 함)
  await mkJob(1, '행사647 설치', { start_time: '08:00:00', end_time: '17:00:00', conditions: role('설치'), day_times: { [D2]: { start: '13:00', end: '21:00' } } })
  // 2 = '운영' 09~18 · 3일째 10:30~15:00 · 4일째 22:00~02:00(밤샘) · 근무자 확정
  await mkJob(2, '행사647 운영', { conditions: role('운영'), day_times: { [D3]: { start: '10:30', end: '15:00' }, [D4]: { start: '22:00', end: '02:00' } } }, 'approved')
  // 3 = '안내' 09~18 · 날짜별 시간 없음 (칩 없음 · 입력칸 시험용)
  await mkJob(3, '행사647 안내', { conditions: role('안내') })
  // 4 = 둘째647 공고 (날짜별 시간 있음 · A가 안 맡은 회사)
  await mkJob(4, '둘째647 공고', { event_name: null, conditions: [], day_times: { [D2]: { start: '07:00', end: '12:00' } } }, null, C2)
  // 근무자에게 '운영' 대신 '설치' 역할 제안 (관리자 글)
  await rest('messages', 'POST', { id: MSG, thread_user_id: W, sender_id: A, from_admin: true, company_id: C1, job_id: jid(1), body: '🔁 역할 제안\n‘운영’ 대신 ‘설치’ 역할은 어떠세요?', read_at: null, created_at: at })

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, opts = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = async (p, name, loc) => { if (!SHOTS) return; try { if (loc) await loc.scrollIntoViewIfNeeded(); await p.waitForTimeout(400); await p.screenshot({ path: path.join(SHOTS, `${name}.png`) }) } catch {} }
  const ics = async (p, url) => { const r = await p.request.get(`${D}${url}`); return { status: r.status(), text: await r.text().catch(() => '') } }
  const openEdit = async (p, id) => {
    await p.goto(`${D}/admin/jobs/${id}/edit`)
    await p.locator('#job-form').waitFor({ timeout: 15000 }).catch(() => {})
    await p.waitForTimeout(150)
    await p.evaluate(() => document.querySelectorAll('#job-form details').forEach((d) => (d.open = true)))
    await p.waitForTimeout(350)
  }
  const row = (p, d) => p.locator(`[data-day-row="${d}"]`)
  const startIn = (p, d) => row(p, d).locator('input[aria-label$="시작"]')
  const endIn = (p, d) => row(p, d).locator('input[aria-label$="종료"]')

  try {
    // ── 1. 근무자 달력 파일: 한 공고 · 모두 ──
    const w = await page(W)
    await w.goto(`${D}/me`, { waitUntil: 'domcontentloaded' })
    const one1 = await ics(w, `/me/calendar/${aid(2)}`)
    const k = (d) => `${aid(2)}-${d}@`
    ok('한 공고 달력: 기본 시간인 날은 09:00~18:00', one1.status === 200 && same(ev(one1.text, k(D1)), utc(D1, '09:00'), utc(D1, '18:00')), JSON.stringify(ev(one1.text, k(D1))))
    ok('한 공고 달력: 3일째는 그날 시간 10:30~15:00 (예전엔 기본 09:00~18:00)', same(ev(one1.text, k(D3)), utc(D3, '10:30'), utc(D3, '15:00')), JSON.stringify(ev(one1.text, k(D3))))
    ok('한 공고 달력: 4일째 밤샘 22:00~다음날 02:00', same(ev(one1.text, k(D4)), utc(D4, '22:00'), utc(D5, '02:00')), JSON.stringify(ev(one1.text, k(D4))))
    const all1 = await ics(w, '/me/calendar/all')
    ok('근무 모두 달력: 3일째 10:30~15:00 · 4일째 밤샘 · 첫날 기본', all1.status === 200 && same(ev(all1.text, k(D3)), utc(D3, '10:30'), utc(D3, '15:00')) && same(ev(all1.text, k(D4)), utc(D4, '22:00'), utc(D5, '02:00')) && same(ev(all1.text, k(D1)), utc(D1, '09:00'), utc(D1, '18:00')))

    // ── 2. 관리자 달력 파일 ──
    const a = await page(A)
    await a.goto(`${D}/admin/jobs`, { waitUntil: 'domcontentloaded' })
    const ad = await ics(a, '/admin/calendar')
    const jk = (n, d) => `job-${jid(n)}-${d}@`
    ok("관리자 달력: '설치' 모레 13:00~21:00 · 첫날 기본 08:00~17:00", ad.status === 200 && same(ev(ad.text, jk(1, D2)), utc(D2, '13:00'), utc(D2, '21:00')) && same(ev(ad.text, jk(1, D1)), utc(D1, '08:00'), utc(D1, '17:00')), JSON.stringify(ev(ad.text, jk(1, D2))))
    ok("관리자 달력: '운영' 3일째 10:30~15:00 · 4일째 밤샘 22:00~02:00", same(ev(ad.text, jk(2, D3)), utc(D3, '10:30'), utc(D3, '15:00')) && same(ev(ad.text, jk(2, D4)), utc(D4, '22:00'), utc(D5, '02:00')))
    ok("관리자 달력: '안내'(날짜별 없음) 모든 날 기본 09:00~18:00", [D1, D2, D3, D4].every((d) => same(ev(ad.text, jk(3, d)), utc(d, '09:00'), utc(d, '18:00'))))
    ok('관리자 달력: 안 맡은 회사(둘째647) 공고는 없음', !ad.text.includes(`job-${jid(4)}-`))

    // ── 3. 역할 칩 '날짜별 시간' ──
    await a.goto(`${D}/admin/jobs/${jid(1)}`, { waitUntil: 'networkidle' }).catch(() => {})
    const chipMark = (r) => a.locator(`[data-role-strip] [data-role-chip="${r}"] [data-day-times-mark]`)
    const cls = async (loc) => (await loc.getAttribute('class').catch(() => '')) ?? ''
    ok("관리자 공고 화면 역할 칩: '설치'(보는 중) 칩에 '날짜별 시간' · 진한 바탕용 흰 글자", (await chipMark('설치').count()) === 1 && one(await chipMark('설치').innerText().catch(() => '')) === '날짜별 시간' && (await cls(chipMark('설치'))).includes('bg-white/15'))
    ok("관리자 공고 화면 역할 칩: '운영' 칩에도 (연한 바탕) · '안내'는 없음", (await chipMark('운영').count()) === 1 && (await cls(chipMark('운영'))).includes('bg-brand-50') && (await chipMark('안내').count()) === 0)
    ok('관리자 공고 화면 360px 옆으로 안 밀림', await noSide(a))
    await shot(a, 'admin-role-strip', a.locator('[data-role-strip]'))

    await w.goto(`${D}/jobs/${jid(2)}`, { waitUntil: 'networkidle' }).catch(() => {})
    // 얼굴 사진 안내 창이 뜨면 닫음 (화면 사진에서 가리지 않게)
    await w.getByRole('button', { name: '나중에 할게요' }).click({ timeout: 1500 }).catch(() => {})
    const optMark = (r) => w.locator(`[data-role-picker] [data-role-option="${r}"] [data-day-times-mark]`)
    ok("근무자 공고 화면 역할 고르기: '운영'(보는 중) · '설치'에 '날짜별 시간' · '안내'는 없음", (await optMark('운영').count()) === 1 && (await cls(optMark('운영'))).includes('bg-white/15') && (await optMark('설치').count()) === 1 && (await cls(optMark('설치'))).includes('bg-brand-50') && (await optMark('안내').count()) === 0)
    const optH = await w.locator('[data-role-picker] [data-role-option="설치"]').evaluate((e) => e.getBoundingClientRect().height).catch(() => 0)
    ok('역할 고르기 줄은 한 줄 높이 그대로 (칩 때문에 두 줄 안 됨)', optH > 0 && optH < 48, String(optH))
    ok('근무자 공고 화면 360px 옆으로 안 밀림', await noSide(w))
    await shot(w, 'worker-role-picker', w.locator('[data-role-picker]'))

    await w.goto(`${D}/me`, { waitUntil: 'networkidle' }).catch(() => {})
    const offer = w.locator('[data-role-offer-item="설치"]')
    const offMark = offer.locator('[data-role-diff] [data-day-times-mark]')
    ok("/me 역할 제안 카드: 비교 칩 줄에 '날짜별 시간' (0.25초 톡) · 제안 줄 글자는 그대로", (await offMark.count()) === 1 && one(await offMark.innerText().catch(() => '')) === '날짜별 시간' && (await anim(offMark)).startsWith('pop') && (await offer.locator('[data-role-to] [data-day-times-mark]').count()) === 0, String(await offer.count()))
    ok('/me 360px 옆으로 안 밀림', await noSide(w))
    await shot(w, 'me-role-offer', offer)

    // ── 4. 날짜별 시간 입력칸: 하루 시간 띠 + '아래 날도 같게' ──
    await openEdit(a, jid(3))
    await a.locator('[data-day-times-toggle]').click()
    await a.waitForTimeout(350)
    ok('켜면 4일 · 바꾼 날 없음 · 띠·버튼 없음', (await a.locator('[data-day-row]').count()) === 4 && (await a.locator('[data-day-row][data-changed]').count()) === 0 && (await a.locator('[data-day-track]').count()) === 0 && (await a.locator('[data-day-copy-down]').count()) === 0)
    await startIn(a, D1).fill('11:00')
    await a.waitForTimeout(120)
    const seg = row(a, D1).locator('[data-day-track-day]')
    const segAnim = await anim(seg.first())
    ok("첫날 11:00 시작 → 그 줄에 하루 시간 띠 (기본 칸 1 · 그날 칸 1 · 0.2초 늘어남)", (await row(a, D1).locator('[data-day-track-base]').count()) === 1 && (await seg.count()) === 1 && segAnim.startsWith('grow') && segAnim.includes('0.2s'), segAnim)
    const lw = await seg.first().evaluate((e) => [e.style.left, e.style.width]).catch(() => [])
    ok('그날 칸 위치: 11시(45.83%)부터 7시간(29.17%)', String(lw[0]).startsWith('45.83') && String(lw[1]).startsWith('29.16'), lw.join(' '))
    ok("첫날 줄에 '아래 날도 같게' (뒤 날 시간이 달라서)", (await row(a, D1).locator('[data-day-copy-down]').count()) === 1)
    ok('360px 옆으로 안 밀림 (버튼 · 띠)', await noSide(a))
    const dateLineH = await row(a, D1).locator('div').first().evaluate((e) => e.getBoundingClientRect().height).catch(() => 0)
    ok('날짜 줄은 한 줄 (아래 날도 같게 · 되돌리기가 줄을 안 넘김)', dateLineH > 0 && dateLineH < 30, String(dateLineH))
    await row(a, D1).locator('[data-day-copy-down]').click()
    await a.waitForTimeout(150)
    const copied = a.locator('[data-day-copied]')
    ok("누르면 '✓ 3일 맞춤' (0.25초 톡)", one(await copied.innerText().catch(() => '')) === '✓ 3일 맞춤' && (await anim(copied)).startsWith('pop'), await anim(copied))
    const starts = await Promise.all([D2, D3, D4].map((d) => startIn(a, d).inputValue().catch(() => '')))
    ok('뒤의 3일 모두 11:00 시작 · 바꾼 날 4줄', starts.every((s) => s === '11:00') && (await a.locator('[data-day-row][data-changed]').count()) === 4, starts.join(','))
    ok('맞춘 줄은 0.25초 톡 · 첫날 줄은 그대로', (await anim(row(a, D3))).startsWith('pop') && !(await anim(row(a, D1))).startsWith('pop'))
    ok("모두 같아지면 '아래 날도 같게' 사라짐", (await a.locator('[data-day-copy-down]').count()) === 0)
    let dt = null; try { dt = JSON.parse(await a.locator('#job-form input[name="day_times"]').inputValue()) } catch {}
    ok('저장될 값: 4일 모두 11:00~18:00', !!dt && [D1, D2, D3, D4].every((d) => dt[d]?.start === '11:00' && dt[d]?.end === '18:00'), JSON.stringify(dt))
    await shot(a, 'edit-copy-down', a.locator('[data-day-times]'))
    const keep = await startIn(a, D2).elementHandle()
    await a.waitForTimeout(2700)
    ok("2.4초 뒤 '✓ 맞춤' 사라짐 · 줄은 다시 안 그려짐(고치던 칸 그대로)", (await copied.count()) === 0 && !!keep && (await keep.evaluate((e) => e.isConnected).catch(() => false)))
    // 4일째 밤샘 → 띠 두 칸 · 3일째 줄에 다시 '아래 날도 같게'
    await startIn(a, D4).fill('22:00')
    await endIn(a, D4).fill('02:00')
    await a.waitForTimeout(150)
    ok('4일째 22:00~02:00 (밤샘) → 그날 칸 둘 (22~24시 · 0~2시)', (await row(a, D4).locator('[data-day-track-day]').count()) === 2)
    ok("3일째 줄에 '아래 날도 같게' 다시 (4일째가 달라서) · 4일째 줄엔 없음", (await row(a, D3).locator('[data-day-copy-down]').count()) === 1 && (await row(a, D4).locator('[data-day-copy-down]').count()) === 0)
    await row(a, D4).locator('[data-day-reset]').click()
    await a.waitForTimeout(150)
    ok("4일째 '되돌리기' → 기본 09~18 · 띠 없음", (await startIn(a, D4).inputValue()) === '09:00' && (await row(a, D4).locator('[data-day-track]').count()) === 0)
    ok('입력칸 360px 옆으로 안 밀림', await noSide(a))

    // ── 5. 움직임 줄이기 ──
    const r = await page(A, { reducedMotion: 'reduce' })
    await openEdit(r, jid(3))
    await r.locator('[data-day-times-toggle]').click()
    await r.waitForTimeout(300)
    await startIn(r, D1).fill('12:00')
    await r.waitForTimeout(120)
    ok('움직임 줄이기: 띠는 늘어남 없이 보임', (await anim(row(r, D1).locator('[data-day-track-day]').first())).startsWith('none'))
    await row(r, D1).locator('[data-day-copy-down]').click()
    await r.waitForTimeout(150)
    ok("움직임 줄이기: '✓ 3일 맞춤' · 맞춘 줄 톡 없음", one(await r.locator('[data-day-copied]').innerText().catch(() => '')) === '✓ 3일 맞춤' && (await anim(r.locator('[data-day-copied]'))).startsWith('none') && (await anim(row(r, D2))).startsWith('none'))
  } finally {
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
    await b.close()
    // ── 정리 ──
    await rest(`messages?id=eq.${MSG}`, 'DELETE').catch(() => {})
    for (let n = 1; n <= 4; n++) {
      await rest(`applications?id=eq.${aid(n)}`, 'DELETE').catch(() => {})
      await rest(`jobs?id=eq.${jid(n)}`, 'DELETE').catch(() => {})
    }
    await rest(`companies?id=eq.${C2}`, 'DELETE').catch(() => {})
  }
  console.log(fails ? `\n${fails} FAILED` : '\n== batch647: ALL PASS')
  process.exit(fails ? 1 : 0)
})().catch((e) => { console.error(e); process.exit(1) })
