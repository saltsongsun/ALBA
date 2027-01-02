'use client'

// ✏️ 정기 개선 2027-01-02 09:35 — 새 파일 (예전 코드 없음)
// 관리자 단체방 '📋 공고 내용으로 공지 쓰기': 이 공고에 적힌 시간·집결·복장·준비물·현장 담당(빈 칸은 빼고)을 입력칸에 넣고
// '📌 공지로 고정'도 켜 줌 — 고쳐서 보내거나 고정을 끌 수 있음 (보내기는 관리자가 직접 · 서버·보내기 규칙은 그대로)
//   · variant 'empty': 대화가 없는 방의 빈 안내 카드 안 버튼 + 넣을 항목 한 줄
//   · variant 'slot': 대화는 있는데 고정된 공지가 없을 때 고정 공지 자리에 한 줄
//   · 이미 들어 있으면 다시 붙이지 않음 (입력칸에 글이 있으면 그 아래에 줄만 이어 붙임)
//   · 누르면 '✓ 넣었어요 · 고정도 켰어요' 0.25초 톡 · 입력칸 반짝 (움직임 줄이기면 움직임 없음)
import { useRef, useState } from 'react'

export default function RoomFactsFill({ text, lines, items, variant }: { text: string; lines: string; items: string; variant: 'empty' | 'slot' }) {
  const ref = useRef<HTMLButtonElement>(null)
  // null: 아직 안 누름 · 'pin': 넣고 고정도 켬 · 'in': 넣음 (고정은 이미 켜져 있었음)
  const [done, setDone] = useState<null | 'pin' | 'in'>(null)
  const fill = () => {
    const el = document.querySelector<HTMLTextAreaElement>('[data-vv="end"] textarea[name="body"]')
    if (!el) return
    const cur = el.value.trim()
    if (!cur.includes(lines)) el.value = cur ? `${cur}\n${lines}` : text
    // 입력칸 높이·보내기 버튼 색이 따라오게 (ChatComposer의 onInput)
    el.dispatchEvent(new Event('input', { bubbles: true }))
    const pin = el.form?.querySelector<HTMLInputElement>('input[name="pin"]')
    let turned = false
    if (pin && !pin.checked) {
      pin.checked = true
      pin.dispatchEvent(new Event('change', { bubbles: true }))
      turned = true
    }
    el.focus()
    el.setSelectionRange(el.value.length, el.value.length)
    // 채워졌다는 표시 (다른 화면의 '불러오기'와 같은 반짝 · 움직임 줄이기면 없음)
    const box = el.parentElement
    if (box) {
      box.removeAttribute('data-filled')
      void box.offsetWidth
      box.setAttribute('data-filled', '')
    }
    setDone(turned ? 'pin' : 'in')
  }
  const doneText = done === 'pin' ? '✓ 넣었어요 · 고정도 켰어요' : '✓ 넣었어요'

  if (variant === 'slot')
    return (
      <div className="flex items-center gap-2 rounded-2xl bg-white px-4 py-2.5 ring-1 ring-line" data-room-fill="slot">
        <p className="min-w-0 flex-1 truncate text-sm text-sub">📌 고정된 공지가 없어요</p>
        {done ? (
          <span key={done} className="shrink-0 animate-pop text-[13px] font-semibold whitespace-nowrap text-brand-700" data-room-fill-done>
            {doneText}
          </span>
        ) : (
          <button ref={ref} type="button" onClick={fill} className="chip h-8 shrink-0 px-3 text-xs" title={`공고에 적힌 ${items}`} data-room-fill-go>
            📋 공고 내용 넣기
          </button>
        )}
      </div>
    )

  return (
    <div className="mt-3 flex flex-col items-center gap-1" data-room-fill="empty">
      <button
        ref={ref}
        type="button"
        onClick={fill}
        className="inline-flex h-10 items-center gap-1.5 rounded-full bg-brand-50 px-4 text-sm font-bold text-brand-700 ring-1 ring-brand-100 transition duration-150 active:scale-95"
        data-room-fill-go
      >
        📋 공고 내용으로 공지 쓰기
      </button>
      {done ? (
        <span key={done} className="animate-pop text-xs font-semibold text-brand-700" data-room-fill-done>
          {doneText}
        </span>
      ) : (
        <span className="text-xs text-mute">{items} · 공고에 적힌 것만</span>
      )}
    </div>
  )
}
