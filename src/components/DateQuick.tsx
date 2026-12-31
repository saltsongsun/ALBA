'use client'

// ✏️ 정기 개선 2026-12-13 07:35: 새 부품 — 새 공고 '일정 · 인원'에서 날짜를 한 번에 고르는 칩
// 휴대폰 달력(날짜 고르기 창)을 열지 않고 '오늘·내일·다가오는 토·일'과 '하루·2일·3일'을 바로 · 칩은 칸을 채우기만 하고 저장은 '공고 등록'
// 고른 칩은 지금 칸 값으로 정함 (칸에 직접 써도 맞는 칩에 ✓) · ✓는 0.2초 톡 · 누르면 0.15초 살짝 눌림 · 움직임 줄이기면 둘 다 없음
import { kstDate } from '@/lib/time'
// ✏️ 정기 개선 2026-12-18 21:35: busy — 이미 행사(이 회사 공고·내 다른 회사 행사)가 있는 날 칸 오른쪽 위에 작은 점 (새로 추가 · 고르는 건 그대로)
import type { DayJob } from './SameDayJobs'
// ✏️ 정기 개선 2026-12-31 12:35: 공휴일인 날 칸은 날짜 글자를 일요일처럼 빨갛게 + 길게 누르면 '1/1 신정' · 읽어 주는 글 '· 신정' (새로 추가 · 고르는 건 그대로)
import { holidayName } from '@/lib/holidays'

