'use client'

import { useEffect } from 'react'

/**
 * 주소의 #이름 칸으로 내려가 테두리로 표시 (data-hash-focus).
 * 앱 안에서 화면을 옮기면 브라우저가 #이름으로 내려 주지 않고 :target도 걸리지 않아 직접 함.
 * prefix: 이 화면에서 다루는 이름 머리말 (예: 'app-' → 지원자 카드). 안 보이는 칸(넓은 화면에서 숨긴 휴대폰용 카드)은 건너뜀
 */
// ✏️ 정기 개선 2026-12-14 14:35: block — 내려갈 때 칸을 어디에 둘지 (기본 'center' = 예전 그대로 · 출퇴근 탭 사람 카드처럼 긴 칸은 'start'로 머리부터 보이게)
//   예전: export default function HashFocus({ prefix }: { prefix: string }) { (늘 가운데)
// ✏️ 정기 개선 2026-12-17 02:35: loadOnly — 다른 화면에서 #이름으로 들어올 때만 내려감 (같은 화면 안 #이름 링크는 브라우저가 하던 대로 둠 · 예: 공고 #apply)
//   기본값 false = 예전 그대로. 예전: export default function HashFocus({ prefix, block = 'center' }: { prefix: string; block?: 'center' | 'start' }) {
export default function HashFocus({ prefix, block = 'center', loadOnly = false }: { prefix: string; block?: 'center' | 'start'; loadOnly?: boolean }) {
  useEffect(() => {
    let later: ReturnType<typeof setTimeout> | undefined // ✏️ 정기 개선 2026-12-05 17:36: 펼친 뒤 내려가기 (아래)
    // ✏️ 정기 개선 2026-12-10 00:35: 펼칠 때 그리는 접힌 묶음(LazyDetails · 예: 지원자 탭의 접힌 '확정') 안의 칸이면 아직 화면에 없음
    //   → data-hash-ids로 그 묶음을 찾아 펼치고, 그려지면(0.05초마다 · 최대 1초) 다시 찾음. 예전: 칸이 없으면 그냥 끝(안 내려감)
    let tries = 0
    let lazyOpened = false
    let selfOpen = false // ✏️ 정기 개선 2026-12-14 10:35: 이 화면 안에서 #이름 링크를 눌렀을 때만(hashchange) 찾는 칸 자신(details)도 펼침 — 처음 열 때는 예전처럼 화면이 정함 (예: ?skip=이 이상하면 안 펼침)
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1))
      if (!id.startsWith(prefix)) return
      document.querySelectorAll('[data-hash-focus]').forEach((e) => e.removeAttribute('data-hash-focus'))
      const el = document.getElementById(id)
      if (!el) {
        // ✏️ 정기 개선 2026-12-10 00:35 (위 설명)
        const holder = [...document.querySelectorAll<HTMLDetailsElement>('details[data-hash-ids]')].find((d) => d.dataset.hashIds!.split(' ').includes(id))
        if (holder && tries < 20) {
          if (!holder.open) {
            holder.open = true
            lazyOpened = true
          }
          tries++
          later = setTimeout(go, 50)
        }
        return
      }
      // ✏️ 정기 개선 2026-12-05 17:36: 접힌 묶음(details) 안의 칸이면 먼저 펼침 (예: 대금 지급의 접힌 달) — 예전: 접혀 있으면 안 보이는 칸으로 보고 건너뜀
      let opened = lazyOpened // ✏️ 정기 개선 2026-12-10 00:35: 방금 펼쳐 그린 묶음이면 높이가 다 늘어난 뒤 내려감 — 예전: false
      // ✏️ 정기 개선 2026-12-14 10:35: 화면 안에서 링크를 눌러 왔고 찾는 칸이 접힌 칸(details) 자신이면 그것도 펼침 (예: 공고의 인원 줄 → '근무 가능한 날 바꾸기' #change-dates) — 예전: let up = el?.parentElement (감싼 칸만 펼침)
      for (let up: HTMLElement | null = selfOpen ? el : el?.parentElement; up; up = up.parentElement)
        if (up instanceof HTMLDetailsElement && !up.open) {
          up.open = true
          opened = true
        }
      if (!el || el.offsetParent === null) return
      el.setAttribute('data-hash-focus', '')
      // 방금 펼쳤으면 높이가 늘어나는 0.28초(globals.css details-content)가 끝난 뒤에 내려감 — 바로 하면 아직 낮은 칸이라 안 내려감 (움직임 줄이기면 거의 바로 끝남)
      // ✏️ 정기 개선 2026-12-14 14:35: block: 'center' → block (기본값이 'center'라 예전 화면은 그대로)
      if (opened) later = setTimeout(() => el.scrollIntoView({ block, behavior: 'instant' }), 320)
      else el.scrollIntoView({ block, behavior: 'instant' })
    }
    // ✏️ 정기 개선 2026-12-10 00:35: 새로 찾을 때마다 다시 세기 (예전: go를 바로 씀)
    const start = () => {
      clearTimeout(later)
      tries = 0
      lazyOpened = false
      go()
    }
    // ✏️ 정기 개선 2026-12-14 10:35: 화면 안 링크로 #이름이 바뀌면 칸 자신도 펼치도록 표시하고 찾음 (예전: hashchange → start 그대로)
    const onHash = () => {
      selfOpen = true
      start()
    }
    // 화면 전환·다른 스크롤 맞춤이 끝난 뒤에 (바로 하면 다시 위로 올라감)
    const t = setTimeout(start, 150)
    if (!loadOnly) window.addEventListener('hashchange', onHash) // ✏️ 정기 개선 2026-12-17 02:35: loadOnly면 안 들음 — 예전: window.addEventListener('hashchange', onHash)
    return () => {
      clearTimeout(t)
      clearTimeout(later) // ✏️ 정기 개선 2026-12-05 17:36
      window.removeEventListener('hashchange', onHash)
    }
  }, [prefix, block, loadOnly]) // ✏️ 정기 개선 2026-12-14 14:35: block 더함 (예전: [prefix]) · ✏️ 2026-12-17 02:35: loadOnly 더함
  return null
}
