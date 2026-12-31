// ✏️ 정기 개선 2026-12-31 13:35 새 파일
/**
 * 근무 날짜 옆 '🎌 신정' 작은 빨간 칩 — 남은 근무 기간(오늘부터 끝나는 날까지)에 공휴일이 있으면 첫 공휴일 이름만
 * - 근무자 공고 화면 '일정' 줄 · 공고 카드 날짜 옆 (달력처럼 빨간 날이 한눈에)
 * - 이름만: 가산·급여 말은 없음 (근무자 화면) · 여러 날이면 title에 다 ('1/1(금) 신정, 2/16(화) 설날')
 * - 글자는 ::before(data-label)로 그려서 줄 글자(innerText)는 예전 그대로 — 화면 읽기·테스트 글자 찾기 같음
 * - 0.25초 톡 · 움직임 줄이기면 없음 · 공휴일이 없거나 날짜가 이상하면 아무것도 안 그림
 */
import { firstHoliday } from '@/lib/holidays'
import { fmtDate, kstDate } from '@/lib/time'

export default function HolidayMark({ from, to, className = '' }: { from: string; to: string; className?: string }) {
  const today = kstDate()
  const start = from > today ? from : today
  if (!from || !to || to < start) return null
  const list: { date: string; name: string }[] = []
  let cur = start
  for (let i = 0; i < 6; i++) {
    const h = firstHoliday(cur, to)
    if (!h) break
    list.push(h)
    const d = new Date(`${h.date}T00:00:00Z`)
    d.setUTCDate(d.getUTCDate() + 1)
    cur = d.toISOString().slice(0, 10)
  }
  if (!list.length) return null
  const label = `🎌 ${list[0].name}${list.length > 1 ? ` 외 ${list.length - 1}` : ''}`
  return (
    <span
      title={list.map((h) => `${fmtDate(h.date)} ${h.name}`).join(', ')}
      data-label={label}
      data-holiday-mark={list[0].date}
      className={`inline-block animate-[pop_0.25s_ease-out_both] rounded-full bg-rose-50 px-1.5 py-px align-[1px] text-[11px] leading-4 font-semibold whitespace-nowrap text-rose-600 ring-1 ring-rose-200 before:content-[attr(data-label)] motion-reduce:animate-none ${className}`}
    />
  )
}
