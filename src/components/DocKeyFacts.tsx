'use client'

import Link from 'next/link'
import { useRef } from 'react'
import type { DocKeyFact } from '@/lib/docs'

/**
 * ✏️ 정기 개선 2026-12-09 08:35: 서명할 서류 맨 위 '서명 전에 확인해요' 카드 — 새로 추가
 * 긴 계약서를 휴대폰으로 끝까지 읽지 않아도 기간·시간·임금·지급일을 먼저 보고, 줄을 누르면 본문의 그 줄로 내려가 노랗게 한 번 (어디에 적혀 있는지 바로)
 * 값은 본문에 채워 넣은 값 그대로 · 여러 날 공고에서 내 근무 날만 골랐으면 기간 아래 '내 근무 날'
 * 카드는 열 때 살짝 올라옴 (0.25초) · 본문 줄은 내려간 뒤 노란 바탕이 한 번 (움직임 줄이기면 바로 이동 · 노란 바탕만 잠깐)
 */
export default function DocKeyFacts({ facts, myDays, inquiryHref }: { facts: DocKeyFact[]; myDays: string | null; inquiryHref: string }) {
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const last = useRef<HTMLElement | null>(null)
  const go = (f: DocKeyFact) => {
    const root = document.querySelector('[data-doc-body]')
    if (!root) return
    const els = [...root.querySelectorAll<HTMLElement>('p, li, h1, h2')]
    const el = els.find((e) => (e.textContent ?? '').trim() === f.line) ?? els.find((e) => (e.textContent ?? '').includes(f.value))
    if (!el) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollIntoView({ block: 'center', behavior: reduce ? 'auto' : 'smooth' })
    if (timer.current) clearTimeout(timer.current)
    last.current?.removeAttribute('data-fact-hit')
    void el.offsetWidth
    el.setAttribute('data-fact-hit', f.key)
    last.current = el
    timer.current = setTimeout(() => el.removeAttribute('data-fact-hit'), 1700)
  }
  return (
    <section
      className="card no-print animate-rise space-y-2 px-4 py-3 [animation-duration:250ms] motion-reduce:animate-none"
      data-doc-facts
      aria-label="서명 전에 확인할 내용"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-bold">서명 전에 확인해요</h2>
        <span className="shrink-0 text-xs text-mute">누르면 본문에서 보여요</span>
      </div>
      <ul className="divide-y divide-line">
        {facts.map((f) => (
          <li key={f.key}>
            <button
              type="button"
              onClick={() => go(f)}
              className="flex w-full items-start gap-3 rounded-lg py-2 text-left transition-colors duration-150 active:bg-black/[0.04]"
              data-doc-fact={f.key}
              aria-label={`${f.label} ${f.value} · 본문에서 보기`}
            >
              <span className="w-11 shrink-0 pt-px text-xs font-semibold text-sub">{f.label}</span>
              <span className="min-w-0 flex-1 text-sm break-keep">
                <span className="font-semibold text-ink">{f.value}</span>
                {f.key === '근무기간' && myDays && (
                  <span className="mt-0.5 block text-xs font-semibold text-brand-700" data-doc-fact-mydays>
                    내 근무 날 {myDays}
                  </span>
                )}
              </span>
              <span aria-hidden className="shrink-0 pt-px text-xs text-mute">
                ↓
              </span>
            </button>
          </li>
        ))}
      </ul>
      <p className="text-xs break-keep text-sub">
        다르면 서명하지 말고{' '}
        <Link href={inquiryHref} className="font-semibold whitespace-nowrap text-brand-700 underline" data-doc-facts-ask>
          담당자에게 문의 →
        </Link>
      </p>
    </section>
  )
}
