// ✏️ 정기 개선 2026-12-31 10:35 새 파일
'use client'

import { useEffect, useRef } from 'react'

/**
 * 가입 폼: 휴대폰 키보드 '다음'(Enter) 키로 다음 칸으로 넘어가기 (폼 안에 하나만 두면 됨)
 * - 뒤에 칸이 더 있는 글 칸은 enterkeyhint="next" → 키보드 오른쪽 아래가 '다음'으로 보임
 * - Enter를 누르면 폼을 보내지 않고, 다음에 보이는 칸(글·번호·선택)으로 옮기고 테두리가 한 번 퍼짐 (0.3초 · 움직임 줄이기면 없음)
 * - 마지막 칸의 Enter는 예전처럼 보내기 (막지 않음) · 한글 조합 중 Enter는 건드리지 않음 (글자가 다른 칸으로 새지 않게)
 * - 숨은 칸·접힌 칸·꺼진 칸·체크·파일·자동 막이 칸(tabIndex -1)은 건너뜀
 * 서버·검사 규칙은 그대로, 화면 동작만.
 */
const SKIP = new Set(['hidden', 'checkbox', 'radio', 'file', 'submit', 'button', 'reset', 'range', 'color', 'image'])
type Field = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const isTextInput = (el: EventTarget | null): el is HTMLInputElement => el instanceof HTMLInputElement && !SKIP.has(el.type)

function fieldsOf(form: HTMLFormElement): Field[] {
  return Array.from(form.querySelectorAll<Field>('input, select, textarea')).filter((el) => {
    if (el.disabled || el.tabIndex < 0) return false
    if (el instanceof HTMLInputElement && (SKIP.has(el.type) || el.readOnly)) return false
    if (el.closest('[aria-hidden="true"], [inert]')) return false
    return el.getClientRects().length > 0
  })
}

/** 뒤에 칸이 있으면 '다음' 표시 (다른 코드가 정해 둔 enterkeyhint는 그대로) */
function markHint(el: HTMLInputElement, hasNext: boolean) {
  if (el.hasAttribute('enterkeyhint') && el.dataset.enterNext === undefined) return
  if (hasNext) {
    el.setAttribute('enterkeyhint', 'next')
    el.dataset.enterNext = ''
  } else if (el.dataset.enterNext !== undefined) {
    el.removeAttribute('enterkeyhint')
    delete el.dataset.enterNext
  }
}

export default function EnterNext() {
  const ref = useRef<HTMLSpanElement>(null)
  useEffect(() => {
    const form = ref.current?.closest('form')
    if (!form) return
    const markAll = () => {
      const list = fieldsOf(form)
      list.forEach((el, i) => isTextInput(el) && markHint(el, i < list.length - 1))
    }
    markAll()
    // 칸에 들어갈 때마다 다시 (접힌 칸이 열리거나 닫혀 마지막 칸이 바뀌어도 맞게)
    const onFocus = (e: FocusEvent) => {
      if (!isTextInput(e.target)) return
      const list = fieldsOf(form)
      const i = list.indexOf(e.target)
      if (i >= 0) markHint(e.target, i < list.length - 1)
    }
    let timer: ReturnType<typeof setTimeout> | undefined
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Enter' || e.isComposing || e.keyCode === 229 || e.shiftKey || e.altKey || e.ctrlKey || e.metaKey || e.defaultPrevented) return
      const el = e.target
      if (!isTextInput(el)) return
      const list = fieldsOf(form)
      const i = list.indexOf(el)
      if (i < 0 || i === list.length - 1) return // 마지막 칸 → 예전처럼 보내기
      e.preventDefault()
      const nx = list[i + 1]
      nx.focus()
      // 옮겨 간 칸 테두리 한 번 (0.3초) · 움직임 줄이기면 표시만 (data-enter-land는 확인용)
      form.querySelectorAll<HTMLElement>('[data-enter-land]').forEach((x) => {
        x.removeAttribute('data-enter-land')
        x.style.animation = ''
      })
      nx.setAttribute('data-enter-land', '')
      if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
        nx.style.animation = 'none'
        void nx.offsetWidth
        nx.style.animation = 'flash-ring 0.3s ease-out 1'
      }
      clearTimeout(timer)
      timer = setTimeout(() => {
        nx.removeAttribute('data-enter-land')
        nx.style.animation = ''
      }, 400)
    }
    form.addEventListener('focusin', onFocus)
    form.addEventListener('keydown', onKey)
    return () => {
      clearTimeout(timer)
      form.removeEventListener('focusin', onFocus)
      form.removeEventListener('keydown', onKey)
    }
  }, [])
  return <span ref={ref} hidden data-enter-next-form />
}
