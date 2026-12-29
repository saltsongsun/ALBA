// 묶음 679 (정기 개선 2026-12-29 22:35) — '지난 근무' 오늘 근무 카드도 '행사 끝날 때까지' 공고를 홈과 같은 기준으로 + '회사로 시작하기' 회색 자리
//  ① 끝날 때까지 공고 · 예정 끝 1시간 지남 · 버튼 안 받음 → 노란 '근무 종료 전 · 근무 종료하러 가기' 대신 초록 '오늘 근무 중' + '⏳ 예정 HH:MM 지남 · 끝나면 종료를 눌러요' 한 줄
//     · 출근 전에 받은 버튼 · 다른 공고(남의 회사)로 받은 버튼 · 다른 사람이 받은 버튼은 안 셈
//  ② 대조: 보통 공고 · 출근 뒤 버튼 받음 · 예정 끝 3시간 넘음 → 예전 그대로 노란 '근무 종료 전' + '근무 종료하러 가기' (한 줄 없음)
//  ③ 360px 옆으로 안 밀림 · 움직임 줄이기면 한 줄 톡 없음
//  ④ '회사로 시작하기'(/start)로 갈 때 그 화면 모양 회색 자리 · 다 불러오면 사라짐 · /start/wait는 자기 회색 자리 그대로
// 가짜 DB 자료만 씀 (실제 DB 안 건드림 · 새로 만든 사람은 전화번호 없음) · 끝나면 만든 자료 지움
// node scripts/qa/batch679.cjs <default 앱> <default 가짜> <shots>   ✏️ 정기 개선 2026-12-29 22:35 (새 파일)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const path = require('node:path')
const os = require('node:os')
const { execSync } = require('node:child_process')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
const A = 'aaaaaaaa-0000-4000-8000-000000000001', W = 'bbbbbbbb-0000-4000-8000-000000000002', J = 'cccccccc-0000-4000-8000-000000000003'
const C1 = '99999999-0000-4000-8000-000000000099'
const RUN = Math.floor(Math.random() * 0xffff)
const id = (p, n) => `${p}-0000-4000-8000-${(0x679000000000 + RUN * 0x100 + n).toString(16).padStart(12, '0')}`
const C4 = id('99999999', 4), C3 = id('99999999', 3)
const N = id('aaaaaaaa', 1), O = id('aaaaaaaa', 2)
const PS = [1, 2, 3, 4, 5, 6, 7].map((n) => id('bbbbbbbb', n))
const [P1, P2, P3, P4, P5, P6, P7] = PS
const NAME = Object.fromEntries(PS.map((p, i) => [p, ['열림가679', '보통나679', '버튼다679', '오래라679', '남의마679', '받음바679', '먼저사679'][i]]))
const [JP, JQ, JS, JL, JX, JO, JB] = [1, 2, 3, 4, 5, 6, 7].map((n) => id('cccccccc', n))
const TITLE = { [JP]: '넷째 열림679', [JQ]: '넷째 보통679', [JS]: '넷째 버튼679', [JL]: '넷째 오래679', [JX]: '넷째 같이679', [JO]: '남의 열림679', [JB]: '넷째 먼저679' }
const CO4 = '넷째상사679', CO3 = '남의회사679'
const OPEN = { label: '종료 시각', value: '행사 끝날 때까지' }
const ASK = (t) => `🏁 근무 종료 확인\n${t} · 일이 끝났으면 근무 종료를 눌러 주세요\n::b:clock-out::`
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const one = (s) => String(s ?? '').replace(/\s+/g, ' ').trim()
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const kmin = () => Math.floor(((Date.now() + 9 * 3600e3) % 864e5) / 60e3)
const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const hm = (m) => `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`

