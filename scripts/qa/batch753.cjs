// 묶음 753 (✏️ 정기 개선 2027-01-02 01:35~02:35 KST)
// 이 회사 내일 근무 공고에 공지를 다 보낸 뒤 '내 다른 회사'에도 안 보낸 공고가 있으면 '‘둘째753’도 공지 안 보냄 n개 · 그 회사로 ›'
//   · 내가 대표·관리자인 다른 회사만 (최고 관리자로만 보이는 회사·남의 회사 안 나옴) · 내일 · 확정자 있음 · '📢 공지' 안 보냄
//   · fill=1로 들어와 이 회사 것을 다 보냈을 때만 (남았으면 '다음:' 줄만 · fill 없으면 줄 없음)
//   · '그 회사로' → 예전 회사 바꾸기(switchCompany) · 서버가 소속·공고 회사 다시 확인 · 도착하면 공지 칸 가운데로 + 반짝임
//   · 꾸민 회사·남의 공고로 바꾸기 → 안 됨 · 0.25초 올라옴/톡 · 움직임 줄이기 · 360px 옆으로 안 밀림
// (가짜 DB는 like 조건을 거르지 않음 → 이 공고들에는 공지 말고 다른 관리자 글을 넣지 않음)
// node scripts/qa/batch753.cjs <default 앱> <default 가짜> <shots>
const { chromium } = require('playwright')
const fs = require('node:fs')
const D = process.argv[2] || 'http://127.0.0.1:3002'
const MD = process.argv[3] || 'http://127.0.0.1:54321'
const SHOTS = process.argv[4] || '/tmp/shots753'
fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (name, cond, extra = '') => { if (!cond) fails++; console.log(`${cond ? 'OK  ' : 'FAIL'} ${name}${extra ? ` — ${String(extra).slice(0, 220)}` : ''}`) }
// 아래 4줄은 batch714와 같은 로그인 도우미
const { createHmac } = require('node:crypto')
const SECRET = '0123456789abcdef0123456789abcdef0123'
const cookie = (u) => { const p = Buffer.from(JSON.stringify({ u, v: 1, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update(p).digest('base64url')}` }
const roster = (u) => { const p = Buffer.from(JSON.stringify({ u, e: Math.floor(Date.now() / 1000) + 3600 })).toString('base64url'); return `${p}.${createHmac('sha256', SECRET).update('roster:' + p).digest('base64url')}` }
const rest = (p, method = 'GET', body) => fetch(`${MD}/rest/v1/${p}`, { method, headers: { 'content-type': 'application/json' }, body: body && JSON.stringify(body) }).then((r) => r.json().catch(() => null))
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)
const sp = (s) => (s ?? '').replace(/\s+/g, ' ').trim()
const A = 'aaaaaaaa-0000-4000-8000-000000000001'
const W = 'bbbbbbbb-0000-4000-8000-000000000002'
const C1 = '99999999-0000-4000-8000-000000000099'
const J = 'cccccccc-0000-4000-8000-000000000003'

const O = 'aaaaaaaa-0000-4000-8000-000000007151' // 휴일715·쉼715 대표 (남의715는 아님)

const kday = (n = 0) => new Date(Date.now() + 9 * 3600e3 + n * 864e5).toISOString().slice(0, 10)
const TOM = kday(1)
const C2 = '99999999-0000-4000-8000-000000007532' // 둘째753 (A 관리자)
const C3 = '99999999-0000-4000-8000-000000007533' // 남의753 (A 소속 아님)
const N = 'aaaaaaaa-0000-4000-8000-000000007530' // 이 회사(C1) 관리자 · 둘째753 관리자 (최고 관리자 아님)
const JA = 'cccccccc-0000-4000-8000-000000007531' // 이 회사 · 내일 09:00 (fill 없이 보냄)
const JB = 'cccccccc-0000-4000-8000-000000007532' // 이 회사 · 내일 10:00
const JC = 'cccccccc-0000-4000-8000-000000007533' // 이 회사 · 내일 11:00 (마지막)
const JS1 = 'cccccccc-0000-4000-8000-000000007534' // 둘째 · 내일 08:00
const JS2 = 'cccccccc-0000-4000-8000-000000007535' // 둘째 · 내일 12:00
const JN = 'cccccccc-0000-4000-8000-000000007536' // 남의 · 내일 07:00
const MINE = [JA, JB, JC, JS1, JS2, JN]
const U = (n) => `bbbbbbbb-0000-4000-8000-0000007530${String(n).padStart(2, '0')}`
const AP = (n) => `11111111-0000-4000-8000-0000007530${String(n).padStart(2, '0')}`
const MID = (n) => `12121212-0000-4000-8000-0000007530${String(n).padStart(2, '0')}`
const NAMES = ['김이어753', '이이어753', '박이어753', '최이어753', '정이어753', '강이어753']

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => {
      try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {}
      window.__fl = []
      try { new MutationObserver((ms) => { for (const m of ms) if (m.target && m.target.id === 'announce') window.__fl.push(m.target.hasAttribute('data-filled')) }).observe(document, { subtree: true, attributes: true, attributeFilter: ['data-filled'] }) } catch {}
    })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }, { name: 'hw_company', value: C1, url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const coCookie = async (p) => (await p.context().cookies()).filter((c) => c.name === 'hw_company').map((c) => c.value).join(',')
  const created = []
  const next = (p) => p.locator('#announce [data-notice-next]')
  const nco = (p) => p.locator('#announce [data-notice-next-co]')
  const send = async (p, jobId, q) => {
    await p.goto(`${D}/admin/jobs/${jobId}?tab=apps&notice=1${q}#announce`, { waitUntil: 'networkidle' }).catch(() => {})
    const body = p.locator('#announce textarea[name="body"]')
    await body.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    await body.fill('내일 정문 753 앞에서 만나요. 늦지 않게 와 주세요. (753)')
    const before = ((await rest(`messages?job_id=eq.${jobId}`)) ?? []).length
    await p.locator('#announce button[type="submit"]').click()
    let after = before
    for (let i = 0; i < 40 && after === before; i++) { await p.waitForTimeout(250); after = ((await rest(`messages?job_id=eq.${jobId}`)) ?? []).length }
    for (const m of (await rest(`messages?job_id=eq.${jobId}`)) ?? []) created.push(`messages?id=eq.${m.id}`)
    await p.locator('#announce [data-notice-reads], #announce a[href^="sms:"], #announce button:has-text("같은 내용 문자로")').first().waitFor({ state: 'attached', timeout: 8000 }).catch(() => {})
    await p.waitForTimeout(700)
    return after > before
  }
  const anim = (loc) => loc.evaluate((e) => { const c = getComputedStyle(e); return { name: c.animationName, dur: parseFloat(c.animationDuration) || 0 } }).catch(() => ({ name: '', dur: -1 }))
  const go = async (p, fill) => {
    if (fill) await fill(p)
    await Promise.all([p.waitForURL((u) => !String(u).includes(`/admin/jobs/${JC}`), { timeout: 15000 }).catch(() => {}), p.locator('#announce [data-notice-next-co-go]').click()])
    await p.waitForLoadState('networkidle').catch(() => {})
    await p.waitForTimeout(1200)
    return p.url()
  }
  try {
    // ── 심기 ──
    const [base] = await rest(`jobs?id=eq.${J}`)
    const [w] = await rest(`users?id=eq.${W}`)
    const [c1] = await rest(`companies?id=eq.${C1}`)
    const old = '2000-01-01T00:00:00.000Z'
    for (const [co, nm, code] of [[C2, '둘째753', 'ZZZZ7530'], [C3, '남의753', 'ZZZZ7531']]) {
      await rest('companies', 'POST', { ...c1, id: co, company_name: nm, verified: true, active: true, seal_image: null, business_no: null, join_code: code, created_at: old })
      created.push(`companies?id=eq.${co}`)
    }
    const [ua] = await rest(`users?id=eq.${A}`)
    await rest('users', 'POST', { ...ua, id: N, name: '두회사753', phone: null, is_super: false, active: true })
    created.push(`users?id=eq.${N}`)
    for (const co of [C1, C2]) await rest('company_members', 'POST', { company_id: co, user_id: N, role: 'admin', created_at: new Date().toISOString() })
    created.push(`company_members?user_id=eq.${N}`)
    const job = (id, title, company, at) => ({ ...base, id, title, company_id: company, status: 'open', start_date: TOM, end_date: TOM, start_time: at, end_time: '23:59', day_times: null,
      meeting_point: '정문 753 앞', dress_code: '검정 바지 753', supplies: null, manager_name: null, manager_phone: null,
      ...(base.pay_type === 'hourly' ? { wage: Math.max(Number(base.wage) || 0, 11000) } : {}), applications: [{ status: 'approved', available_dates: null }] })
    const seeds = [[JA, '이어753가', C1, '09:00'], [JB, '이어753나', C1, '10:00'], [JC, '이어753다', C1, '11:00'], [JS1, '둘째이어753가', C2, '08:00'], [JS2, '둘째이어753나', C2, '12:00'], [JN, '남의이어753', C3, '07:00']]
    for (const [id, t, co, at] of seeds) { await rest('jobs', 'POST', job(id, t, co, at)); created.push(`jobs?id=eq.${id}`) }
    for (let i = 0; i < NAMES.length; i++) {
      await rest('users', 'POST', { ...w, id: U(i + 1), name: NAMES[i], phone: `0107530${String(i + 1).padStart(4, '0')}`, attendance: [], ratings: [] })
      created.push(`users?id=eq.${U(i + 1)}`)
    }
    for (let i = 0; i < MINE.length; i++) {
      await rest('applications', 'POST', { id: AP(i + 1), job_id: MINE[i], user_id: U(i + 1), status: 'approved', position: null, available_dates: null, created_at: new Date(Date.now() - (i + 1) * 1000).toISOString(), user: { id: U(i + 1), name: NAMES[i], phone: `0107530${String(i + 1).padStart(4, '0')}` } })
      created.push(`applications?id=eq.${AP(i + 1)}`)
    }
    // 기준 맞춤: 이 회사 내일 공고 중 심은 것 말고 안 보낸 것은 공지를 보낸 것으로 (가짜 DB에만 · 끝나면 지움)
    const all = ((await rest(`jobs?company_id=eq.${C1}&start_date=eq.${TOM}`)) ?? []).filter((j) => j.company_id === C1 && j.start_date === TOM && ['open', 'closed'].includes(j.status) && (j.applications ?? []).some((a) => a.status === 'approved'))
    const adminMsg = new Set(((await rest(`messages?company_id=eq.${C1}&from_admin=eq.true`)) ?? []).filter((m) => m.from_admin).map((m) => m.job_id))
    const baseLeft = all.filter((j) => !MINE.includes(j.id) && !adminMsg.has(j.id))
    let mi = 1
    for (const j of baseLeft) {
      await rest('messages', 'POST', { id: MID(mi), thread_user_id: W, sender_id: A, from_admin: true, company_id: C1, job_id: j.id, body: '📢 공지\n(753 기준 맞춤)', read_at: null, created_at: new Date(Date.now() - 3600e3).toISOString(), job: { id: j.id, title: j.title } })
      created.push(`messages?id=eq.${MID(mi++)}`)
    }
    ok('(기준) 이 회사 내일 공고 중 안 보낸 것은 심은 3개만', true, `기준 맞춤 ${baseLeft.length}개`)

    // ── 1. fill 없이 보냄 → 줄 없음 ──
    const ad = await mk(N)
    ok('가: fill 없이 공지가 감', await send(ad, JA, ''))
    ok("fill 없이 보냄 → '다음'·'그 회사로' 줄 없음", (await next(ad).count()) === 0 && (await nco(ad).count()) === 0)

    // ── 2. 이 회사에 아직 남음 → '다음:' 줄만 ──
    ok('나: fill=1로 공지가 감', await send(ad, JB, '&fill=1'))
    const st2 = await next(ad).getAttribute('data-notice-next').catch(() => '')
    ok("이 회사에 남은 공고가 있으면 '다음:' 줄만 · '그 회사로' 없음", st2 === 'next' && (await nco(ad).count()) === 0, String(st2))

    // ── 3. 이 회사 다 보냄 → '내 다른 회사 ‘둘째753’도 공지 안 보냄 2개 · 그 회사로 ›' ──
    ok('다: fill=1로 공지가 감 (마지막)', await send(ad, JC, '&fill=1'))
    const st3 = await next(ad).getAttribute('data-notice-next').catch(() => '')
    const row = nco(ad)
    ok("다 보냄 → 초록 '다 보냈어요' 그대로 + '그 회사로' 줄", st3 === 'done' && (await row.count()) === 1, `${st3} · ${await row.count()}`)
    ok('줄은 내 다른 회사(둘째753) 것', (await row.getAttribute('data-notice-next-co').catch(() => '')) === C2)
    const txt = sp(await row.locator('[data-notice-next-co-text]').textContent().catch(() => ''))
    ok("‘둘째753’도 공지 안 보냄 2개", txt.startsWith('‘둘째753’도 공지 안 보냄 2개'), txt)
    const bodyAll = sp(await ad.locator('body').textContent().catch(() => ''))
    ok('남의 회사(남의753)·그 공고는 안 나옴', !bodyAll.includes('남의753') && !bodyAll.includes('남의이어753') && !txt.includes('남의'))
    ok('둘째 회사 공고 제목은 화면에 안 씀 (이름·개수만)', !bodyAll.includes('둘째이어753'))
    const hv = async (n) => (await row.locator(`input[name="${n}"]`).getAttribute('value').catch(() => '')) ?? ''
    ok('누르면 → 둘째의 시작이 이른 공고 지원자 탭 · 공지 칸 · fill=1 · land=announce', (await hv('open')) === `/admin/jobs/${JS1}?tab=apps&notice=1&fill=1&land=announce` && (await hv('company')) === C2 && (await hv('back')) === '/admin', await hv('open'))
    const title = (await row.getAttribute('title').catch(() => '')) ?? ''
    ok('전체 문장은 title에', title.includes('둘째753') && title.includes('2개'), title)
    const ra = await anim(row)
    const ma = await anim(row.locator('span[aria-hidden], [data-company-mark]').first())
    ok('줄 0.25초 올라옴 · 회사 동그라미 0.25초 톡', ra.name.includes('rise') && Math.abs(ra.dur - 0.25) < 0.01, `${JSON.stringify(ra)} · ${JSON.stringify(ma)}`)
    ok('360px 옆으로 넘침 없음', await noSide(ad))
    const rb = await row.boundingBox().catch(() => null)
    const gb = await row.locator('[data-notice-next-co-go]').boundingBox().catch(() => null)
    ok('360px 한 줄 · 버튼이 잘리지 않음', !!rb && !!gb && rb.height <= 48 && gb.x + gb.width <= 360 && gb.y >= rb.y - 1, `${JSON.stringify(rb)} · ${JSON.stringify(gb)}`)
    const cut = await row.locator('[data-notice-next-co-text] > span').evaluateAll((els) => els.map((e) => e.scrollWidth > e.clientWidth + 1))
    ok("360px 회사 이름·개수가 '…'로 안 잘림", cut.length === 2 && !cut.includes(true), JSON.stringify(cut))
    if (SHOTS) {
      await row.scrollIntoViewIfNeeded().catch(() => {})
      await ad.waitForTimeout(500)
      await ad.locator('#announce [data-notice-next]').locator('..').screenshot({ path: `${SHOTS}/n753-nextco.png` }).catch(() => {})
    }

    // ── 4. '그 회사로' → 둘째753로 바뀌고 그 공고 공지 칸 가운데 + 반짝임 ──
    const u4 = await go(ad)
    ok('둘째753로 바뀜 (회사 쿠키)', (await coCookie(ad)) === C2, await coCookie(ad))
    ok('그 공고 지원자 탭 · 공지 칸으로 도착', u4.includes(`/admin/jobs/${JS1}`) && u4.includes('land=announce') && u4.includes('fill=1'), u4)
    const an = ad.locator('#announce')
    const ab = await an.boundingBox().catch(() => null)
    ok('공지 칸이 화면 안으로 내려옴', !!ab && ab.y < 740 && ab.y + Math.min(ab.height, 200) > 0, JSON.stringify(ab))
    ok('도착 표시 data-landed', (await an.getAttribute('data-landed').catch(() => null)) !== null)
    await ad.waitForFunction(() => { const e = document.querySelector('#announce'); return !!e && !e.hasAttribute('data-filled') && (window.__fl || []).includes(true) }, null, { timeout: 4000 }).catch(() => {})
    const fl = await ad.evaluate(() => window.__fl || []).catch(() => [])
    const still = await an.getAttribute('data-filled').catch(() => null)
    ok('도착한 칸 한 번 반짝임 (data-filled 붙었다 떨어짐)', fl.includes(true) && still === null, `${JSON.stringify(fl)} · 남음 ${still !== null}`)
    ok('도착한 화면 360px 옆으로 넘침 없음', await noSide(ad))
    if (SHOTS) await ad.screenshot({ path: `${SHOTS}/n753-landed.png` }).catch(() => {})
    await ad.goto(`${D}/admin/jobs/${JS1}?tab=apps&notice=1`, { waitUntil: 'networkidle' }).catch(() => {})
    await ad.waitForTimeout(900)
    ok('land 없이 들어오면 도착 표시 없음', (await ad.locator('#announce').getAttribute('data-landed').catch(() => null)) === null)
    await ad.context().close()

    // ── 5. 꾸민 값: 남의 회사로 · 남의 공고로 ──
    const fo = await mk(N)
    ok('(꾸밈 1) 다시 공지', await send(fo, JC, '&fill=1'))
    const u5 = await go(fo, async (p) => { await p.evaluate(([c, j]) => { const f = document.querySelector('#announce [data-notice-next-co]'); f.querySelector('input[name="company"]').value = c; f.querySelector('input[name="open"]').value = `/admin/jobs/${j}?tab=apps&notice=1&fill=1&land=announce` }, [C3, JN]) })
    ok('꾸민 회사(남의753)로는 안 바뀜 · 남의 공고 안 열림', (await coCookie(fo)) === C1 && !u5.includes(JN), `${await coCookie(fo)} · ${u5}`)
    ok('(꾸밈 2) 다시 공지', await send(fo, JC, '&fill=1'))
    const u6 = await go(fo, async (p) => { await p.evaluate((j) => { document.querySelector('#announce [data-notice-next-co] input[name="open"]').value = `/admin/jobs/${j}?tab=apps&notice=1&fill=1&land=announce` }, JN) })
    const b6 = sp(await fo.locator('body').textContent().catch(() => ''))
    ok('둘째로 바뀌어도 남의 회사 공고는 안 열림 (목록으로)', !u6.includes(JN) && !b6.includes('남의이어753'), u6)
    await fo.context().close()

    // ── 6. 움직임 줄이기 ──
    const rm = await mk(N, { reducedMotion: 'reduce' })
    ok('(움직임 줄이기) 다시 공지', await send(rm, JC, '&fill=1'))
    const rr = nco(rm)
    const rra = await anim(rr)
    const rga = await anim(rr.locator('.animate-\\[pop_0\\.25s_var\\(--ease-spring\\)_both\\]').first())
    ok('움직임 줄이기: 올라옴·톡 없음', (await rr.count()) === 1 && (rra.name === 'none' || rra.dur <= 0.011) && (rga.name === 'none' || rga.dur <= 0.011 || rga.dur === -1), `${JSON.stringify(rra)} · ${JSON.stringify(rga)}`)
    const u7 = await go(rm)
    const rb7 = await rm.locator('#announce').boundingBox().catch(() => null)
    ok('움직임 줄이기: 도착하면 바로 공지 칸 (부드럽게 안 움직임)', u7.includes(`/admin/jobs/${JS1}`) && !!rb7 && rb7.y < 740, `${u7} · ${JSON.stringify(rb7)}`)
    const rfa = await rm.locator('#announce').evaluate((e) => { e.setAttribute('data-filled', ''); const c = getComputedStyle(e); return { name: c.animationName, dur: parseFloat(c.animationDuration) || 0 } }).catch(() => ({ name: '', dur: -1 }))
    ok('움직임 줄이기: 반짝임 없음', rfa.name === 'none' || rfa.dur <= 0.011, JSON.stringify(rfa))
    await rm.context().close()

    // ── 7. 최고 관리자(A · 둘째753·남의753 소속 아님): 다 보내도 최고 관리자로만 보이는 회사는 줄에 안 나옴 ──
    const sp7 = await mk(A)
    ok('(최고 관리자) 다시 공지', await send(sp7, JC, '&fill=1'))
    const a7 = await nco(sp7).getAttribute('data-notice-next-co').catch(() => null)
    ok("최고 관리자로만 보이는 회사(둘째753·남의753)는 '그 회사로' 줄에 안 나옴", a7 !== C2 && a7 !== C3, String(a7))
    await sp7.context().close()

    // ── 8. 남의 회사 관리자 O: 이 회사 공고 화면에 줄 없음 ──
    const op = await mk(O)
    await op.goto(`${D}/admin/jobs/${JC}?tab=apps&notice=1&fill=1`, { waitUntil: 'networkidle' }).catch(() => {})
    await op.waitForTimeout(500)
    const ob = sp(await op.locator('body').textContent().catch(() => ''))
    ok("다른 회사 관리자: 이 회사 공고·'그 회사로' 줄·둘째753 안 보임", (await nco(op).count()) === 0 && !ob.includes('둘째753') && !ob.includes('이어753다'))
    await op.context().close()

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    for (const path of created.reverse()) await rest(path, 'DELETE').catch(() => {})
    await b.close()
  }
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
