// 묶음 680 (✏️ 사용자 요청 2026-12-29 "페이퍼로지체 폰트 찾아서 임베딩") — 새 파일
//  ① 화면 기본 글꼴이 페이퍼로지체(Paperlogy) · 없는 글자 대비로 Pretendard가 뒤에 그대로 있음
//  ② 글자 파일은 앱 안(/_next/static/media)에서만 woff2로 받음 · 바깥 주소로 글꼴 안 받음
//  ③ 화면에 쓰인 글자 묶음만 받음 (546개 전부가 아니라 몇 개만) · 굵기 400·600·700 실제로 불러옴
//  ④ 360px 옆으로 안 밀림 (홈 · 로그인) · 라이선스 파일(OFL) 같은 폴더에 있음
// 손님 화면만 씀 (로그인·DB 자료 안 씀)
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')

const [D = 'http://localhost:3002'] = process.argv.slice(2)
let fails = 0
const ok = (l, c, x = '') => { if (!c) fails++; console.log(`${c ? 'PASS' : 'FAIL'}  ${l}${x ? '  ' + x : ''}`) }
const noSide = (p) => p.evaluate(() => document.scrollingElement.scrollWidth <= innerWidth + 1)

;(async () => {
  const b = await chromium.launch()
  try {
    // ④-1 라이선스·글꼴 파일 (저장소 안)
    const dir = path.join(__dirname, '../../src/fonts/paperlogy')
    const lic = fs.readFileSync(path.join(dir, 'LICENSE.txt'), 'utf8')
    ok('라이선스: SIL Open Font License 1.1 전문 · 피티앤 저작권 줄', /SIL OPEN FONT LICENSE Version 1\.1/.test(lic) && /PT&/.test(lic) && /Paperlogy/.test(lic))
    const css = fs.readFileSync(path.join(dir, 'paperlogy-dynamic-subset.css'), 'utf8')
    const faces = (css.match(/@font-face/g) || []).length
    const weights = [...new Set([...css.matchAll(/font-weight:\s*(\d+)/g)].map((m) => m[1]))].sort().join(',')
    ok('글꼴 CSS: 굵기 400~900만 (얇은 100~300 없음)', weights === '400,500,600,700,800,900', weights)
    ok('글꼴 CSS: 바깥 주소 없음 · 모두 ./woff2-dynamic-subset/', !/url\((?!\.\/woff2-dynamic-subset\/)/.test(css) && faces > 300, String(faces))
    const files = fs.readdirSync(path.join(dir, 'woff2-dynamic-subset'))
    const magicOk = files.slice(0, 40).every((f) => fs.readFileSync(path.join(dir, 'woff2-dynamic-subset', f)).subarray(0, 4).toString('latin1') === 'wOF2')
    ok('글자 파일: 진짜 woff2 (머리 wOF2) · CSS 칸 수와 파일 수 같음', magicOk && files.length === faces, `${files.length}/${faces}`)

    for (const [name, url] of [['홈', '/'], ['로그인', '/login']]) {
      const ctx = await b.newContext({ ...devices['Galaxy S9+'], viewport: { width: 360, height: 740 }, locale: 'ko-KR', deviceScaleFactor: 1 })
      const p = await ctx.newPage()
      const fontReq = []
      p.on('response', (r) => {
        const u = r.url()
        if (r.request().resourceType() === 'font' || /\.woff2?(\?|$)/.test(u)) fontReq.push({ u, s: r.status(), t: r.headers()['content-type'] || '' })
      })
      await p.goto(D + url, { waitUntil: 'networkidle' })
      await p.evaluate(() => document.fonts.ready)
      await p.waitForTimeout(400)
      const fam = await p.evaluate(() => getComputedStyle(document.body).fontFamily)
      ok(`${name}: 기본 글꼴 맨 앞이 Paperlogy`, /^\s*["']?Paperlogy["']?\s*,/.test(fam), fam.slice(0, 60))
      ok(`${name}: 뒤에 Pretendard 대비 글꼴 그대로`, /Pretendard Variable/.test(fam))
      const h = await p.evaluate(() => {
        const el = document.querySelector('h1, h2, button, a')
        return el ? getComputedStyle(el).fontFamily : ''
      })
      ok(`${name}: 제목·버튼도 같은 글꼴`, /^\s*["']?Paperlogy/.test(h), h.slice(0, 40))
      const loaded = await p.evaluate(() => [...document.fonts].filter((f) => f.family.replace(/["']/g, '') === 'Paperlogy' && f.status === 'loaded').map((f) => f.weight))
      const lw = [...new Set(loaded)].sort()
      ok(`${name}: 페이퍼로지 글자 묶음 실제로 불러옴`, loaded.length > 0, lw.join(','))
      if (name === '홈') ok('홈: 굵기 600·700 불러옴 (자주 쓰는 굵기)', lw.includes('600') && lw.includes('700'), lw.join(','))
      ok(`${name}: 한글 '근무' 글자가 페이퍼로지로 그려짐`, await p.evaluate(() => document.fonts.check('600 16px Paperlogy', '근무')))
      const pl = fontReq.filter((r) => /Paperlogy/i.test(r.u))
      ok(`${name}: 페이퍼로지 파일은 앱 안 /_next/static/media 에서 200 · woff2`, pl.length > 0 && pl.every((r) => new URL(r.u).origin === new URL(D).origin && /\/_next\/static\/media\//.test(r.u) && r.s === 200 && /woff2/.test(r.t)), `${pl.length}개`)
      ok(`${name}: 화면에 쓰인 글자 묶음만 (546개 중 60개 아래)`, pl.length < 60, String(pl.length))
      ok(`${name}: 바깥 주소로 받은 글꼴 없음`, fontReq.every((r) => new URL(r.u).origin === new URL(D).origin), fontReq.filter((r) => new URL(r.u).origin !== new URL(D).origin).map((r) => new URL(r.u).host).join(','))
      ok(`${name}: 360px 옆으로 안 밀림`, await noSide(p))
      if (name === '로그인') {
        //   직접 적는 칸은 Pretendard 그대로 (페이퍼로지 숫자가 넓어 좁은 칸에서 적은 글자가 잘려서) · 버튼·제목은 페이퍼로지
        const tel = await p.evaluate(() => {
          const el = document.querySelector('input[inputmode="tel"]')
          const btn = document.querySelector('button[type="submit"], form button')
          return el ? { fam: getComputedStyle(el).fontFamily, btn: btn ? getComputedStyle(btn).fontFamily : '' } : null
        })
        ok('로그인: 휴대폰 번호 칸(직접 적는 칸)은 Pretendard (숫자 폭 좁게)', !!tel && /^\s*["']?Pretendard Variable/.test(tel.fam), tel ? tel.fam.slice(0, 40) : '칸 없음')
        ok('로그인: 버튼 글자는 페이퍼로지 그대로', !!tel && /^\s*["']?Paperlogy/.test(tel.btn), tel ? tel.btn.slice(0, 40) : '')
      }
      await ctx.close()
    }
  } catch (e) {
    ok('오류 없이 끝남', false, String(e && e.message).slice(0, 200))
  } finally {
    await b.close()
  }
  console.log(`\nfails=${fails}`)
  process.exit(fails ? 1 : 0)
})()
