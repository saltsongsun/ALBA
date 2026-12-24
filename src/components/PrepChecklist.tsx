'use client'

import { useEffect, useState } from 'react'
import { haptic } from './ui'

/** 준비물·복장을 하나씩 눌러 체크 (이 휴대폰에만 저장, 그날 그 근무 기준). 다 챙기면 '준비 끝!' */
export default function PrepChecklist({ storageKey, items }: { storageKey: string; items: string[] }) {
  const [done, setDone] = useState<string[]>([])
  // ✏️ 정기 개선 2026-12-24 17:35 — 새로 추가: 방금 눌러서 다 챙겼는지 (그때만 '준비 끝!'이 톡 · 화면을 다시 열었을 때는 톡 없이 초록만)
  const [justDone, setJustDone] = useState(false)
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem(storageKey) ?? '[]')
      if (Array.isArray(v)) setDone(v.filter((x) => items.includes(x)))
    } catch {}
  }, [storageKey, items])
  const toggle = (it: string) => {
    // ✏️ 정기 개선 2026-12-24 17:35: 마지막 하나를 체크하면 짧게 두 번 떨림 + justDone (예전: 늘 haptic(8))
    const finishing = !done.includes(it) && done.length + 1 === items.length
    haptic(finishing ? [8, 40, 8] : 8)
    setJustDone(finishing)
    setDone((d) => {
      const next = d.includes(it) ? d.filter((x) => x !== it) : [...d, it]
      try {
        localStorage.setItem(storageKey, JSON.stringify(next))
      } catch {}
      return next
    })
  }
  const all = done.length === items.length
  return (
    // ✏️ 정기 개선 2026-12-24 17:35: 다 챙기면 칸이 연한 초록으로 0.2초 바뀜 (data-prep-all) — 예전: className="mt-2 rounded-xl bg-bg px-3 py-2.5" (늘 회색)
    <div className={`mt-2 rounded-xl px-3 py-2.5 transition-colors duration-200 motion-reduce:transition-none ${all ? 'bg-emerald-50' : 'bg-bg'}`} data-prep-checklist data-prep-all={all ? '' : undefined}>
      <div className="mb-1.5 flex items-center justify-between gap-2 text-xs font-semibold">
        {/* ✏️ 정기 개선 2026-12-24 17:35: 방금 다 챙겼으면 '✅ 준비 끝!'이 0.25초 톡 (움직임 줄이기면 없음) — 예전: <span className={all ? 'text-emerald-700' : 'text-sub'}>…</span> (글자만 바뀜) */}
        <span
          key={all ? 'all' : 'some'}
          className={`${all ? 'text-emerald-700' : 'text-sub'} ${all && justDone ? 'inline-block animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
          data-prep-done-pop={all && justDone ? '' : undefined}
        >
          {all ? '✅ 준비 끝!' : '🎒 챙길 것 체크'}
        </span>
        <span className="tabular-nums text-mute" data-prep-count>
          {done.length}/{items.length}
        </span>
      </div>
      <div className="mb-2 h-1 overflow-hidden rounded-full bg-line/60" aria-hidden>
        <div className="h-full rounded-full bg-emerald-500 transition-[width] duration-300" style={{ width: `${(done.length / items.length) * 100}%` }} />
      </div>
      <ul className="flex flex-wrap gap-1.5">
        {items.map((it) => {
          const on = done.includes(it)
          return (
            <li key={it}>
              <button
                type="button"
                aria-pressed={on}
                onClick={() => toggle(it)}
                className={`rounded-full px-3 py-1.5 text-sm font-semibold ring-1 transition active:scale-95 ${on ? 'bg-emerald-50 text-emerald-700 ring-emerald-200' : 'bg-white text-sub ring-line'}`}
              >
                <span key={String(on)} className={on ? 'inline-block animate-pop' : 'inline-block'}>
                  {on ? '✓' : '○'}
                </span>{' '}
                {it}
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
