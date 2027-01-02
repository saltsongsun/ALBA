// ✏️ 새 파일 (정기 개선 2027-01-02 13:35)
// 근무자 단체방 머리 '오늘 내 근무' 한 줄 (lib/roomToday → todayWorkLine과 같은 기준)
// · 출근 전 (회색) · 시작했는데 출근 안 함 (빨강 · 점 깜빡) · 근무 중 (초록 · 점 깜빡) · 종료 안 누름/변경 요청/기록 없음 (주황) · 퇴근 (작은 회색 글)
// · 누르면 '내 근무'의 그 공고 오늘 칸으로 (?land=today&job= → 가운데 + 둘레 한 번) · 근무시간 변경 요청은 답하는 칸으로 (#shift-ask)
// · 한 줄 (360px에서 글만 말줄임 · 오른쪽 '… ›'는 늘 보임) · 0.25초 톡 · 움직임 줄이기면 톡·깜빡임 없음
import Link from 'next/link'
import { hhmm } from '@/lib/time'
import type { WorkLine } from '@/lib/todayWork'

export default function RoomTodayLine({ line, jobId, start }: { line: WorkLine; jobId: string; start: string }) {
  if (line.state === 'done') {
    return (
      <p className="animate-[pop_0.25s_var(--ease-spring)_both] truncate text-xs font-semibold text-sub motion-reduce:animate-none" data-room-today-mine="done">
        ✓ {line.text}
      </p>
    )
  }
  const href = line.over === 'wait' ? '/me#shift-ask' : `/me?land=today&job=${jobId}`
  const v =
    line.state === 'absent'
      ? { main: '아직 출근 전이에요', sub: `${line.due ?? hhmm(start)} 시작`, go: '출근하기', tone: 'bg-rose-50 text-rose-700 ring-rose-200', dot: 'bg-rose-500', ping: 'bg-rose-400' }
      : line.state === 'noRecord'
        ? { main: '오늘 출근 기록이 없어요', sub: '', go: '내 근무', tone: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500', ping: '' }
        : line.over === 'noEnd'
          ? { main: `${line.due} 끝 · 종료 안 누름`, sub: '', go: '종료하기', tone: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500', ping: 'bg-amber-400' }
          : line.over === 'wait'
            ? { main: '근무시간 변경 요청', sub: '답을 기다려요', go: '답하기', tone: 'bg-amber-50 text-amber-800 ring-amber-200', dot: 'bg-amber-500', ping: 'bg-amber-400' }
            : line.over === 'calm'
              ? { main: '근무 중', sub: `예정 ${line.due} 지남`, go: '내 근무', tone: 'bg-emerald-50 text-emerald-800 ring-emerald-200', dot: 'bg-emerald-500', ping: 'bg-emerald-400' }
              : line.state === 'working'
                ? { main: '근무 중', sub: line.text.replace(/^오늘 근무 중 · /, ''), go: '내 근무', tone: 'bg-emerald-50 text-emerald-800 ring-emerald-200', dot: 'bg-emerald-500', ping: 'bg-emerald-400' }
                : { main: `오늘 ${hhmm(start)} 시작`, sub: '출근 전', go: '내 근무', tone: 'bg-bg text-ink ring-line', dot: 'bg-mute', ping: '' }
  return (
    <Link
      href={href}
      className={`flex min-w-0 animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-2 rounded-xl px-3 py-2 text-sm ring-1 transition active:scale-[0.98] motion-reduce:animate-none motion-reduce:active:scale-100 ${v.tone}`}
      data-room-today-mine={line.over ?? line.state}
    >
      <span className="relative flex size-2 shrink-0" aria-hidden>
        {v.ping && <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-75 motion-reduce:hidden ${v.ping}`} />}
        <span className={`relative inline-flex size-2 rounded-full ${v.dot}`} />
      </span>
      <span className="min-w-0 flex-1 truncate">
        <b className="font-bold">{v.main}</b>
        {v.sub && <span className="opacity-75"> · {v.sub}</span>}
      </span>
      <span className="shrink-0 text-xs font-bold whitespace-nowrap">{v.go} ›</span>
    </Link>
  )
}
