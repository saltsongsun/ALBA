// ✏️ 정기 개선 2026-12-31 21:35 새 파일
'use client'

import { useEffect, useState } from 'react'

const KEY = 'doc-text'

/**
 * 서류 화면 '계약서 글자' 가 / 가 — 계약서 본문([data-doc-body])만 크게 (보통 14.5px → 크게 17px · 이 휴대폰에만)
 * - 따로 안 골랐으면 '글자 크게 보기'(내 정보)를 따라감 → 그걸 켰으면 처음부터 크게
 * - 고른 값은 화면이 그려지기 전에 적용 (layout 첫 스크립트) → 다시 열어도 글자가 튀지 않음
 * - 바꾸면 손잡이가 0.2초 미끄러지고 본문이 0.2초 살짝 흐렸다 또렷해짐 (움직임 줄이기면 바로)
 * - 인쇄·PDF는 예전 크기 그대로 (globals.css에서 화면에만)
 */
export default function DocTextSize() {
  const [big, setBig] = useState<boolean | null>(null)
  useEffect(() => {
    const d = document.documentElement
    setBig(d.dataset.docText ? d.dataset.docText === 'lg' : d.dataset.text === 'lg')
  }, [])
  const pick = (next: boolean) => {
    if (next === big) return
    setBig(next)
    const d = document.documentElement
    // '글자 크게 보기'와 같은 쪽을 고르면 따로 저장하지 않음 (나중에 그걸 바꾸면 계약서도 같이 따라감)
    const follow = next === (d.dataset.text === 'lg')
    if (follow) delete d.dataset.docText
    else d.dataset.docText = next ? 'lg' : 'md'
    try {
      if (follow) localStorage.removeItem(KEY)
      else localStorage.setItem(KEY, next ? 'lg' : 'md')
    } catch {}
    const body = document.querySelector<HTMLElement>('[data-doc-body]')
    if (body && typeof body.animate === 'function' && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      body.animate([{ opacity: 0.35 }, { opacity: 1 }], { duration: 200, easing: 'ease-out' })
    }
  }
  const btn = 'tap relative z-[1] grid h-9 w-12 place-items-center rounded-full font-extrabold transition-colors duration-200 motion-reduce:transition-none'
  return (
    <div className="no-print flex items-center justify-end gap-2" data-doc-text-size>
      <span id="doc-text-label" className="text-xs font-semibold text-sub">
        계약서 글자
      </span>
      <div role="group" aria-labelledby="doc-text-label" className="relative flex rounded-full bg-bg p-0.5 ring-1 ring-line">
        <span
          aria-hidden
          className={`absolute inset-y-0.5 left-0.5 w-12 rounded-full bg-white shadow-sm ring-1 ring-line transition-transform duration-200 ease-out motion-reduce:transition-none ${big ? 'translate-x-12' : ''} ${big === null ? 'opacity-0' : ''}`}
          data-doc-text-thumb
        />
        <button type="button" aria-pressed={big === false} onClick={() => pick(false)} className={`${btn} text-[13px] ${big === false ? 'text-ink' : 'text-mute'}`} data-doc-text-pick="md">
          <span aria-hidden>가</span>
          <span className="sr-only">보통 글자</span>
        </button>
        <button type="button" aria-pressed={big === true} onClick={() => pick(true)} className={`${btn} text-[18px] ${big ? 'text-ink' : 'text-mute'}`} data-doc-text-pick="lg">
          <span aria-hidden>가</span>
          <span className="sr-only">큰 글자</span>
        </button>
      </div>
    </div>
  )
}
