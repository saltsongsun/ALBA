/**
 * ✏️ 정기 개선 2026-12-23 11:35 (새로 만든 파일 · 예전: 없음)
 * 관리자 지원자 탭: 근무자가 '역할 제안'을 받아 역할을 바꾼 기록 ('✅ 역할 바꿈' 글로만 읽음 · 회사 확인은 서버에서)
 * - RoleMoveIn: 이 역할로 옮겨 온 사람 카드에 '🔁 ‘설치’에서 옮겨 옴 · 오늘 14:20' (누르면 예전 역할 공고 지원자 탭)
 * - RoleMoveOut: 이 역할에서 다른 역할로 옮긴 사람 한 줄 '🔁 다른 역할로 옮긴 사람 2명 · 김민수 → 운영 · …'
 *   이름을 누르면 지금 있는 역할 공고의 그 사람 카드로 (도착하면 카드 둘레 표시 · HashFocus)
 * - 0.25초 톡 · 움직임 줄이기면 없음 · 360px에서 줄바꿈(옆으로 안 밀림)
 */
import Link from 'next/link'
import { fmtDate, kstDate, kstTime } from '@/lib/time'

export type MoveIn = { from: string; fromId: string | null; at: string }
export type MoveOut = { name: string; to: string; toId: string; appId: string; at: string }

/** '오늘 14:20' · '어제 14:20' · '12/21(일)' */
export function moveWhen(at: string, today = kstDate()): string {
  const d = kstDate(at)
  if (d === today) return `오늘 ${kstTime(at)}`
  const y = new Date(`${today}T00:00:00+09:00`)
  y.setUTCDate(y.getUTCDate() - 1)
  return d === kstDate(y) ? `어제 ${kstTime(at)}` : fmtDate(d)
}

export function RoleMoveIn({ m }: { m: MoveIn | undefined }) {
  if (!m) return null
  const body = (
    <>
      <span className="shrink-0">🔁</span>
      {/* '에서'가 역할 이름에 바로 붙게 한 덩어리 (길면 끝을 … 로) */}
      <span className="min-w-0 truncate">
        <b className="font-semibold">‘{m.from}’</b>에서 옮겨 옴 · {moveWhen(m.at)}
      </span>
    </>
  )
  const cls = 'badge max-w-full animate-pop gap-0.5 bg-sky-50 text-sky-800 ring-1 ring-sky-200 [animation-duration:250ms] motion-reduce:animate-none'
  const title = `‘${m.from}’ 역할에서 역할 제안을 받아 이 역할로 바꿨어요`
  return m.fromId ? (
    <Link href={`/admin/jobs/${m.fromId}?tab=apps`} className={`${cls} hover:ring-sky-400`} title={`${title} · 누르면 ‘${m.from}’ 공고`} data-role-moved-in={m.from}>
      {body}
    </Link>
  ) : (
    <span className={cls} title={title} data-role-moved-in={m.from}>
      {body}
    </span>
  )
}

export function RoleMoveOut({ rows }: { rows: MoveOut[] }) {
  if (!rows.length) return null
  const shown = rows.slice(0, 3)
  return (
    <p className="flex flex-wrap items-center gap-x-1.5 gap-y-1 rounded-xl bg-sky-50/70 px-3 py-2 text-xs text-sky-900 ring-1 ring-sky-100 animate-[rise_0.25s_var(--ease-spring)_both] motion-reduce:animate-none" data-role-moved-out={rows.length}>
      <span className="font-semibold">
        🔁 다른 역할로 옮긴 사람 <b className="tabular-nums">{rows.length}명</b>
      </span>
      {shown.map((r, i) => (
        <Link
          key={r.appId}
          href={`/admin/jobs/${r.toId}?tab=apps#app-${r.appId}`}
          className="inline-flex max-w-full items-center gap-0.5 rounded-full bg-white px-2 py-0.5 ring-1 ring-sky-200 transition-colors duration-150 animate-[pop_0.25s_var(--ease-spring)_both] hover:ring-sky-400 motion-reduce:animate-none"
          style={{ animationDelay: `${80 + i * 60}ms` }}
          title={`${moveWhen(r.at)} ‘${r.to}’ 역할로 바꿨어요 · 누르면 그 공고의 이 사람 카드`}
          data-role-moved-to={r.to}
        >
          <b className="min-w-0 truncate">{r.name}</b>
          <span className="shrink-0 text-sky-700">→ {r.to}</span>
        </Link>
      ))}
      {rows.length > shown.length && <span className="text-sky-700">외 {rows.length - shown.length}명</span>}
    </p>
  )
}
