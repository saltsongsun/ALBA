'use client'

// ✏️ 정기 개선 2026-12-31 12:35 새 파일
// 공고 쓰기 '일정 · 인원' — 고른 날짜(시작일~종료일) 안에 공휴일이 있으면 한 줄로 알려 줌 (관리자 화면만 · 근무자 화면에는 없음)
//   '🎌 1/1(금) 신정 포함' (+ 여러 날이면 '외 n일') · 5인 이상 사업장(회사 설정)이면 '· 휴일 가산 50%는 근무 뒤 직접 넣어요'
//   알려 주기만 — 저장·급여 계산 규칙은 그대로 (앱이 휴일 가산을 자동으로 더하지 않으니 미리 알게)
//   첫 공휴일이 바뀌면 0.2초 톡 (움직임 줄이기면 없음) · 360px에서 낱말 단위로 줄바꿈 · 길게 누르면 공휴일 전체 목록
import { holidayName } from '@/lib/holidays'
import { fmtDate } from '@/lib/time'

const addDay = (d: string) => {
  const t = new Date(d + 'T00:00:00Z')
  t.setUTCDate(t.getUTCDate() + 1)
  return t.toISOString().slice(0, 10)
}

/** 시작일~종료일 안 공휴일 (날짜 순 · 120일까지만 셈) */
export function holidaysIn(sd: string, ed: string): { date: string; name: string }[] {
  if (!/^\d{4}-\d\d-\d\d$/.test(sd)) return []
  const end = /^\d{4}-\d\d-\d\d$/.test(ed) && ed >= sd ? ed : sd
  const out: { date: string; name: string }[] = []
  let d = sd
  for (let i = 0; i < 120 && d <= end; i++) {
    const name = holidayName(d)
    if (name) out.push({ date: d, name })
    d = addDay(d)
  }
  return out
}

export default function HolidayInRange({ sd, ed, fivePlus }: { sd: string; ed: string; fivePlus: boolean }) {
  const list = holidaysIn(sd, ed)
  if (!list.length) return null
  const first = list[0]
  return (
    <p
      key={first.date}
      className="animate-pop text-xs font-semibold break-keep text-rose-700 [animation-duration:200ms] motion-reduce:animate-none"
      title={list.map((h) => `${fmtDate(h.date)} ${h.name}`).join(', ')}
      data-holiday-in-range={list.length}
      data-holiday-date={first.date}
    >
      🎌 {fmtDate(first.date)} {first.name}
      {list.length > 1 && <span className="font-medium"> 외 {list.length - 1}일</span>} 포함
      {fivePlus && <span className="font-medium text-sub"> · 휴일 가산 50%는 근무 뒤 직접 넣어요</span>}
    </p>
  )
}
