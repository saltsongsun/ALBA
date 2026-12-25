'use client'

// ✏️ 정기 개선 2026-12-24 21:35: 새 파일 — 내 정보 화면 '바로 가기' 칩 (예전: 없음 · 알림·글자 크기·비밀번호가 맨 아래라 한참 내려야 했음)

/**
 * 내 정보 화면 위쪽의 '바로 가기' 칩 줄. 누르면 그 칸으로 부드럽게 내려가고(화면 전체 scroll-behavior: smooth),
 * 다 내려간 뒤에 그 칸 테두리가 짧게 한 번 퍼짐(globals.css [data-target-land]:target · 0.3초 · 움직임 줄이기면 없음).
 *  - 멀리 내려가면 CSS만으로는 도착 전에 반짝임이 끝나서, 스크롤이 멈출 때까지 반짝임을 붙잡아 뒀다가 멈추면 틂
 *  - 같은 칩을 다시 누르면 주소의 #이름이 그대로라 :target 반짝임이 다시 안 돌아서 — 그때는 직접 내려가고 반짝임을 다시 틂
 *  - 접힌 칸(비밀번호 변경 등)이면 펼침 (처음 누를 때는 OpenOnHash가 펼침)
 */
// 스크롤이 멈추면(몇 프레임 그대로) 반짝임을 처음부터 — 안 움직이면(이미 보이는 칸) 바로, 아무리 길어도 2초 안에
function landAfterScroll(el: HTMLElement) {
  el.style.animation = 'none'
  let last = window.scrollY
  let moved = false
  let still = 0
  let n = 0
  const tick = () => {
    const y = window.scrollY
    if (y !== last) {
      moved = true
      still = 0
    } else still++
    last = y
    n++
    if ((moved && still >= 3) || (!moved && n >= 8) || n > 120) {
      void el.offsetWidth
      el.style.animation = ''
      el.style.animationDelay = '0s' // 이미 도착했으니 기다림 없이 (움직임 줄이기면 CSS에서 애니메이션 자체가 없음)
      return
    }
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
}

export default function ProfileJump({ items }: { items: { id: string; label: string; icon: string }[] }) {
  if (items.length < 2) return null
  const go = (e: React.MouseEvent<HTMLAnchorElement>, id: string) => {
    const el = document.getElementById(id)
    if (!el) return
    if (decodeURIComponent(location.hash.slice(1)) !== id) {
      landAfterScroll(el) // 처음 누르면 이동은 브라우저가 하던 대로 (#이름 · 펼침은 OpenOnHash) — 반짝임만 도착 뒤로
      return
    }
    e.preventDefault()
    const d = el.tagName === 'DETAILS' ? (el as HTMLDetailsElement) : el.querySelector('details')
    if (d && !d.open) d.open = true
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'start', behavior: reduce ? 'auto' : 'smooth' })
    landAfterScroll(el)
  }
  return (
    <nav aria-label="바로 가기" className="-mt-1 flex flex-wrap items-center gap-1.5" data-profile-jump>
      <span className="text-xs font-semibold text-mute">바로 가기</span>
      {items.map((it) => (
        <a
          key={it.id}
          href={`#${it.id}`}
          onClick={(e) => go(e, it.id)}
          className="inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-[13px] font-semibold whitespace-nowrap text-sub ring-1 ring-line transition duration-150 select-none hover:bg-bg active:scale-95 motion-reduce:transition-none"
          data-profile-jump-to={it.id}
        >
          <span aria-hidden>{it.icon}</span>
          {it.label}
        </a>
      ))}
    </nav>
  )
}
