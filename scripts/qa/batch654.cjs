// ✏️ 새 파일 · 묶음 654 (사용자 요청 2026-12-28 "한 사람씩 고치기에서도 지급 완료 막아줘" + "너무 UIUX 난잡해 깔끔하게 해줘")
// ① 출석 체크 탭 한 사람 기록: 지급 완료 기록은 고치는 칸 대신 '🔒 지급 완료된 기록이에요 · 정산 탭 ›' · '기록 삭제'도 없음
//    서버도 막음 (시각 고치기·삭제를 직접 불러도 그대로 + 안내) · 대조: 지급 전 기록은 예전처럼 고쳐짐
// ② 지원자 탭 넓은 화면 표: 칸 6개('지원'은 '상태 · 지원' 칸 아래 작은 글) · 가능일 '모든 날'/고른 날 진하게 · 금액 같으면 흐리게, 다르면 초록
//    한마디·경력 한 줄(전체는 길게 누르면) · 줄 높이 낮음 · 위쪽 요약 한 줄 + 할 일 버튼과 확정자 연락이 한 줄
// ③ 휴대폰 360px: 위쪽 순서·모양 예전 그대로 · 옆으로 안 밀림
// 가짜 DB 자료만 씀 (실제 DB 안 건드림) · 가짜 번호만 · 끝나면 만든 자료 지움
// node scripts/qa/batch654.cjs <default 앱> <default 가짜> <shots>
//
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const wait = (ms) => new Promise((r) => setTimeout(r, ms))
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const day = (n) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const anim = (loc) => loc.evaluate((e) => { const s = getComputedStyle(e); return `${s.animationName} ${s.animationDuration}` }).catch(() => '?')
const oneLine = (loc) => loc.evaluate((e) => e.getClientRects().length === 1 && e.getBoundingClientRect().height < 30).catch(() => false)

const N1 = 'bbbbbbbb-0000-4000-8000-000000065401' // 가654 (확정 · 모든 날 · 지급 완료 기록)
const N2 = 'bbbbbbbb-0000-4000-8000-000000065402' // 나654 (확정 · 이틀만 · 지급 전 기록)
const N3 = 'bbbbbbbb-0000-4000-8000-000000065403' // 다654 (대기 · 긴 한마디 · 경력 3건)
const M = 'aaaaaaaa-0000-4000-8000-000000065401' // 첫째654 대표
const CO = '99999999-0000-4000-8000-000000065401'
const J1 = 'cccccccc-0000-4000-8000-000000065401'
const aid = (n) => `11111111-0000-4000-8000-0000000654${String(n).padStart(2, '0')}`
const tid = (n) => `dddddddd-0000-4000-8000-0000000654${String(n).padStart(2, '0')}`
const made = { att: [], app: [] }
const at = (d, t) => new Date(`${d}T${t}:00+09:00`).toISOString()
const LOCK = '지급 완료된 기록이라 고칠 수 없어요'
const MSG = '행사 스태프 경험이 많아요. 무대 설치와 관객 안내 모두 할 수 있고 주말에도 끝까지 남아서 정리까지 돕겠습니다'
const CAREERS = [
  { event: '봄꽃 축제', period: '2026.04', role: '관객 안내' },
  { event: '여름 음악회', period: '2026.07', role: '무대 설치' },
  { event: '가을 박람회', period: '2026.10', role: '부스 운영' },
]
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
      return { status: r.status, redirect: decodeURIComponent(r.headers.get('x-action-redirect') || '') }
    },
    { id: idOf(file, name), args, form },
  )
const attOf = async (id) => ((await rest(`attendance?id=eq.${id}`)) ?? [])[0]