const addDays = (d: string, n: number) => {
  const t = new Date(d + 'T00:00:00Z')
  t.setUTCDate(t.getUTCDate() + n)
  return t.toISOString().slice(0, 10)
}
const dow = (d: string) => new Date(d + 'T00:00:00Z').getUTCDay()
const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`

/** 오늘·내일 + 모레부터 다가오는 토요일·일요일 (날짜 순) */
export function quickDates(today: string = kstDate()): { key: string; label: string; date: string; tone: '' | 'sat' | 'sun' }[] {
  const weekend: { key: string; label: string; date: string; tone: 'sat' | 'sun' }[] = []
  for (const [w, label, tone] of [
    [6, '토', 'sat'],
    [0, '일', 'sun'],
  ] as const) {
    let d = addDays(today, 2)
    while (dow(d) !== w) d = addDays(d, 1)
    weekend.push({ key: tone, label, date: d, tone })
  }
  weekend.sort((a, b) => a.date.localeCompare(b.date))
  return [{ key: 'today', label: '오늘', date: today, tone: '' }, { key: 'tomorrow', label: '내일', date: addDays(today, 1), tone: '' }, ...weekend]
}

// 네 칸 달력 한 칸 (위 줄: 이름 · 아래 줄: 날짜) — 날짜 칸·기간 칸이 같이 씀
const tile = (on: boolean) =>
  `relative flex min-w-0 flex-col items-center rounded-xl border py-1.5 text-[13px] font-semibold leading-tight transition duration-150 active:scale-95 motion-reduce:transition-none ${
    on ? 'border-brand-500 bg-brand-50 text-brand-700' : 'border-line bg-white text-sub hover:border-brand-500 hover:text-brand-700'
  }`

function Check() {
  return (
    <span aria-hidden className="inline-block animate-pop [animation-duration:200ms] motion-reduce:animate-none" data-quick-check>
      ✓
    </span>
  )
}

/**
 * sd·ed: 지금 시작일·종료일 칸 값 ('' = 비어 있음) · onPick: 칸 이름 → 값 (JobForm의 put — 칸을 채우고 초록 테두리 0.7초)
 * 시작일을 바꾸면 고른 기간(2일 이상)은 그대로 따라감 (예: 2일짜리 → 토요일을 누르면 토~일)
 */
export default function DateQuick({ sd, ed, onPick, busy = [] }: { sd: string; ed: string; onPick: (pairs: Record<string, string>) => void; busy?: Pick<DayJob, 'sd' | 'ed'>[] }) {
  const today = kstDate()
  const days = quickDates(today)
  const validStart = /^\d{4}-\d{2}-\d{2}$/.test(sd)
  const span = validStart && ed && ed > sd ? Math.round((Date.parse(ed) - Date.parse(sd)) / 86_400_000) + 1 : 1
  return (
    <div className="space-y-1.5" data-date-quick>
      {/* 360px에서도 한 줄: 네 칸 달력처럼 (위 '오늘·내일·토·일', 아래 날짜) */}
      <div className="grid grid-cols-4 gap-1.5" role="group" aria-label="시작일 빠르게 고르기">
        {days.map((d) => {
          const on = sd === d.date
          // ✏️ 정기 개선 2026-12-18 21:35: 그날 행사 수 (새로 추가)
          const n = busy.filter((j) => j.sd <= d.date && j.ed >= d.date).length
          // ✏️ 정기 개선 2026-12-31 12:35: 그날 공휴일 이름 (없으면 null · 새로 추가)
          const hol = holidayName(d.date)
          return (
            <button
              key={d.key}
              type="button"
              className={tile(on)}
              aria-pressed={on}
              data-quick-date={d.key}
              data-quick-busy={n || undefined}
              // ✏️ 정기 개선 2026-12-31 12:35: 행사가 없는 공휴일이면 '1/1 신정 (공휴일)' (예전: 행사 없으면 undefined · 행사 있는 날은 그대로)
              title={n ? `이날 행사 ${n}개` : hol ? `${md(d.date)} ${hol} (공휴일)` : undefined}
              data-quick-holiday={hol ?? undefined}
              onClick={() => onPick(span > 1 ? { start_date: d.date, end_date: addDays(d.date, span - 1) } : { start_date: d.date })}
            >
              <span className="whitespace-nowrap">
                {on && <Check />} {d.label}
              </span>
              {/* ✏️ 정기 개선 2026-12-31 12:35: 공휴일이면 일요일처럼 빨강 (예전: 토 하늘·일 빨강·고름 브랜드·나머지 흐림만) · 글자는 그대로 */}
              <span className={`text-xs font-medium ${hol || d.tone === 'sun' ? 'text-rose-500' : d.tone === 'sat' ? 'text-sky-600' : on ? 'text-brand-600' : 'text-mute'}`}>{md(d.date)}</span>
              {hol && <span className="sr-only"> · {hol}</span>}
              {/* ✏️ 정기 개선 2026-12-18 21:35: 이미 행사가 있는 날 — 오른쪽 위 점 (칸 크기 그대로 · 읽어 주는 글은 '· 행사 n개') */}
              {n > 0 && (
                <>
                  <span aria-hidden className="absolute top-1.5 right-1.5 size-1.5 rounded-full bg-amber-400" data-quick-dot />
                  <span className="sr-only"> · 행사 {n}개</span>
                </>
              )}
            </button>
          )
        })}
      </div>
      {/* 시작일이 정해졌을 때만: 며칠짜리인지 (하루 = 종료일 비움) · 0.2초 올라옴 (움직임 줄이기면 바로) */}
      {/* 위 날짜 칸과 같은 네 칸: '기간' + 하루·2일·3일 (아래 줄에 끝나는 날) · 360px에서도 한 줄 */}
      {validStart && (
        <div className="grid animate-[rise_0.2s_var(--ease-spring)_both] grid-cols-4 gap-1.5 motion-reduce:animate-none" role="group" aria-label="며칠짜리인지 고르기">
          <span className="self-center text-center text-xs font-semibold text-mute">기간</span>
          {[1, 2, 3].map((n) => {
            const on = span === n && (n > 1 || !ed || ed === sd)
            return (
              <button key={n} type="button" className={tile(on)} aria-pressed={on} data-quick-span={n} onClick={() => onPick({ end_date: n === 1 ? '' : addDays(sd, n - 1) })}>
                <span className="whitespace-nowrap">
                  {on && <Check />} {n === 1 ? '하루' : `${n}일`}
                </span>
                <span className={`text-xs font-medium ${on ? 'text-brand-600' : 'text-mute'}`}>{n === 1 ? md(sd) : `~${md(addDays(sd, n - 1))}`}</span>
              </button>
            )
          })}
        </div>
      )}
    </div>
  )
}
