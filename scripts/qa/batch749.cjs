// 묶음 749 (✏️ 정기 개선 2027-01-01 20:35 KST)
// ① 확정자에게 공지 — 쓰던 공지 지키기 (관리자 · 공고 화면)
//   · 쓰는 동안 이 탭 저장소(sessionStorage)에 공고마다 글 · 받는 사람 · 시각만 남김 (announce-draft:공고 id)
//   · 화면을 다시 열면 빈 입력칸에만 채우고 접힌 칸을 펼침 + '↩ 쓰던 공지를 불러왔어요 · 지우기' (0.2초 톡 · 360px 한 줄)
//   · 지우기 → '쓰던 공지를 지웠어요 · 되돌리기' 5초 막대 → 되돌리면 글 · 받는 사람 그대로
//   · 보내면 바로 지움 (다시 열어도 안 채움) · 3시간 지난 글 · 없는 배치 · 망가진 값 · 다른 공고에는 안 나옴
//   · 첫머리 칩으로 넣은 글도 화면을 떠날 때 남김
// ② 입력칸이 줄 수만큼 늘어남 (3~8줄 · 넘치면 안에서 스크롤)
//   · 움직임 줄이기면 톡 없음 · 360px 옆으로 안 밀림
// node scripts/qa/batch749.cjs <default 앱> <default 가짜> <shots>
const { chromium } = require('playwright')
const fs = require('node:fs')
const [D, MD, SHOTS] = process.argv.slice(2)
if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true })
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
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
const U = (n) => `bbbbbbbb-0000-4000-8000-0000007490${String(n).padStart(2, '0')}`
const AP = (n) => `11111111-0000-4000-8000-0000007490${String(n).padStart(2, '0')}`
const J2 = 'cccccccc-0000-4000-8000-000000007491'
const KEY = `announce-draft:${J}`
const TXT = '내일 집결이 08:30 정문 A게이트 앞으로 바뀌었어요.\n늦지 않게 와 주세요.'
const PEOPLE = [['김하나749', 'A게이트'], ['이두리749', 'B게이트'], ['박세찬749', 'A게이트']]
const notices = async () => ((await rest(`messages?job_id=eq.${J}`)) ?? []).filter((m) => String(m.body).startsWith('📢 공지'))