;(async () => {
  const now = kmin()
  const T = kday(0)
  const ago = (min) => new Date(Date.now() - min * 60e3).toISOString()
  const timeOk = now >= 420 && now <= 1430
  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, { reduce = false } = {}) => {
    const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', reducedMotion: reduce ? 'reduce' : 'no-preference' })
    await ctx.addInitScript(() => { try { localStorage.setItem('push-nudge-later', String(Date.now())); localStorage.setItem('alba_install_hide_until', String(Date.now() + 864e5)) } catch {} })
    if (uid) await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }])
    const p = await ctx.newPage()
    p.setDefaultTimeout(15000)
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const shot = async (p, name, loc, pad = 12) => {
    if (!SHOTS) return
    try {
      await loc.evaluate((e) => e.scrollIntoView({ block: 'center' }))
      await p.waitForTimeout(450)
      const bx = await loc.boundingBox()
      await p.screenshot({ path: path.join(SHOTS, `${name}.png`), clip: { x: 0, y: Math.max(0, bx.y - pad), width: 360, height: Math.min(740, bx.height + pad * 2) } })
    } catch {}
  }
  const cos = [], users = [], members = [], jobs = [], apps = [], atts = [], msgs = []
  try {
    if (!timeOk) {
      console.log('SKIP  ①~③ KST 07:00 전 · 23:50 뒤라 오늘 안에 예정 끝 3시간 넘은 근무를 만들 수 없음 (④만 확인)')
    } else {
      const at = new Date(Date.now() - 5 * 864e5).toISOString()
      const [c1] = await rest(`companies?id=eq.${C1}`)
      const [ua] = await rest(`users?id=eq.${A}`)
      const [uw] = await rest(`users?id=eq.${W}`)
      const [base] = await rest(`jobs?id=eq.${J}`)
      const { applications: _a, attendance: _t, company: _c, ...jb } = base
      const { attendance: _ua, ratings: _ur, ...ub } = uw
      await rest('companies', 'POST', { ...c1, id: C4, company_name: CO4, verified: true, seal_image: null, join_code: null, created_at: at })
      await rest('companies', 'POST', { ...c1, id: C3, company_name: CO3, verified: true, seal_image: null, join_code: null, created_at: at })
      cos.push(C4, C3)
      await rest('users', 'POST', { ...ua, id: N, name: '넷째대표679', phone: null, is_super: false })
      await rest('users', 'POST', { ...ua, id: O, name: '남의대표679', phone: null, is_super: false })
      users.push(N, O)
      for (const [co, uid] of [[C4, N], [C3, O]]) {
        await rest('company_members', 'POST', { company_id: co, user_id: uid, role: 'owner', created_at: '2026-10-01T00:00:00Z' })
        members.push([co, uid])
      }
      for (const uid of PS) {
        await rest('users', 'POST', { ...ub, id: uid, name: NAME[uid], phone: null, emergency_phone: null, nickname: null, photo_at: null, bank_account_enc: null, careers: [], is_super: false, created_at: '2026-09-01T00:00:00Z' })
        users.push(uid)
      }
      const pay = { pay_type: 'hourly', hourly_wage: 10320, daily_wage: null, tax_type: 'daily', employment_insurance: true, premium_enabled: false, allowance: 0, break_mode: 'auto', early_clamp: false, audience: 'worker', headcount: 3 }
      const full = {}
      const past = { start_time: `${hm(now - 300)}:00`, end_time: `${hm(now - 60)}:00` }
      const long = { start_time: `${hm(now - 400)}:00`, end_time: `${hm(now - 200)}:00` }
      const mkJob = async (jid, co, o) => {
        const coName = co === C4 ? CO4 : CO3
        await rest('jobs', 'POST', { ...jb, ...pay, id: jid, company_id: co, company: { company_name: coName, verified: true }, title: TITLE[jid], created_by: co === C4 ? N : O, status: 'open', start_date: T, end_date: T, round_unit: 1, conditions: [], day_times: null, hidden_fields: [], ...past, ...o })
        jobs.push(jid)
        full[jid] = (await rest(`jobs?id=eq.${jid}`))[0]
      }
      await mkJob(JP, C4, { conditions: [OPEN] })
      await mkJob(JQ, C4, {})
      await mkJob(JS, C4, { conditions: [OPEN] })
      await mkJob(JL, C4, { conditions: [OPEN], ...long })
      await mkJob(JX, C4, { conditions: [OPEN] })
      await mkJob(JO, C3, { conditions: [OPEN] })
      await mkJob(JB, C4, { conditions: [OPEN] })
      let an = 0, tn = 0, mn = 0
      const mkLive = async (uid, jid, co, inMin) => {
        const aid = id('ffffffff', ++an)
        await rest('applications', 'POST', { id: aid, company_id: co, job_id: jid, user_id: uid, status: 'approved', available_dates: null, position: null, contract_received_at: null, message: '', admin_memo: null, held_at: null, decided_at: at, created_at: at, job: full[jid] })
        apps.push(aid)
        const tid = id('dddddddd', ++tn)
        atts.push(tid)
        await rest('attendance', 'POST', {
          id: tid, company_id: co, job_id: jid, user_id: uid, work_date: T, clock_in: ago(inMin), clock_out: null, adj_in: null, adj_out: null, break_override: null, extra_pay: 0, deduction: 0, note: null, source: 'app',
          confirmed: false, paid: false, paid_at: null, ot_minutes: 0, ot_status: null, ot_by: null, sched_start: null, sched_end: null, in_lat: null, in_lng: null, out_lat: null, out_lng: null, in_distance_m: null, out_distance_m: null, job: full[jid],
        })
      }
      const ask = async (uid, jid, co, mins) => {
        const mid = id('abababab', ++mn)
        await rest('messages', 'POST', { id: mid, thread_user_id: uid, sender_id: co === C4 ? N : O, from_admin: true, job_id: jid, company_id: co, body: ASK(TITLE[jid]), read_at: null, created_at: ago(mins), user: { id: uid, name: NAME[uid], phone: null, photo_at: null, member_type: 'worker' } })
        msgs.push(mid)
      }
      await mkLive(P1, JP, C4, 295) // 끝날 때까지 · 버튼 없음 → 조용
      await mkLive(P2, JQ, C4, 295) // 보통 공고 → 예전 그대로
      await mkLive(P3, JS, C4, 295) // 끝날 때까지 · 출근 뒤 버튼 받음 → 예전 그대로
      await ask(P3, JS, C4, 10)
      await mkLive(P4, JL, C4, 395) // 끝날 때까지 · 예정 끝 200분 지남 → 예전 그대로
      await mkLive(P5, JX, C4, 295) // 끝날 때까지 · 남의 회사 공고로 받은 버튼 · 다른 사람이 받은 버튼 → 조용
      await ask(P5, JO, C3, 10)
      await mkLive(P6, JX, C4, 295) // 같은 공고 · 버튼 받은 사람 → 예전 그대로
      await ask(P6, JX, C4, 10)
      await mkLive(P7, JB, C4, 295) // 끝날 때까지 · 출근 전에 받은 버튼 → 조용
      await ask(P7, JB, C4, 300)
      const due = hm(now - 60)

      const look = async (uid, jid, opt) => {
        const p = await mk(uid, opt)
        await p.goto(`${D}/me/history`, { waitUntil: 'networkidle' })
        const card = p.locator(`[data-history-job="${jid}"]`)
        await card.waitFor({ timeout: 15000 }).catch(() => {})
        const r = await card
          .evaluate((el, j) => {
            const live = el.querySelector('[data-live-shift]')
            return {
              has: true,
              live: (live?.textContent ?? '').replace(/\s+/g, ' ').trim(),
              sub: (el.querySelector('[data-live-sub]')?.textContent ?? '').replace(/\s+/g, ' ').trim(),
              over: !!el.querySelector('[data-live-over]'),
              green: !!live && live.className.includes('text-emerald-600'),
              amber: !!live && live.className.includes('text-amber-600'),
              link: !!el.querySelector(`[data-history-clockout="${j}"]`),
              calm: (el.querySelector(`[data-history-end-open="${j}"]`)?.textContent ?? '').replace(/\s+/g, ' ').trim(),
              calmAnim: el.querySelector(`[data-history-end-open="${j}"]`) ? getComputedStyle(el.querySelector(`[data-history-end-open="${j}"]`)).animationName : null,
            }
          }, jid)
          .catch(() => ({ has: false }))
        return { p, r }
      }

      // ══ ① 끝날 때까지 · 예정 끝 1시간 지남 · 버튼 없음 → 초록 근무 중 + 한 줄 ══
      {
        const { p, r } = await look(P1, JP)
        ok('지난 근무: 오늘 근무 카드 있음', r.has)
        ok("초록 '오늘 근무 중' (노란 '근무 종료 전' 아님)", r.green && !r.amber && !r.over && /오늘 근무 중/.test(r.live), r.live)
        ok("오른쪽 아래 줄: 'n시간 n분째' (예전 '종료를 눌러야 계산돼요' 아님)", /시간|분/.test(r.sub) && !/종료를 눌러야/.test(r.sub), r.sub)
        ok("노란 '근무 종료하러 가기' 버튼 없음", !r.link)
        ok(`한 줄 '⏳ 예정 ${due} 지남 · 끝나면 종료를 눌러요'`, r.calm === `⏳ 예정 ${due} 지남 · 끝나면 종료를 눌러요`, r.calm)
        ok('한 줄 나타날 때 0.25초 톡 (pop)', /pop/.test(r.calmAnim ?? ''), r.calmAnim)
        const lines = await p.locator(`[data-history-end-open="${JP}"]`).evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => 99)
        ok('360px: 한 줄로 들어감', lines <= 20, String(lines))
        ok('360px: 옆으로 안 밀림', await noSide(p))
        ok("맨 위 '종료 시각이 지났어요' 알림 줄도 없음 (홈과 같은 기준)", (await p.locator(`[data-clockout-job="${JP}"]`).count()) === 0)
        await shot(p, '1-history-end-open-calm', p.locator(`[data-history-job="${JP}"]`))
        await p.context().close()
      }
      {
        const { p, r } = await look(P5, JX)
        ok('남의 회사 공고로 받은 버튼 · 다른 사람이 받은 버튼은 안 셈 → 초록 + 한 줄', r.green && !r.link && !!r.calm, `${r.live} | ${r.calm}`)
        await p.context().close()
      }
      {
        const { p, r } = await look(P7, JB)
        ok('출근 전에 받은 버튼은 안 셈 → 초록 + 한 줄', r.green && !r.link && !!r.calm, `${r.live} | ${r.calm}`)
        await p.context().close()
      }

      // ══ ② 대조 — 예전 그대로 ══
      for (const [uid, jid, label] of [
        [P2, JQ, '보통 공고'],
        [P3, JS, '끝날 때까지 · 출근 뒤 버튼 받음'],
        [P6, JX, '같은 공고 · 버튼 받은 사람'],
        [P4, JL, '끝날 때까지 · 예정 끝 3시간 넘음'],
      ]) {
        const { p, r } = await look(uid, jid)
        ok(`대조 · ${label}: 노란 '근무 종료 전' + '근무 종료하러 가기' · 한 줄 없음`, r.amber && r.over && /근무 종료 전/.test(r.live) && r.link && !r.calm, `${r.live} link=${r.link} calm=${r.calm}`)
        if (uid === P2) await shot(p, '2-history-normal-over', p.locator(`[data-history-job="${jid}"]`))
        await p.context().close()
      }

      // ══ ③ 움직임 줄이기: 한 줄 톡 없음 ══
      {
        const { p, r } = await look(P1, JP, { reduce: true })
        ok('움직임 줄이기: 한 줄 톡 없음', r.calmAnim === 'none', String(r.calmAnim))
        await p.context().close()
      }
    }

    // ══ ④ '회사로 시작하기' 회색 자리 ══
    const delayStart = async (p) =>
      p.route('**/start**', async (route) => {
        const q = route.request()
        if (q.headers()['next-router-prefetch'] || new URL(q.url()).pathname !== '/start') return route.continue()
        await new Promise((res) => setTimeout(res, 1500))
        route.continue().catch(() => {})
      })
    {
      const p = await mk(null)
      await p.goto(`${D}/`, { waitUntil: 'networkidle' })
      await delayStart(p)
      // 사람이 누를 때처럼: 링크가 화면에 보인 뒤(미리 불러오기 끝난 뒤) 누름
      await p.locator('a[href="/start"][data-track="홈 회사로 시작하기"]').scrollIntoViewIfNeeded().catch(() => {})
      await p.waitForLoadState('networkidle').catch(() => {})
      await p.waitForTimeout(800)
      await p.locator('a[href="/start"][data-track="홈 회사로 시작하기"]').click({ timeout: 8000 }).catch(() => {})
      const S = p.locator('[data-skeleton="start"]')
      const seen = await S.waitFor({ timeout: 4000 }).then(() => true, () => false)
      ok("첫 화면 '회사로 시작하기' → 그 화면 모양 회색 자리 (start)", seen)
      if (seen) {
        ok('회색 자리: 두 칸 · 할 수 있는 일 네 줄 · 입력 칸 세 개', (await S.locator('[data-skeleton-start-tabs] > div').count()) === 2 && (await S.locator('[data-skeleton-start-points] > div').count()) === 4 && (await S.locator('[data-skeleton-start-form] > div.space-y-1\\.5').count()) === 3)
        ok('이름표: 회사로 시작하기 불러오는 중', (await S.getAttribute('aria-label')) === '회사로 시작하기 불러오는 중' && (await S.getAttribute('aria-busy')) === 'true')
        ok('회색 자리: 360px 옆으로 안 밀림', await noSide(p))
        const an = await S.evaluate((el) => getComputedStyle(el).animationName).catch(() => '?')
        ok('회색 자리: 숨 쉬듯 밝아짐 (skeleton-pulse)', /skeleton-pulse/.test(an), an)
        if (SHOTS) await p.screenshot({ path: `${SHOTS}/3-start-skeleton.png`, clip: { x: 0, y: 0, width: 360, height: 640 } }).catch(() => {})
      }
      await p.unroute('**/start**')
      await S.waitFor({ state: 'detached', timeout: 20000 }).catch(() => {})
      ok('다 불러오면 회색 자리 사라지고 회사로 시작하기 화면', (await S.count()) === 0 && (await p.locator('[data-start-body]').count()) === 1 && (await p.locator('[data-start-pill]').count()) === 1)
      if (SHOTS) await p.screenshot({ path: `${SHOTS}/4-start-loaded.png`, clip: { x: 0, y: 0, width: 360, height: 640 } }).catch(() => {})
      // 칸 바꾸기(새 회사 등록 → 기존 회사에 합류): 흰 막대 미끄러짐 그대로인지 — 회색 자리로 바뀌는지 봄
      await delayStart(p)
      let flashed = false
      const watch = p.waitForSelector('[data-skeleton="start"]', { timeout: 3000 }).then(() => { flashed = true }, () => {})
      await p.locator('nav[aria-label="가입 방법"] a[href="/start?tab=join"]').click().catch(() => {})
      await watch
      await p.unroute('**/start**')
      await p.waitForURL((u) => u.searchParams.get('tab') === 'join', { timeout: 15000 }).catch(() => {})
      await p.waitForSelector('[data-start-body] ol', { timeout: 15000 }).catch(() => {})
      ok('칸 바꾸기: 회색 자리 없이 흰 막대만 옮겨 감 (예전 그대로)', !flashed && (await p.locator('[data-start-body] ol').count()) === 1, `flashed=${flashed}`)
      await p.context().close()
    }
    // 바로 열기: 상태 200 · 화면 그대로
    {
      const st = await fetch(`${D}/start`, { redirect: 'manual' }).then((x) => x.status).catch(() => 0)
      const stJ = await fetch(`${D}/start?tab=join`, { redirect: 'manual' }).then((x) => x.status).catch(() => 0)
      ok('/start · /start?tab=join 바로 열기 200 그대로', st === 200 && stJ === 200, `${st} ${stJ}`)
    }
    // /start/wait는 자기 회색 자리(join-wait) 그대로
    {
      const src = fs.readFileSync(path.join(__dirname, '../../src/app/(site)/start/wait/loading.tsx'), 'utf8')
      ok('/start/wait: 자기 회색 자리(JoinWaitSkeleton) 그대로', /JoinWaitSkeleton/.test(src) && !/StartSkeleton/.test(src))
    }

    // ══ ⑤ 움직임 줄이기: 회색 자리 반짝임 멈춤 ══
    {
      const p = await mk(null, { reduce: true })
      await p.goto(`${D}/`, { waitUntil: 'networkidle' })
      await delayStart(p)
      // 사람이 누를 때처럼: 링크가 화면에 보인 뒤(미리 불러오기 끝난 뒤) 누름
      await p.locator('a[href="/start"][data-track="홈 회사로 시작하기"]').scrollIntoViewIfNeeded().catch(() => {})
      await p.waitForLoadState('networkidle').catch(() => {})
      await p.waitForTimeout(800)
      await p.locator('a[href="/start"][data-track="홈 회사로 시작하기"]').click({ timeout: 8000 }).catch(() => {})
      const S = p.locator('[data-skeleton="start"]')
      const seen = await S.waitFor({ timeout: 4000 }).then(() => true, () => false)
      const an = seen
        ? await S.evaluate((el) => `${getComputedStyle(el).animationName}|${getComputedStyle(el).animationDuration}`).catch(() => '?')
        : await p.evaluate(() => {
            const d = document.createElement('div')
            d.className = 'skeleton'
            document.body.appendChild(d)
            const v = `${getComputedStyle(d).animationName}|${getComputedStyle(d).animationDuration}`
            d.remove()
            return v
          })
      ok('움직임 줄이기: 회색 자리 반짝임 멈춤', /^none|\|1e-05s|\|0s/.test(an), `${seen ? 'start' : 'class'} ${an}`)
      await p.unroute('**/start**')
      await p.context().close()
    }

    ok('페이지 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    await b.close()
    for (const m of msgs) await rest(`messages?id=eq.${m}`, 'DELETE')
    for (const t of atts) await rest(`attendance?id=eq.${t}`, 'DELETE')
    for (const a of apps) await rest(`applications?id=eq.${a}`, 'DELETE')
    for (const j of jobs) await rest(`jobs?id=eq.${j}`, 'DELETE')
    for (const [co, uid] of members) await rest(`company_members?company_id=eq.${co}&user_id=eq.${uid}`, 'DELETE')
    for (const u of users) await rest(`users?id=eq.${u}`, 'DELETE')
    for (const c of cos) await rest(`companies?id=eq.${c}`, 'DELETE')
  }
  console.log(`\nfails=${fails}`)
  process.exit(fails ? 1 : 0)
})()
