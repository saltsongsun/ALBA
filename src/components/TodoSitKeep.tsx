'use client'

// ✏️ 정기 개선 2027-01-02 15:35 (새 파일): 관리자 홈 '확인할 일' — 보던 상황 칸을 '뒤로' 왔을 때 다시 펼침
//   예전: 칸 안 줄을 눌러 다른 화면에 갔다가 '뒤로' 오면 늘 처음 정한 칸(가장 급한 상황)이 펼쳐져서, 보던 칸을 매번 다시 눌러야 했음
//   이제: 줄을 누르는 순간 그 방문 기록 칸(history.state)에 '어느 상황 · 어느 줄'만 적어 둠 → 돌아오면 그 칸을 펼치고 누른 줄에 테두리 한 번 (0.3초 · 움직임 줄이기면 없음)
//   칸을 직접 펼쳐도 그 칸을 적어 둠 (아래 메뉴로 갔다 '뒤로' 와도 보던 칸)
//   새로 고침·주소창으로 연 화면은 기록을 지우고 예전처럼 가장 급한 칸
//   메뉴·주소로 새로 들어오면 기록이 없어서 예전처럼 가장 급한 칸 · 저장소·서버·회사 자료 없음 (상황 이름·줄 키만)
//   전화·문자 링크는 화면을 떠나지 않아서 적지 않음 · 그 칸이 이제 비었으면(할 일 끝) 예전 그대로
import { useEffect } from 'react'

const MARK = 'todoSit'
// 이 문서에서 몇 번째로 붙었는지 — 첫 번째이면서 주소창·새로 고침으로 바로 연 화면이면 '새로 들어옴'으로 봄
let mounts = 0
function freshLoad(): boolean {
  try {
    const nav = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined
    if (!nav || (nav.type !== 'navigate' && nav.type !== 'reload')) return false
    const u = new URL(nav.name)
    return u.pathname === location.pathname && u.search === location.search
  } catch {
    return false
  }
}

export default function TodoSitKeep() {
  useEffect(() => {
    const box = document.querySelector<HTMLElement>('[data-todo-sits]')
    if (!box) return
    let saved: { sit?: unknown; row?: unknown } | undefined
    const fresh = mounts++ === 0 && freshLoad()
    try {
      saved = history.state?.[MARK]
      if (fresh && saved) {
        // 새로 고침·주소로 연 화면: 예전처럼 가장 급한 칸 · 남은 기록은 지움
        const { [MARK]: _drop, ...rest } = history.state ?? {}
        history.replaceState(rest, '')
        saved = undefined
      }
    } catch {
      saved = undefined
    }
    const sit = typeof saved?.sit === 'string' ? saved.sit : ''
    let timer = 0
    if (sit) {
      const d = Array.from(box.querySelectorAll<HTMLDetailsElement>('details[data-todo-sit]')).find((x) => x.dataset.todoSit === sit)
      if (d) {
        if (!d.open) d.open = true // 같은 name 묶음이라 다른 칸은 저절로 닫힘
        box.setAttribute('data-todo-sit-kept', sit)
        const row = typeof saved?.row === 'string' ? saved.row : ''
        const li = row ? Array.from(d.querySelectorAll<HTMLElement>('[data-todo]')).find((x) => x.dataset.todo === row) : undefined
        const link = li?.querySelector<HTMLElement>('a')
        if (link) {
          link.setAttribute('data-filled', '')
          link.setAttribute('data-todo-back', '')
          timer = window.setTimeout(() => link.removeAttribute('data-filled'), 700)
        }
      }
    }
    const onClick = (e: MouseEvent) => {
      const a = (e.target as Element | null)?.closest?.('a[href]')
      if (!a || !box.contains(a)) return
      const href = a.getAttribute('href') ?? ''
      if (/^(tel|sms|mailto):/i.test(href)) return
      const d = a.closest<HTMLDetailsElement>('details[data-todo-sit]')
      const key = d?.dataset.todoSit
      if (!key) return
      const row = a.closest<HTMLElement>('[data-todo]')?.dataset.todo
      try {
        history.replaceState({ ...(history.state ?? {}), [MARK]: { sit: key, row: row ?? null } }, '')
      } catch {
        /* 기록 못 남기면 예전처럼 */
      }
    }
    // 칸을 직접 펼쳐도 '보던 칸'으로 적어 둠 (줄 키는 비움) → 아래 메뉴로 다른 화면에 갔다 '뒤로' 와도 그 칸 · 새로 고침해도 반짝임은 다시 안 남
    //   toggle은 위로 안 올라와서 capture로 받음 · 닫힌 칸(open=false)은 적지 않음
    const onToggle = (e: Event) => {
      const d = e.target as HTMLDetailsElement | null
      if (!d || d.tagName !== 'DETAILS' || !d.open || !box.contains(d)) return
      const key = d.dataset.todoSit
      if (!key) return
      try {
        const cur = history.state?.[MARK]
        if (cur?.sit === key && cur?.row == null) return
        history.replaceState({ ...(history.state ?? {}), [MARK]: { sit: key, row: null } }, '')
      } catch {
        /* 기록 못 남기면 예전처럼 */
      }
    }
    box.addEventListener('click', onClick, true)
    box.addEventListener('toggle', onToggle, true)
    return () => {
      box.removeEventListener('click', onClick, true)
      box.removeEventListener('toggle', onToggle, true)
      window.clearTimeout(timer)
    }
  }, [])
  return null
}
