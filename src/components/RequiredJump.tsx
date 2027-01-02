'use client'
// ✏️ 정기 개선 2027-01-02 20:35 — 새 부품
// 공고 만들기·고치기: '공고 등록'을 눌렀는데 빈 필수 칸(또는 잘못된 숫자)이 접힌 칸 안에 있으면
// 브라우저가 그 칸을 찾지 못해 아무 안내 없이 끝나던 문제를 고쳐요.
// → 그 칸을 펼치고, 그 칸으로 데려가 커서를 두고, 버튼 위에 '빈 필수 칸 n개 · 공고 제목 ›' 한 줄.
// 칸을 채우면 줄이 바로 줄어들거나 사라져요. 검사 규칙·서버·저장 방식은 그대로예요.

import { useEffect, useRef, useState, type RefObject } from 'react'

type Ctl = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement
type Info = { n: number; label: string; reason: string; missing: boolean; pass: number }

const isCtl = (el: Element): el is Ctl =>
  el instanceof HTMLInputElement || el instanceof HTMLSelectElement || el instanceof HTMLTextAreaElement

/** 지금 검사에 걸리는 칸 (화면 순서대로) */
function invalidOf(form: HTMLFormElement): Ctl[] {
  return Array.from(form.elements).filter(
    (el): el is Ctl => isCtl(el) && !!el.name && !el.disabled && el.willValidate && !el.validity.valid,
  )
}

/** 칸 이름: 위쪽에서 가장 가까운 칸 제목(label.label) · 없으면 안내 글 */
function labelOf(el: Ctl, form: HTMLFormElement): string {
  for (let p = el.parentElement; p && p !== form; p = p.parentElement) {
    const l = p.querySelector(':scope > label.label')
    const t = l?.textContent?.replace(/\s*\*\s*$/, '').trim()
    if (t) return t
  }
  return el.getAttribute('aria-label') || ('placeholder' in el && el.placeholder) || '입력 칸'
}

/** 빈 칸이 아니면 무엇이 틀렸는지 짧게 (예: 1,000 단위로 · 50 이상) */
function reasonOf(el: Ctl): string {
  const v = el.validity
  if (v.valueMissing) return ''
  const num = (s: string) => (Number.isFinite(Number(s)) ? Number(s).toLocaleString('ko-KR') : s)
  if (v.stepMismatch && el instanceof HTMLInputElement) return `${num(el.step)} 단위로`
  if (v.rangeUnderflow && el instanceof HTMLInputElement) return `${num(el.min)} 이상`
  if (v.rangeOverflow && el instanceof HTMLInputElement) return `${num(el.max)} 이하`
  return '다시 확인'
}

export default function RequiredJump({ formRef }: { formRef: RefObject<HTMLFormElement | null> }) {
  const [info, setInfo] = useState<Info | null>(null)
  const busy = useRef(false) // 이 부품이 스스로 reportValidity를 부를 때 생기는 invalid는 무시
  const pass = useRef(0)

  const summarize = (form: HTMLFormElement, list: Ctl[], bump: boolean): Info | null => {
    if (!list.length) return null
    if (bump) pass.current += 1
    return {
      n: list.length,
      label: labelOf(list[0], form),
      reason: reasonOf(list[0]),
      missing: list.every((el) => el.validity.valueMissing),
      pass: pass.current,
    }
  }

  // 그 칸으로: 접혀 있으면 펼치고 → 가운데로 → 커서 → 주황 테두리 한 번 → 브라우저 안내 말풍선
  // (막 펼친 칸은 한 화면 그려질 때까지 커서를 둘 수 없어서, 될 때까지 0.04초마다 잠깐 다시 해 봄 · 최대 0.4초)
  const jump = (el: Ctl, tries = 10) => {
    const d = el.closest('details')
    if (d && !d.open) d.open = true
    el.focus({ preventScroll: true })
    if (document.activeElement !== el) {
      if (tries > 0) window.setTimeout(() => jump(el, tries - 1), 40)
      return
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'instant' : 'smooth' })
    if (!reduce) {
      el.animate?.(
        [{ boxShadow: '0 0 0 0 rgb(245 158 11 / 0.5)' }, { boxShadow: '0 0 0 5px rgb(245 158 11 / 0.35)' }, { boxShadow: '0 0 0 0 rgb(245 158 11 / 0)' }],
        { duration: 300, easing: 'ease-out' },
      )
    }
    // 펼침(0.28초)·스크롤이 끝난 뒤 말풍선 (그사이 다른 칸으로 옮겼으면 안 띄움)
    window.setTimeout(() => {
      if (document.activeElement !== el || el.validity.valid) return
      busy.current = true
      try {
        el.reportValidity()
      } finally {
        busy.current = false
      }
    }, reduce ? 0 : 320)
  }

  useEffect(() => {
    const form = formRef.current
    if (!form) return
    let queued = false
    const onInvalid = () => {
      if (busy.current || queued) return
      queued = true
      // 한 번 누를 때 invalid가 칸마다 잇달아 옴 → 다 온 뒤 한 번만 (기존 onInvalidCapture가 접힌 칸을 연 다음)
      window.setTimeout(() => {
        queued = false
        const list = invalidOf(form)
        if (!list.length) return
        form.setAttribute('data-need-tried', '')
        setInfo(summarize(form, list, true))
        // 브라우저가 첫 칸을 찾아갔으면 그대로 두고, 못 찾아갔을 때만 (접힌 칸 안이라 '아무 반응 없음'이던 경우)
        if (document.activeElement !== list[0]) jump(list[0])
      }, 0)
    }
    const onEdit = () => {
      if (!form.hasAttribute('data-need-tried')) return
      const list = invalidOf(form)
      if (!list.length) form.removeAttribute('data-need-tried')
      setInfo(summarize(form, list, false))
    }
    const onSubmit = () => {
      form.removeAttribute('data-need-tried')
      setInfo(null)
    }
    form.addEventListener('invalid', onInvalid, true)
    form.addEventListener('input', onEdit, true)
    form.addEventListener('change', onEdit, true)
    form.addEventListener('submit', onSubmit)
    return () => {
      form.removeEventListener('invalid', onInvalid, true)
      form.removeEventListener('input', onEdit, true)
      form.removeEventListener('change', onEdit, true)
      form.removeEventListener('submit', onSubmit)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formRef])

  return (
    <div aria-live="polite" data-required-jump-wrap>
      {info && (
        <button
          key={info.pass}
          type="button"
          onClick={() => {
            const form = formRef.current
            const first = form && invalidOf(form)[0]
            if (first) jump(first)
            else setInfo(null)
          }}
          className="mt-2 flex w-full min-w-0 animate-[pop_0.2s_var(--ease-spring)_both] items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-2 text-left text-sm text-amber-800 ring-1 ring-amber-200 transition-transform duration-150 active:scale-[0.98] motion-reduce:animate-none"
          data-required-jump
        >
          <span aria-hidden>⚠</span>
          <span className="shrink-0 font-bold" data-required-jump-count>
            {info.missing ? '빈 필수 칸' : '확인할 칸'} {info.n}개
          </span>
          <span className="min-w-0 truncate" data-required-jump-first>
            · {info.label}
            {info.reason && ` · ${info.reason}`}
          </span>
          {info.n > 1 && <span className="shrink-0 text-amber-700">외 {info.n - 1}</span>}
          <span className="ml-auto shrink-0 pl-1 font-bold" aria-hidden>
            ›
          </span>
          <span className="sr-only">· 눌러서 그 칸으로 가기</span>
        </button>
      )}
    </div>
  )
}