;(async () => {
  const b = await chromium.launch()
  const errs = []
  const mk = async (uid, opts = {}) => {
    const ctx = await b.newContext({ viewport: { width: 360, height: 740 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'ko-KR', ...opts })
    await ctx.addInitScript(() => { try { sessionStorage.setItem('photo-prompt-later', '1'); sessionStorage.setItem('clockout-prompt-later', String(Date.now())); localStorage.setItem('push-nudge-later', String(Date.now())) } catch {} })
    await ctx.addCookies([{ name: 'alba_session', value: cookie(uid), url: D }, { name: 'alba_roster', value: roster(uid), url: D }])
    const p = await ctx.newPage()
    p.on('pageerror', (e) => errs.push(e.message.slice(0, 160)))
    return p
  }
  const before0 = (await notices()).map((m) => m.id)
  try {
    const [base] = await rest(`jobs?id=eq.${J}`)
    const [w] = await rest(`users?id=eq.${W}`)
    for (let i = 0; i < PEOPLE.length; i++) {
      const [name, pos] = PEOPLE[i]
      const id = U(i + 1)
      const phone = `0107490${String(i + 1).padStart(4, '0')}`
      await rest('users', 'POST', { ...w, id, name, phone, attendance: [], ratings: [] })
      await rest('applications', 'POST', { id: AP(i + 1), job_id: J, user_id: id, status: 'approved', position: pos, available_dates: null, created_at: new Date(Date.now() + (i + 1) * 1000).toISOString(), user: { id, name, phone } })
    }
    await rest('jobs', 'POST', { ...base, id: J2, title: '둘째공고749' })
    await rest('applications', 'POST', { id: AP(9), job_id: J2, user_id: U(1), status: 'approved', position: null, available_dates: null, created_at: new Date().toISOString(), user: { id: U(1), name: PEOPLE[0][0], phone: '01074900001' } })

    const ad = await mk(A)
    const body = ad.locator('#announce textarea[name="body"]')
    const sel = ad.locator('#announce select[name="target"]')
    const line = ad.locator('#announce [data-notice-draft="restored"]')
    const cl = ad.locator('#announce [data-notice-draft="cleared"]')
    const store = () => ad.evaluate((k) => sessionStorage.getItem(k), KEY)
    const openJob = async (id, q = '') => {
      await ad.goto(`${D}/admin/jobs/${id}${q}`)
      await ad.locator('details#announce').waitFor({ state: 'attached', timeout: 20000 }).catch(() => {})
      await ad.waitForTimeout(500)
    }

    // ── 0. 처음: 불러온 줄 없음 ──
    await openJob(J, '?notice=1')
    await body.waitFor({ state: 'visible', timeout: 15000 }).catch(() => {})
    ok('처음엔 불러온 줄 없음 · 입력칸 빈칸', (await line.count()) === 0 && (await body.inputValue()) === '')

    // ── 1. 쓰는 동안 남김 ──
    await sel.selectOption('pos:B게이트')
    await body.fill(TXT)
    await ad.waitForTimeout(500)
    const d1 = JSON.parse((await store()) || 'null')
    ok('쓰는 동안 이 탭에 남김 (글 · 받는 사람 · 시각만)', !!d1 && d1.body === TXT && d1.target === 'pos:B게이트' && typeof d1.at === 'number' && Object.keys(d1).sort().join() === 'at,body,target', JSON.stringify(d1 && Object.keys(d1)))

    // ── 2. 다시 열기 (?notice 없이 — 접힌 칸) ──
    await openJob(J)
    ok('다시 열면 접힌 공지 칸이 펼쳐짐', await ad.locator('details#announce').evaluate((d) => d.open))
    ok('쓰던 글 그대로 채움', (await body.inputValue()) === TXT)
    ok('받는 사람도 그대로 (배치 B게이트)', (await sel.inputValue()) === 'pos:B게이트')
    ok('받는 사람 이름 줄도 그 사람', sp(await ad.locator('#announce [data-notice-to]').innerText().catch(() => '')) === '받는 사람 이두리749')
    const lt = sp(await line.innerText().catch(() => ''))
    ok('‘↩ 쓰던 공지를 불러왔어요 · 지우기’ 한 줄', lt === '↩ 쓰던 공지를 불러왔어요 지우기', lt)
    ok('360px 한 줄 (높이 34px 이하)', ((await line.boundingBox().catch(() => null))?.height ?? 99) <= 34)
    ok('0.2초 톡 (pop)', await line.evaluate((el) => { const s = getComputedStyle(el); return s.animationName === 'pop' && s.animationDuration === '0.2s' }).catch(() => false))
    ok('입력칸이 한 번 반짝 (data-filled)', (await body.getAttribute('data-filled')) !== null || (await body.evaluate((el) => getComputedStyle(el).animationName)) !== 'none')
    ok('불러온 줄은 입력칸 바로 위', await line.evaluate((el) => el.nextElementSibling?.tagName === 'TEXTAREA').catch(() => false))
    ok('옆으로 안 밀림 (360px)', await noSide(ad))
    // 사진: 아래 메뉴·위 머리글(고정)은 잠깐 숨겼다가 되돌림
    const shot = async (name) => {
      if (!SHOTS) return
      await ad.evaluate(() => { for (const el of document.querySelectorAll('body *')) { const pos = getComputedStyle(el).position; if (pos === 'fixed' || pos === 'sticky') { el.dataset.shotHide = el.style.visibility || '-'; el.style.visibility = 'hidden' } } })
      await ad.locator('#announce form').evaluate((el) => el.scrollIntoView({ block: 'center', behavior: 'instant' }))
      await ad.waitForTimeout(250)
      await ad.locator('#announce form').screenshot({ path: `${SHOTS}/${name}.png` }).catch(() => {})
      await ad.evaluate(() => { for (const el of document.querySelectorAll('[data-shot-hide]')) { el.style.visibility = el.dataset.shotHide === '-' ? '' : el.dataset.shotHide; delete el.dataset.shotHide } })
    }
    await shot('749-restored')

    // ── 3. 줄 수만큼 늘어남 ──
    await body.fill(['1', '2', '3', '4', '5', '6'].map((n) => `${n}줄째 안내예요`).join('\n'))
    await ad.waitForTimeout(80)
    const g6 = await body.evaluate((el) => ({ rows: el.rows, fit: el.scrollHeight <= el.clientHeight + 2 }))
    ok('6줄이면 입력칸도 6줄 이상 · 안 잘림', g6.rows >= 6 && g6.rows <= 8 && g6.fit, JSON.stringify(g6))
    await body.fill(Array.from({ length: 12 }, (_, i) => `${i + 1}줄`).join('\n'))
    await ad.waitForTimeout(80)
    ok('12줄이면 8줄에서 멈추고 안에서 스크롤', (await body.evaluate((el) => el.rows)) === 8)
    await body.fill(TXT)
    await ad.waitForTimeout(400)
    ok('줄을 지우면 다시 줄어듦 (3~4줄)', (await body.evaluate((el) => el.rows)) <= 4)

    // ── 4. 지우기 → 되돌리기 ──
    await ad.locator('#announce [data-notice-draft-clear]').click()
    await ad.waitForTimeout(150)
    ok('지우기: 입력칸 비움 · 받는 사람 전체로', (await body.inputValue()) === '' && (await sel.inputValue()) === 'all')
    ok('지우기: 남긴 글도 지움', (await store()) === null)
    ok('‘쓰던 공지를 지웠어요 · 되돌리기’ + 5초 줄어드는 막대', (await cl.isVisible()) && sp(await cl.innerText()) === '쓰던 공지를 지웠어요 되돌리기' && (await cl.locator('.flash-timer').evaluate((el) => getComputedStyle(el).animationDuration).catch(() => '')) === '5s')
    await shot('749-cleared')
    await ad.locator('#announce [data-notice-draft-undo]').click()
    await ad.waitForTimeout(150)
    const d2 = JSON.parse((await store()) || 'null')
    ok('되돌리기: 글 · 받는 사람 그대로 + 다시 남김', (await body.inputValue()) === TXT && (await sel.inputValue()) === 'pos:B게이트' && d2?.body === TXT && d2?.target === 'pos:B게이트')
    ok('되돌리면 다시 ‘불러왔어요’ 줄', await line.isVisible())
    await ad.locator('#announce [data-notice-draft-clear]').click()
    await ad.waitForTimeout(5400)
    ok('5초 지나면 되돌리기 줄이 사라짐', (await cl.count()) === 0)

    // ── 5. 첫머리 칩 + 화면을 떠날 때 남김 ──
    await ad.locator('#announce button', { hasText: /^준비물 안내$/ }).click()
    await ad.evaluate(() => window.dispatchEvent(new Event('pagehide')))
    ok('첫머리 칩으로 넣은 글도 떠날 때 남김', JSON.parse((await store()) || 'null')?.body === '준비물 안내: ')
    await body.fill('')
    await ad.waitForTimeout(400)
    ok('다 지우면 남긴 글도 없어짐', (await store()) === null)

    // ── 6. 보내면 지움 ──
    await body.fill('준비물 안내: 신분증 꼭 챙겨 주세요. (749)')
    await ad.waitForTimeout(400)
    ok('보내기 전엔 남아 있음', !!(await store()))
    const n0 = (await notices()).length
    await ad.locator('#announce button[type="submit"]').click()
    let n1 = n0
    for (let i = 0; i < 40 && n1 === n0; i++) { await ad.waitForTimeout(250); n1 = (await notices()).length }
    await ad.waitForTimeout(500)
    ok('공지가 감 (확정자마다 한 통)', n1 >= n0 + PEOPLE.length, `${n0}→${n1}`)
    ok('보내면 남긴 글도 바로 지움', (await store()) === null)
    ok('보내면 입력칸 비움 · 불러온 줄 없음', (await body.inputValue()) === '' && (await line.count()) === 0)
    await openJob(J)
    ok('보낸 뒤 다시 열어도 안 채움 (또 보내지 않게)', (await body.inputValue()) === '' && (await line.count()) === 0)

    // ── 7. 안 채우는 경우 ── (공지 칸이 없는 화면에서 값을 넣고 들어감: 공고 화면을 떠날 때 지금 입력칸 값으로 다시 남기기 때문)
    const seed = async (v) => { await ad.goto(`${D}/admin/jobs`); await ad.evaluate(([k, x]) => sessionStorage.setItem(k, x), [KEY, v]) }
    await seed(JSON.stringify({ at: Date.now() - 3 * 3600e3 - 60e3, body: '오래된 글', target: 'all' }))
    await openJob(J)
    ok('3시간 지난 글: 안 채우고 지움', (await body.inputValue()) === '' && (await store()) === null && (await line.count()) === 0)
    await seed(JSON.stringify({ at: Date.now(), body: '배치 없는 글', target: 'pos:없는배치' }))
    await openJob(J)
    ok('지금 없는 배치였으면: 글만 채우고 받는 사람은 전체', (await body.inputValue()) === '배치 없는 글' && (await sel.inputValue()) === 'all')
    await ad.locator('#announce [data-notice-draft-clear]').click().catch(() => {})
    await seed('{망가진')
    await openJob(J)
    ok('망가진 값: 안 채움 · 오류 없음', (await body.inputValue()) === '' && (await line.count()) === 0)
    await seed(JSON.stringify({ at: Date.now(), body: 'J 공고에 쓰던 글', target: 'all' }))
    await openJob(J2)
    const b2 = ad.locator('#announce textarea[name="body"]')
    ok('다른 공고 화면에는 안 나옴 (공고마다 따로)', (await b2.count()) === 1 && (await b2.inputValue()) === '' && (await line.count()) === 0)
    ok('다른 공고를 봐도 원래 공고 글은 남아 있음', JSON.parse((await store()) || 'null')?.body === 'J 공고에 쓰던 글')
    await openJob(J)
    ok('원래 공고로 돌아오면 다시 채움', (await body.inputValue()) === 'J 공고에 쓰던 글' && (await line.isVisible()))
    await ad.evaluate((k) => sessionStorage.removeItem(k), KEY)

    // ── 8. 움직임 줄이기 ──
    const rm = await mk(A, { reducedMotion: 'reduce' })
    await rm.goto(`${D}/admin/jobs`)
    await rm.evaluate((k) => sessionStorage.setItem(k, JSON.stringify({ at: Date.now(), body: '움직임 줄이기', target: 'all' })), KEY)
    await rm.goto(`${D}/admin/jobs/${J}`)
    await rm.waitForTimeout(600)
    const rl = rm.locator('#announce [data-notice-draft="restored"]')
    ok('움직임 줄이기: 불러온 줄은 나오지만 톡 없음', (await rl.isVisible()) && (await rl.evaluate((el) => getComputedStyle(el).animationName)) === 'none')
    await rm.evaluate((k) => sessionStorage.removeItem(k), KEY)

    ok('화면 오류 없음', errs.length === 0, errs.join(' | '))
  } finally {
    for (const m of await notices()) if (!before0.includes(m.id)) await rest(`messages?id=eq.${m.id}`, 'DELETE')
    for (const n of [1, 2, 3, 9]) await rest(`applications?id=eq.${AP(n)}`, 'DELETE')
    for (const n of [1, 2, 3]) await rest(`users?id=eq.${U(n)}`, 'DELETE')
    await rest(`jobs?id=eq.${J2}`, 'DELETE')
    await b.close()
  }
  console.log(fails ? `FAILS ${fails}` : 'ALL PASS')
  process.exit(fails ? 1 : 0)
})()
