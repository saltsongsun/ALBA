'use client'

/**
 * ✏️ 정기 개선 2026-12-29 14:35 (새로 만든 파일 · 예전: 없음)
 * '내 근무' 오늘 근무 카드의 '시작까지 1시간 20분' 작은 칩 — 아직 근무를 시작하지 않은 오늘 근무가 3시간 안에 시작하면
 * - 시간 줄(10:00 ~ 18:00)만 보고 '몇 분 남았지?' 셈하지 않아도 되게 (휴대폰으로 이동 중에 한눈에)
 * - 30초마다 다시 셈 · 시작 시각이 되면 사라짐 (늦었을 때 안내는 원래 있던 줄 그대로)
 * - 15분 안이면 주황 + 작은 점 (퍼지는 고리) · 주황으로 바뀔 때 한 번 더 톡
 * - 나타날 때 0.25초 톡 · 움직임 줄이기면 톡·고리 없이 글자만
 * - 화면이 먼저 그려진 시각(서버)과 휴대폰 시각이 1분쯤 달라도 글자만 바뀜 (칸 모양은 그대로)
 * - 카드에 이미 있는 그 공고의 오늘 시작 시각만 씀 (새로 읽는 자료 없음)
 */
import { useEffect, useState } from 'react'
import Icon from '@/components/Icon'

const left = (min: number) => {
  const h = Math.floor(min / 60)
  const m = min % 60
  if (h && m) return `${h}시간 ${m}분`
  if (h) return `${h}시간`
  return `${m}분`
}

export default function StartIn({ startAt, initialMin }: { startAt: string; initialMin: number }) {
  const [min, setMin] = useState(initialMin)
  useEffect(() => {
    const t0 = Date.parse(startAt)
    const tick = () => setMin(Math.ceil((t0 - Date.now()) / 60_000))
    tick()
    const id = setInterval(tick, 30_000)
    return () => clearInterval(id)
  }, [startAt])
  // 3시간보다 많이 남았거나 이미 시작 시각이 지났으면 안 그림
  if (min <= 0 || min > 180) return null
  const soon = min <= 15
  return (
    <p className="mt-1.5 flex" data-start-in={soon ? 'soon' : ''}>
      <span
        key={soon ? 'soon' : 'later'}
        className={`inline-flex animate-pop items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 [animation-duration:250ms] motion-reduce:animate-none ${
          soon ? 'bg-amber-50 text-amber-800 ring-amber-200' : 'bg-brand-50 text-brand-700 ring-brand-100'
        }`}
        data-start-in-chip
      >
        {soon ? (
          <span aria-hidden className="relative mr-0.5 flex size-2" data-start-in-dot>
            <span className="absolute inline-flex size-full animate-ping rounded-full bg-amber-400 opacity-60 motion-reduce:hidden" />
            <span className="relative inline-flex size-2 rounded-full bg-amber-500" />
          </span>
        ) : (
          <Icon name="clock" className="size-3.5" />
        )}
        시작까지{' '}
        <b className="tabular-nums" suppressHydrationWarning data-start-in-left>
          {left(min)}
        </b>
      </span>
    </p>
  )
}