;(async () => {
  const now = Date.now()
  const madeAt = new Date(now - 3 * 3600e3).toISOString()
  const [j0] = await rest(`jobs?id=eq.${J}`)
  const { applications: _a, company: _c, ...base } = j0
  const [wa] = await rest(`applications?job_id=eq.${J}&user_id=eq.${W}`)
  const [c1] = await rest(`companies?id=eq.${C1}`)
  const [uw] = await rest(`users?id=eq.${W}`)
  const [ua] = await rest(`users?id=eq.${A}`)
  const att0 = ((await rest('attendance?limit=1')) ?? [])[0] ?? {}
  const NAMES = { [N1]: '가654', [N2]: '나654', [N3]: '다654' }
  for (const u of [N1, N2, N3]) await rest('users', 'POST', { ...uw, id: u, name: NAMES[u], phone: null, is_super: false, attendance: [], ratings: [], careers: u === N3 ? CAREERS : [] })
  await rest('users', 'POST', { ...ua, id: M, name: '대표654', phone: null, is_super: false })
  await rest('companies', 'POST', { ...c1, id: CO, company_name: '첫째654', verified: true, seal_image: null, business_no: null, join_code: 'ZZZZ6541', created_at: madeAt })
  await rest('company_members', 'POST', { company_id: CO, user_id: M, role: 'owner', created_at: madeAt })
  const d = (n) => day(n)
  const job = { ...base, id: J1, company_id: CO, title: '정리654', start_time: '10:00:00', end_time: '19:00:00', status: 'open', audience: 'worker', event_name: null, conditions: [], day_times: null, pay_day: null, pay_type: 'hourly', hourly_wage: 10000, daily_wage: null, break_mode: 'none', break_minutes: 0, round_unit: 1, early_clamp: false, premium_enabled: false, allowance: 0, headcount: 5, start_date: d(-1), end_date: d(2), created_at: madeAt }
  await rest('jobs', 'POST', { ...job, applications: [{ status: 'approved' }] })
  // 확정 2명(가654 모든 날 · 나654 이틀만) + 대기 1명(다654) — 번호는 가짜 (위쪽 연락 버튼 확인용 · 화면 사진 전에 지움)
  const apps = [
    [N1, 'approved', null, null, '01065400001'],
    [N2, 'approved', [d(1), d(2)], null, '01065400002'],
    [N3, 'applied', null, MSG, null],
  ]
  let an = 0
  for (const [u, st, days, msg, phone] of apps) {
    an++
    const user = wa.user && typeof wa.user === 'object' ? { ...wa.user, id: u, name: NAMES[u], phone, birth_date: null, bank_name: null, bank_account_enc: null, account_holder: null, careers: u === N3 ? CAREERS : [] } : undefined
    await rest('applications', 'POST', { ...wa, id: aid(an), user_id: u, job_id: J1, company_id: CO, status: st, held_at: null, available_dates: days, message: msg, position: null, decided_at: st === 'approved' ? madeAt : null, created_at: new Date(now - (4 - an) * 3600e3).toISOString(), job, ...(user ? { user } : {}) })
    made.app.push(aid(an))
  }
  const mkAtt = async (n, user, dd, cin, cout, extra = {}) => {
    const row = { ...att0, id: tid(n), job_id: J1, user_id: user, company_id: CO, work_date: dd, clock_in: cin, clock_out: cout, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, source: 'app', note: null, confirmed: true, paid: false, paid_at: null, ...extra }
    for (const k of ['sched_start', 'sched_end', 'ot_status', 'ot_by', 'ot_raise_minutes', 'status', 'sick', 'sick_reason']) if (k in row) row[k] = null
    if ('ot_minutes' in row) row.ot_minutes = 0
    if ('job' in row) row.job = job
    if (row.user && typeof row.user === 'object') row.user = { ...row.user, id: user, name: NAMES[user] }
    await rest('attendance', 'POST', row)
    made.att.push(row.id)
  }
  const y = d(-1)
  await mkAtt(1, N1, y, at(y, '10:00'), at(y, '19:00'), { paid: true, paid_at: new Date(now - 3600e3).toISOString() })
  await mkAtt(2, N2, y, at(y, '10:02'), at(y, '18:58'))

  const b = await chromium.launch()
  const errs = []
  const page = async (uid, { width = 360, reduce = false } = {}) => {
    const ctx = await b.newContext(width === 360 ? { ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' } : { viewport: { width, height: 900 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: CO, url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    p.on('dialog', (dl) => dl.accept().catch(() => {}))
    return p
  }
  const shot = async (p, name, loc) => {
    if (!SHOTS) return
    try {
      await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      await loc.screenshot({ path: path.join(SHOTS, `${name}.png`) })
    } catch {}
  }

  try {
    // ── ① 출석 체크 탭: 지급 완료 기록 잠금 (360px)
    const m = await page(M)
    await m.goto(`${D}/admin/jobs/${J1}?tab=att&date=${y}&fix=${N1}#att-${N1}`, { waitUntil: 'networkidle' })
    const row1 = m.locator(`[data-att-row="${N1}"]`)
    const lock = row1.locator('[data-att-paid-lock]')
    await lock.waitFor({ timeout: 10000 }).catch(() => {})
    ok("지급 완료 기록: 고치는 칸 대신 '🔒 지급 완료된 기록이에요'", (await lock.count()) === 1 && one(await lock.innerText().catch(() => '')).includes('🔒 지급 완료된 기록이에요') && (await row1.locator('form[data-att-edit]').count()) === 0, one(await lock.innerText().catch(() => '')))
    // ✏️ 정기 개선 2026-12-28 02:35: '정산 탭 ›'이 그 사람·그날 지급 칸으로 바로 감 (예전: .endsWith(`/admin/jobs/${J1}?tab=pay`))
    ok("잠금 줄에 '정산 탭 ›' (정산 탭 그 사람 지급 칸으로)", ((await lock.locator('a').getAttribute('href').catch(() => '')) ?? '').endsWith(`/admin/jobs/${J1}?tab=pay&unpay=${N1}&date=${y}`))
    ok("지급 완료 기록은 '기록 삭제' 없음", (await row1.locator('button', { hasText: '기록 삭제' }).count()) === 0)
    ok('잠금 줄이 360px 안에 (옆으로 안 밀림)', await noSide(m))
    await shot(m, '1-paid-lock', row1)
    await m.goto(`${D}/admin/jobs/${J1}?tab=att&date=${y}&fix=${N2}#att-${N2}`, { waitUntil: 'networkidle' })
    const row2 = m.locator(`[data-att-row="${N2}"]`)
    await row2.locator('form[data-att-edit]').waitFor({ timeout: 10000 }).catch(() => {})
    ok("대조: 지급 전 기록은 고치는 칸·'기록 삭제' 그대로", (await row2.locator('form[data-att-edit]').count()) === 1 && (await row2.locator('[data-att-paid-lock]').count()) === 0 && (await row2.locator('button', { hasText: '기록 삭제' }).count()) === 1)

    // 서버도 막음 (화면에 칸이 없어도 직접 부르면)
    ok('점검 준비: 서버 주소를 찾음', !!idOf('admin', 'saveAttendance') && !!idOf('admin', 'deleteAttendance'))
    const r1 = await call(m, 'admin', 'saveAttendance', [tid(1)], { adj_in: `${y}T09:00`, adj_out: `${y}T20:00`, extra_pay: '5000', note: '위조654' })
    let x = await attOf(tid(1))
    ok('지급 완료 기록 시각·추가지급·메모를 고치려 해도 그대로', x?.adj_in === null && x?.adj_out === null && (x?.extra_pay ?? 0) === 0 && !x?.note, JSON.stringify({ adj_in: x?.adj_in, extra: x?.extra_pay, note: x?.note }))
    ok(`안내 '${LOCK}…'`, r1.redirect.includes(LOCK), r1.redirect.slice(0, 120))
    const r2 = await call(m, 'admin', 'saveAttendance', [tid(1)], { adj_in: `${y}T09:00`, back: 'pay' })
    ok('정산 탭에서 왔으면 정산 탭으로 안내', r2.redirect.includes('tab=pay') && r2.redirect.includes(LOCK), r2.redirect.slice(0, 120))
    const r3 = await call(m, 'admin', 'deleteAttendance', [tid(1)])
    ok('지급 완료 기록을 지우려 해도 그대로 + 안내', !!(await attOf(tid(1))) && r3.redirect.includes(LOCK), r3.redirect.slice(0, 120))
    // 대조: 지급 전 기록은 고쳐짐
    await call(m, 'admin', 'saveAttendance', [tid(2)], { adj_in: `${y}T10:00`, adj_out: `${y}T19:00`, break_override: '', extra_pay: '0', deduction: '0', note: '' })
    x = await attOf(tid(2))
    ok('대조: 지급 전 기록 시각은 고쳐짐', !!x?.adj_in && Math.abs(Date.parse(x.adj_in) - Date.parse(at(y, '10:00'))) < 1000, String(x?.adj_in))
    await rest(`attendance?id=eq.${tid(2)}`, 'PATCH', { adj_in: null, adj_out: null })
    // 미지급으로 바꾸면 다시 고칠 수 있음
    await rest(`attendance?id=eq.${tid(1)}`, 'PATCH', { paid: false, paid_at: null })
    await m.goto(`${D}/admin/jobs/${J1}?tab=att&date=${y}&fix=${N1}#att-${N1}`, { waitUntil: 'networkidle' })
    ok('미지급으로 바꾸면 고치는 칸이 다시 보임', (await row1.locator('form[data-att-edit]').count()) === 1 && (await row1.locator('[data-att-paid-lock]').count()) === 0)
    await rest(`attendance?id=eq.${tid(1)}`, 'PATCH', { paid: true, paid_at: new Date(now - 3600e3).toISOString() })

    // ── ③ 휴대폰 360px 지원자 탭: 위쪽 순서 예전 그대로
    await m.goto(`${D}/admin/jobs/${J1}?tab=apps`, { waitUntil: 'networkidle' })
    const head = m.locator('[data-apps-head]')
    await head.waitFor({ timeout: 15000 }).catch(() => {})
    const mob = await head.evaluate((el) => {
      const r = (s) => el.querySelector(s)?.getBoundingClientRect()
      const p = el.querySelector(':scope > p'), dec = r('[data-apps-decide]'), con = r('[data-apps-contact]'), tot = r('[data-apps-plan-total]')
      return { decTop: dec?.top, conTop: con?.top, totBelow: tot && p ? tot.top > p.getBoundingClientRect().top + 4 : null, totH: tot?.height }
    }).catch(() => ({}))
    ok('360px: 할 일 버튼 줄 아래 확정자 연락 (예전 순서)', mob.decTop != null && mob.conTop != null && mob.conTop > mob.decTop + 20, JSON.stringify(mob))
    ok("360px: '확정 전체 일정 약 …원'은 예전처럼 요약 아래 한 줄", mob.totBelow === true && mob.totH < 26, JSON.stringify(mob))
    ok('360px 지원자 탭 옆으로 안 밀림', await noSide(m))

    // ── ② 넓은 화면(1280px) 지원자 탭
    const w = await page(M, { width: 1280 })
    await w.goto(`${D}/admin/jobs/${J1}?tab=apps`, { waitUntil: 'networkidle' })
    const tbl = w.locator('table[data-apps-table]')
    await tbl.waitFor({ timeout: 15000 }).catch(() => {})
    const wide = await w.locator('[data-apps-head]').evaluate((el) => {
      const r = (s) => el.querySelector(s)?.getBoundingClientRect()
      const p = el.querySelector(':scope > p').getBoundingClientRect(), dec = r('[data-apps-decide]'), con = r('[data-apps-contact]'), tot = r('[data-apps-plan-total]')
      return { sameLineTotal: !!tot && Math.abs(tot.top - p.top) < 6, oneRow: !!dec && !!con && Math.abs(dec.top - con.top) < 8 && con.left > dec.right, pH: Math.round(p.height) }
    }).catch((e) => ({ e: e.message }))
    ok("넓은 화면: '확정 전체 일정'이 요약과 같은 줄", wide.sameLineTotal === true, JSON.stringify(wide))
    ok('넓은 화면: 할 일 버튼(왼쪽)과 확정자 연락(오른쪽)이 한 줄', wide.oneRow === true, JSON.stringify(wide))
    if (SHOTS) {
      // 위쪽 버튼 줄 사진 (번호 숫자는 없음 — 버튼 글자만)
      await w.locator('[data-apps-head]').screenshot({ path: path.join(SHOTS, '2-wide-head.png') }).catch(() => {})
    }
    // 표 사진 전에 가짜 번호도 지움 (사진에 번호가 안 나오게)
    for (let i = 1; i <= 3; i++) {
      const [ap] = await rest(`applications?id=eq.${aid(i)}`)
      if (ap?.user) await rest(`applications?id=eq.${aid(i)}`, 'PATCH', { user: { ...ap.user, phone: null } })
    }
    await w.reload({ waitUntil: 'networkidle' })
    await tbl.waitFor({ timeout: 15000 }).catch(() => {})
    const th = await tbl.locator('thead th').evaluateAll((els) => els.map((e) => e.textContent.trim()))
    ok("칸 6개 · '지원' 칸은 '상태 · 지원'으로 합침", th.length === 6 && th.includes('상태 · 지원') && !th.includes('지원') && th.includes('가능일 · 한마디'), JSON.stringify(th))
    const tr = (u) => tbl.locator('tbody tr', { has: w.locator(`a[href="/admin/workers/${u}"]`) })
    const a1 = tr(N1).locator('[data-app-avail]'), p1 = tr(N1).locator('[data-app-plan]')
    ok("가654(모든 날): 흐린 '모든 날' + 금액은 보통 글 (초록 아님)", one(await a1.innerText().catch(() => '')) === '모든 날' && (await p1.getAttribute('data-app-plan').catch(() => '')) === 'all' && !((await p1.getAttribute('class').catch(() => '')) ?? '').includes('emerald'), one(await p1.innerText().catch(() => '')))
    ok("가654: 가능일·금액이 한 줄 ('· 4일 · 약 …원')", /^모든 날 ·\s?4일 · 약 [\d,]+원$/  /* 점 뒤 간격은 여백(margin)이라 글자에는 띄어쓰기가 없을 수 있음 */.test(one(await tr(N1).locator('[data-app-days]').innerText().catch(() => ''))) && (await tr(N1).locator('[data-app-days]').evaluate((e) => e.getBoundingClientRect().height < 22).catch(() => false)), one(await tr(N1).locator('[data-app-days]').innerText().catch(() => '')))
    const a2 = tr(N2).locator('[data-app-avail]'), p2 = tr(N2).locator('[data-app-plan]')
    ok('나654(이틀만): 고른 날 진하게 + 금액 초록 (다른 사람만 눈에 띔)', (await a2.getAttribute('data-app-avail').catch(() => '')) === '2' && ((await a2.getAttribute('class').catch(() => '')) ?? '').includes('font-semibold') && (await p2.getAttribute('data-app-plan').catch(() => '')) === 'part' && ((await p2.getAttribute('class').catch(() => '')) ?? '').includes('text-emerald-700') && one(await p2.innerText().catch(() => '')).includes('2일 · 약'), one(await tr(N2).locator('[data-app-days]').innerText().catch(() => '')))
    const note = tr(N3).locator('[data-note-clamp]'), car = tr(N3).locator('[data-app-career]')
    ok('다654 한마디: 한 줄로 자름 · 길게 누르면 전체', (await note.evaluate((e) => e.getBoundingClientRect().height < 22 && e.scrollHeight > e.clientHeight + 1 /* 한 줄만 보이고 나머지는 잘림 (line-clamp) */).catch(() => false)) && (await note.getAttribute('title').catch(() => '')) === MSG)
    ok("다654 경력: 한 줄 '🎪 … 외 2건' · 길게 누르면 3건 모두", one(await car.innerText().catch(() => '')).startsWith('🎪 봄꽃 축제 · 2026.04 · 관객 안내') && one(await car.innerText().catch(() => '')).endsWith('외 2건') && (await car.evaluate((e) => e.getBoundingClientRect().height < 22).catch(() => false)) && ((await car.getAttribute('title').catch(() => '')) ?? '').split('\n').length === 3)
    ok("다654(대기): 가능일·금액 줄 없음이 아니라 '모든 날'만 (금액은 확정자만)", one(await tr(N3).locator('[data-app-days]').innerText().catch(() => '')) === '모든 날' && (await tr(N3).locator('[data-app-plan]').count()) === 0)
    const sub = tr(N3).locator('[data-app-applied-at]')
    ok("지원 시각은 상태 칩 아래 작은 회색 '… 지원'", one(await sub.innerText().catch(() => '')).endsWith('지원') && (await sub.evaluate((e) => parseFloat(getComputedStyle(e).fontSize) <= 11.5).catch(() => false)) && (await sub.evaluate((e) => !!e.closest('td')?.querySelector('.badge')).catch(() => false)))
    const hs = await tbl.locator('tbody tr').evaluateAll((els) => els.map((e) => Math.round(e.getBoundingClientRect().height)))
    ok('줄 높이가 낮음 (모두 96px 이하)', hs.length === 3 && hs.every((h) => h <= 96), JSON.stringify(hs))
    ok('표가 틀 안에 (옆으로 안 넘침)', await tbl.evaluate((t) => t.parentElement.scrollWidth <= t.parentElement.clientWidth + 1))
    // 1024px(표가 나오는 가장 좁은 폭)에서도 긴 한마디·경력 때문에 표가 넘치지 않음
    await w.setViewportSize({ width: 1024, height: 900 })
    await w.waitForTimeout(300)
    ok('1024px에서도 표가 틀 안에 (긴 한마디·경력이 있어도)', await tbl.evaluate((t) => t.parentElement.scrollWidth <= t.parentElement.clientWidth + 1), await tbl.evaluate((t) => `${t.parentElement.scrollWidth}/${t.parentElement.clientWidth}`))
    ok('1024px: 한마디는 여전히 한 줄', await note.evaluate((e) => e.getBoundingClientRect().height < 22).catch(() => false))
    await w.setViewportSize({ width: 1280, height: 900 })
    await w.waitForTimeout(300)
    await shot(w, '3-wide-table', tbl)
    // 움직임 줄이기: 금액 톡 없음
    const wr = await page(M, { width: 1280, reduce: true })
    await wr.goto(`${D}/admin/jobs/${J1}?tab=apps`, { waitUntil: 'networkidle' })
    ok('움직임 줄이기: 금액 톡 없음', (await wr.locator('table[data-apps-table] [data-app-plan]').first().evaluate((e) => getComputedStyle(e).animationName).catch(() => '?')) === 'none')
    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const id of made.att) await rest(`attendance?id=eq.${id}`, 'DELETE')
    for (const id of made.app) await rest(`applications?id=eq.${id}`, 'DELETE')
    await rest(`jobs?id=eq.${J1}`, 'DELETE')
    await rest(`company_members?company_id=eq.${CO}`, 'DELETE')
    await rest(`companies?id=eq.${CO}`, 'DELETE')
    for (const u of [N1, N2, N3, M]) await rest(`users?id=eq.${u}`, 'DELETE')
  }
  console.log(fails ? `${fails} FAILED` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
