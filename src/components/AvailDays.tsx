// ✏️ 정기 개선 2026-12-17 06:35 — 새 파일: 지원자가 고른 날을 날짜 칩으로 (여러 날 행사)
//   예전: '가능일 12/17(목), 12/18(금)' 글 한 줄 — 빠진 날·이미 다 찬 날을 글을 읽어서 맞춰 봐야 했음
import Link from 'next/link'
import { fmtDate } from '@/lib/time'

/** 고른 날이 이보다 많은 날 행사면 칩을 다 그리지 않고 고른 날만 (360px에서 줄이 너무 길어지지 않게) */
const ALL_MAX = 10
/** 고른 날만 그릴 때 칩 수 (넘으면 '외 n일') */
const PICK_MAX = 6

/**
 * 여러 날 행사 지원자의 근무 가능한 날 칩 (관리자 화면).
 * - 행사 날을 모두 칩으로: 고른 날은 진하게 · 안 고른 날은 흐리게 줄 긋기 · 토 하늘 · 일 빨강
 * - full: 고른 날 중 이미 모집 인원이 다 찬 날 → 주황 칩 + '다 찬 날 n일'
 * - on: 지금 거르고 있는 날 → 굵은 테두리
 * - href: 있으면 칩을 누르면 그날 근무할 수 있는 사람만 보기
 * - 처음 보일 때 칩이 차례로 0.25초 톡 (움직임 줄이기면 없음)
 */
export default function AvailDays({
  dates,
  picked,
  full = [],
  on = null,
  today,
  href,
}: {
  dates: string[]
  picked: string[] | null
  full?: string[]
  on?: string | null
  today?: string
  href?: (d: string) => string
}) {
  const pick = new Set((picked ?? dates).filter((d) => dates.includes(d)))
  const fullSet = new Set(full.filter((d) => pick.has(d)))
  const n = pick.size
  const m = dates.length
  const every = n === m
  const many = m > ALL_MAX
  // 날이 아주 많은 행사: 고른 날만 (모두 골랐으면 칩 없이 '모든 날')
  const shown = many ? (every ? [] : [...pick].slice(0, PICK_MAX)) : dates
  const more = many && !every ? n - shown.length : 0
  return (
    <div className="flex flex-wrap items-center gap-1 text-[12px]" data-avail-days={n} data-avail-of={m}>
      <span className="mr-0.5 shrink-0 text-mute">
        가능일{' '}
        <b className="font-semibold text-ink tabular-nums" data-avail-count>
          {every ? `모든 날 ${m}일` : `${n}/${m}일`}
        </b>
        {fullSet.size > 0 && (
          <b className="ml-1 font-semibold text-amber-700" data-avail-full={fullSet.size}>
            · 다 찬 날 {fullSet.size}일
          </b>
        )}
      </span>
      {shown.map((d, k) => {
        const yes = pick.has(d)
        const isFull = fullSet.has(d)
        const past = !!today && d < today
        const dow = new Date(`${d}T00:00:00Z`).getUTCDay()
        const tone = !yes
          ? 'bg-transparent text-mute/70 line-through decoration-mute/50 ring-line/60'
          : isFull
            ? 'bg-amber-50 text-amber-800 ring-amber-300'
            : dow === 6
              ? 'bg-sky-50 text-sky-700 ring-sky-200'
              : dow === 0
                ? 'bg-rose-50 text-rose-600 ring-rose-200'
                : 'bg-white text-ink ring-line'
        const label = `${fmtDate(d)}${yes ? (isFull ? ' · 가능 · 이미 다 참' : ' · 가능') : ' · 안 됨'}${past ? ' · 지난 날' : ''}`
        const cls = `shrink-0 animate-pop rounded-md px-1.5 py-px font-semibold tabular-nums ring-1 transition [animation-duration:250ms] motion-reduce:animate-none ${tone} ${
          on === d ? 'ring-2 ring-ink' : ''
        } ${past ? 'opacity-50' : ''}`
        const body = (
          <>
            {Number(d.slice(5, 7))}/{Number(d.slice(8, 10))}
            {isFull && <span aria-hidden> · 참</span>}
          </>
        )
        const props = {
          title: label,
          'aria-label': label,
          className: cls,
          style: { animationDelay: `${Math.min(k, 8) * 30}ms` },
          'data-avail-day': d,
          'data-avail-yes': yes ? '' : undefined,
          'data-avail-day-full': isFull ? '' : undefined,
        }
        return href ? (
          <Link key={d} href={href(d)} scroll={false} {...props} className={`${cls} active:scale-95`}>
            {body}
          </Link>
        ) : (
          <span key={d} {...props}>
            {body}
          </span>
        )
      })}
      {more > 0 && (
        <span className="shrink-0 font-semibold text-sub" data-avail-more>
          외 {more}일
        </span>
      )}
    </div>
  )
}
