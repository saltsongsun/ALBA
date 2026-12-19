// 휴대폰 달력에 넣는 일정 파일(.ics, RFC 5545). 한국 시간은 서머타임이 없어 UTC로 바꿔 적음
// ✏️ 정기 개선 2026-12-19 04:35: dateList·Job 추가 ('확정 근무 모두 달력에 넣기'에 들어갈 날 계산) · 예전: import { kstAt } from './time'
import { dateList, kstAt } from './time'
import { APP_NAME } from './brand'
import type { Job } from './types'

export type IcsEvent = {
  uid: string
  date: string // YYYY-MM-DD
  start: string // HH:MM(:SS)
  end: string // 시작보다 이르면 다음날
  title: string
  location?: string | null
  description?: string | null
}

const utc = (d: Date) => d.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '')
// 달력 파일 글자 이스케이프 (줄바꿈은 CR·LF·CRLF 모두 \n 으로 바꿔 새 항목을 끼워 넣지 못하게)
const esc = (s: string) => s.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r\n|\r|\n/g, '\\n')

/** 한 줄이 75바이트를 넘으면 접기 (한글이 잘리지 않게 글자 단위로) */
function fold(line: string): string {
  const out: string[] = []
  let cur = ''
  let bytes = 0
  for (const ch of line) {
    const b = Buffer.byteLength(ch)
    if (bytes + b > 73) {
      out.push(cur)
      cur = ' '
      bytes = 1
    }
    cur += ch
    bytes += b
  }
  out.push(cur)
  return out.join('\r\n')
}

export function buildIcs(events: IcsEvent[], calName = APP_NAME): string {
  const stamp = utc(new Date())
  const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//socket-alba//KO', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', `X-WR-CALNAME:${esc(calName)}`]
  for (const e of events) {
    const start = kstAt(e.date, e.start)
    let end = kstAt(e.date, e.end)
    if (end <= start) end = new Date(end.getTime() + 86_400_000)
    lines.push(
      'BEGIN:VEVENT',
      `UID:${e.uid}`,
      `DTSTAMP:${stamp}`,
      `DTSTART:${utc(start)}`,
      `DTEND:${utc(end)}`,
      `SUMMARY:${esc(e.title)}`,
      ...(e.location ? [`LOCATION:${esc(e.location)}`] : []),
      ...(e.description ? [`DESCRIPTION:${esc(e.description)}`] : []),
      // 시작 1시간 30분 전에 알림
      'BEGIN:VALARM',
      'ACTION:DISPLAY',
      `DESCRIPTION:${esc(e.title)}`,
      'TRIGGER:-PT90M',
      'END:VALARM',
      'END:VEVENT',
    )
  }
  lines.push('END:VCALENDAR')
  return lines.map(fold).join('\r\n') + '\r\n'
}

/**
 * ✏️ 정기 개선 2026-12-19 04:35 — 새로 추가: '확정 근무 모두 달력에 넣기'에 들어갈 근무와 날
 * 오늘부터 · 내가 고른 근무 날만(available_dates) · 취소된 공고 뺌 · 날이 하나도 없으면 뺌
 * (/me 화면의 'n일' 숫자와 달력 파일이 같은 규칙을 쓰도록 한곳에)
 */
export function upcomingWorkDays<A extends { available_dates: string[] | null; job: Pick<Job, 'start_date' | 'end_date' | 'status'> }>(
  apps: A[],
  today: string,
): { app: A; days: string[] }[] {
  return apps
    .filter((a) => a.job.status !== 'cancelled' && a.job.end_date >= today)
    .map((a) => ({ app: a, days: dateList(a.job.start_date, a.job.end_date).filter((d) => d >= today && (!a.available_dates || a.available_dates.includes(d))) }))
    .filter((x) => x.days.length > 0)
}
