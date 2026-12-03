'use client'

import { useState, useTransition } from 'react'
import { setPushLevel } from '@/app/actions/push'
import { haptic } from './ui'

const OPTIONS = [
  { id: 'all', label: '전체 알림 듣기', hint: '단체방·새 모집까지' },
  { id: 'min', label: '최소 알림 듣기', hint: '나를 부른 알림만' },
] as const

/**
 * 알림 단계 고르기: 전체 / 최소.
 * 최소: @언급·1:1 문의·답장·내 지원 결과·서명할 서류·근무 변경·급여 등 나에게 온 알림과 중요한 시스템 알림만
 */
// ✏️ 정기 개선 2026-12-04 01:36: companies — 관리자가 소속된 회사 수 (2곳 이상이면 '회사 n곳 모두 적용' · 알림 단계는 사람마다 하나라 모든 회사에 같이 적용됨)
// 예전: export default function PushLevel({ initial, admin = false }: { initial: 'all' | 'min'; admin?: boolean }) {
export default function PushLevel({ initial, admin = false, companies = 0 }: { initial: 'all' | 'min'; admin?: boolean; companies?: number }) {
  const [level, setLevel] = useState(initial)
  const [msg, setMsg] = useState('')
  const [pending, start] = useTransition()
  // ✏️ 정기 개선 2026-12-04 01:36: 직접 고른 뒤에만 ✓가 톡 (처음 열 때는 가만히)
  const [picked, setPicked] = useState(false)
  const pick = (next: 'all' | 'min') => {
    if (next === level || pending) return
    const prev = level
    setLevel(next)
    setPicked(true) // ✏️ 정기 개선 2026-12-04 01:36
    haptic(8)
    start(async () => {
      const r = await setPushLevel(next)
      if (r.error) {
        setLevel(prev)
        setMsg(r.error)
      } else setMsg(r.ok ?? '')
    })
  }
  return (
    <div className="space-y-2" data-push-level={level}>
      {/* ✏️ 정기 개선 2026-12-04 01:36: 여러 회사 관리자 — 제목 옆에 '회사 n곳 모두 적용' (회사마다 따로 정하는 게 아님을 미리)
          예전: <p className="text-sm font-bold">알림 받는 정도</p> */}
      <p className="flex min-w-0 items-center gap-2 text-sm font-bold">
        <span className="shrink-0">알림 받는 정도</span>
        {admin && companies >= 2 && (
          <span className="badge min-w-0 truncate bg-gray-100 font-semibold text-sub" data-push-scope={companies}>
            회사 {companies}곳 모두 적용
          </span>
        )}
      </p>
      <div className="grid grid-cols-2 gap-1.5" role="radiogroup" aria-label="알림 받는 정도">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            role="radio"
            aria-checked={level === o.id}
            onClick={() => pick(o.id)}
            data-level={o.id}
            className={`rounded-xl px-3 py-2 text-left ring-1 transition active:scale-[0.98] ${level === o.id ? 'bg-brand-50 ring-brand-500' : 'bg-white ring-line'}`}
          >
            {/* ✏️ 정기 개선 2026-12-04 01:36: 고른 쪽 이름 옆에 ✓ (고르면 200ms 톡 · 움직임 줄이기 설정이면 가만히)
                예전: <span className={`block text-sm font-bold ${level === o.id ? 'text-brand-700' : 'text-ink'}`}>{o.label}</span> */}
            <span className={`flex min-w-0 items-center gap-1 text-sm font-bold ${level === o.id ? 'text-brand-700' : 'text-ink'}`}>
              <span className="min-w-0 truncate">{o.label}</span>
              {level === o.id && (
                <span
                  key={level}
                  aria-hidden
                  data-level-check
                  className={`grid size-4 shrink-0 place-items-center rounded-full bg-brand-500 text-[10px] leading-none text-white ${picked ? 'animate-pop [animation-duration:200ms] motion-reduce:animate-none' : ''}`}
                >
                  ✓
                </span>
              )}
            </span>
            <span className="block truncate text-xs text-sub">{o.id === 'all' && admin ? '새 지원자까지 모두' : o.hint}</span>
          </button>
        ))}
      </div>
      {/* 안내가 없을 때는 줄을 차지하지 않게 (내 정보 화면이 길어지지 않게) */}
      <p className="text-xs text-mute empty:hidden" aria-live="polite">
        {msg || (level === 'min' ? (admin ? '단체방 일반 메시지·새 지원자 알림은 오지 않아요' : '단체방 일반 메시지·커뮤니티·새 모집·단체 공지는 오지 않아요') : '')}
      </p>
    </div>
  )
}
