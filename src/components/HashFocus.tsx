'use client'

import { useEffect } from 'react'

/**
 * 주소의 #이름 칸으로 내려가 테두리로 표시 (data-hash-focus).
 * 앱 안에서 화면을 옮기면 브라우저가 #이름으로 내려 주지 않고 :target도 걸리지 않아 직접 함.
 * prefix: 이 화면에서 다루는 이름 머리말 (예: 'app-' → 지원자 카드). 안 보이는 칸(넓은 화면에서 숨긴 휴대폰용 카드)은 건너뜀
 */
export default function HashFocus({ prefix }: { prefix: string }) {
  useEffect(() => {
    let later: ReturnType<typeof setTimeout> | undefined // ✏️ 정기 개선 2026-12-05 17:36: 펼친 뒤 내려가기 (아래)
    const go = () => {
      const id = decodeURIComponent(location.hash.slice(1))
      if (!id.startsWith(prefix)) return
      document.querySelectorAll('[data-hash-focus]').forEach((e) => e.removeAttribute('data-hash-focus'))
      const el = document.getElementById(id)
      // ✏️ 정기 개선 2026-12-05 17:36: 접힌 묶음(details) 안의 칸이면 먼저 펼침 (예: 대금 지급의 접힌 달) — 예전: 접혀 있으면 안 보이는 칸으로 보고 건너뜀
      let opened = false
      for (let up = el?.parentElement; up; up = up.parentElement)
        if (up instanceof HTMLDetailsElement && !up.open) {
          up.open = true
          opened = true
        }
      if (!el || el.offsetParent === null) return
      el.setAttribute('data-hash-focus', '')
      // 방금 펼쳤으면 높이가 늘어나는 0.28초(globals.css details-content)가 끝난 뒤에 내려감 — 바로 하면 아직 낮은 칸이라 안 내려감 (움직임 줄이기면 거의 바로 끝남)
      if (opened) later = setTimeout(() => el.scrollIntoView({ block: 'center', behavior: 'instant' }), 320)
      else el.scrollIntoView({ block: 'center', behavior: 'instant' })
    }
    // 화면 전환·다른 스크롤 맞춤이 끝난 뒤에 (바로 하면 다시 위로 올라감)
    const t = setTimeout(go, 150)
    window.addEventListener('hashchange', go)
    return () => {
      clearTimeout(t)
      clearTimeout(later) // ✏️ 정기 개선 2026-12-05 17:36
      window.removeEventListener('hashchange', go)
    }
  }, [prefix])
  return null
}
