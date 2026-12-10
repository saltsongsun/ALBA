import Icon from './Icon'
import { GroupContact } from './GroupContact'

/**
 * ✏️ 정기 개선 2026-12-10 21:35 — 새로 추가 (관리자 공고 화면 '지금 할 일' 맨 위)
 * 공고를 고쳐 보낸 마지막 '🔔 일정 변경' 알림을 지금 확정자 중 몇 명이 확인(읽음)했는지.
 * 장소·날짜·집결이 바뀌었는데 알림을 못 본 사람이 예전 장소·시간으로 오는 실수를 막으려고 — 안 읽은 사람은 바로 전화, 같은 내용은 문자로.
 * (공지 칸 '마지막 공지 읽음 n/m'·전날 안내 확인과 같은 모양 · 모두 읽으면 초록 한 줄 · 보낸 지 하루가 지나고 모두 읽었으면 화면에서 빠짐)
 * 움직임: 처음 뜰 때(보낸 지 10분 안) 위에서 살짝 내려옴 0.25초 · 막대 차오름 0.3초 · 읽은 수가 바뀌면 숫자 톡 0.25초 · 안 읽은 이름 칩 차례로 톡 ·
 *   모두 읽으면 ✓ 그려짐 — 움직임 줄이기면 모두 없음
 */
export default function ChangeReads({
  when,
  fresh,
  labels,
  read,
  total,
  unread,
  sms,
}: {
  /** 보낸 때 ('방금' · 'n분 전' · '오늘 21:40' · '12/9 21:40') */
  when: string
  /** 보낸 지 10분 안 (처음 뜰 때 내려오는 움직임) */
  fresh: boolean
  /** 바뀐 것 이름 (장소 · 집결 · 시간 …) */
  labels: string[]
  read: number
  total: number
  /** 안 읽은 확정자 (알림을 꺼 둔 사람이 먼저) */
  unread: { name: string; phone: string; pushOff: boolean }[]
  /** 안 읽은 사람에게 보낼 문자 글 */
  sms: string
}) {
  const all = read >= total
  return (
    <div
      id="change-reads"
      className={`space-y-1.5 rounded-2xl px-3.5 py-3 text-sm ring-1 transition-colors duration-300 motion-reduce:transition-none ${all ? 'bg-emerald-50 ring-emerald-200/70' : 'bg-amber-50/70 ring-amber-200/70'} ${fresh ? 'animate-[slide-down_0.25s_var(--ease-spring)_both] motion-reduce:animate-none' : ''}`}
      data-change-reads={all ? 'all' : 'some'}
    >
      <p className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate font-semibold">
          <Icon name="bell" className={all ? 'text-emerald-600' : 'text-amber-700'} /> 일정 변경 확인{' '}
          <b
            key={read}
            className={`inline-block animate-[pop_0.25s_var(--ease-spring)_both] tabular-nums motion-reduce:animate-none ${all ? 'text-emerald-600' : 'text-amber-600'}`}
            data-change-read-count
          >
            {read}
          </b>
          /{total}명
        </span>
        <span className="shrink-0 text-xs text-mute" data-change-when>
          {when}
        </span>
      </p>
      <span className="block h-1.5 overflow-hidden rounded-full bg-white/80" aria-hidden>
        <span
          className={`block h-full origin-left animate-[grow_0.3s_var(--ease-spring)_both] rounded-full motion-reduce:animate-none ${all ? 'bg-emerald-500' : 'bg-amber-400'}`}
          style={{ width: `${Math.round((read / Math.max(total, 1)) * 100)}%` }}
          data-change-bar
        />
      </span>
      {labels.length > 0 && (
        <p className="truncate text-xs text-sub" data-change-labels>
          바뀐 것 · {labels.join(' · ')}
        </p>
      )}
      {all ? (
        <p className="flex items-center gap-1 font-semibold text-emerald-700" data-change-all-read>
          <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw motion-reduce:animate-none motion-reduce:[stroke-dashoffset:0]" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          확정자 모두 확인했어요
        </p>
      ) : (
        <>
          {/* 안 읽은 사람: 누르면 바로 전화 · 알림을 꺼 둔 사람(🔕)이 먼저 — 앱 알림을 못 봤을 수 있음 */}
          <div className="flex flex-wrap items-center gap-1.5 pt-0.5" data-change-unread>
            <span className="text-xs font-semibold text-sub">안 읽음</span>
            {unread.slice(0, 6).map((u, i) => {
              const tel = u.phone.replace(/\D/g, '')
              return (
                <a
                  key={`${u.name}-${i}`}
                  href={tel ? `tel:${tel}` : undefined}
                  className="inline-flex animate-[pop_0.2s_var(--ease-spring)_both] items-center gap-1 rounded-full bg-white px-2.5 py-1 text-[13px] font-semibold text-ink ring-1 ring-line transition active:scale-95 motion-reduce:animate-none"
                  style={{ animationDelay: `${Math.min(i, 5) * 40}ms` }}
                  aria-label={`${u.name}${u.pushOff ? ' (알림 꺼짐)' : ''} 전화`}
                  data-change-unread-person={u.pushOff ? 'push-off' : ''}
                >
                  <Icon name="phone" className="text-emerald-600" />
                  {u.name}
                  {u.pushOff && <span aria-hidden>🔕</span>}
                </a>
              )
            })}
            {unread.length > 6 && <span className="text-xs text-mute">외 {unread.length - 6}명</span>}
          </div>
          <div className="flex items-center justify-between gap-2 pt-0.5">
            {unread.some((u) => u.pushOff) ? (
              <span className="min-w-0 truncate text-xs text-mute" data-change-push-off>
                🔕 알림을 꺼 둔 사람이에요
              </span>
            ) : (
              <span />
            )}
            <GroupContact copy={false} className="btn-white btn-sm shrink-0" phones={unread.map((u) => u.phone)} label={`문자 ${unread.length}명`} body={sms} />
          </div>
        </>
      )}
    </div>
  )
}
