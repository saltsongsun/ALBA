import SlotBar from '@/components/SlotBar'
import { deleteRoomMessage, nudgeRoomUnread, unpinRoom } from '@/app/actions/room'
import { isDeleted } from '@/lib/deleted'
import { mentionedIn, unreadFor, type RoomMessage } from '@/lib/room'
import { stickerOf } from '@/lib/stickers'
import { fmtDate, kstDate, kstTime } from '@/lib/time'
import { DeletedBubble } from './Chat'
import MessageMenu from './MessageMenu'
import PinnedNudge from './PinnedNudge'
import PinFlash from './PinFlash' // ✏️ 정기 개선 2027-01-02 10:35 (새로 추가)
import Sticker from './Sticker'
import { ConfirmSubmit } from './ui'
import { linkify } from './Linkify'

type Msg = RoomMessage & { name: string }

type Members = { workers: { id: string; name: string }[]; admins: { id: string; name: string }[] }

/**
 * 단체방 말풍선: 내가 보낸 건 오른쪽, 다른 사람 건 왼쪽에 이름(담당자는 표시)과 함께.
 * 말풍선 옆 노란 숫자 = 아직 안 읽은 사람 수 (모두에게) · 담당자는 꾹 누르면 누가 안 읽었는지 이름과 '다시 알림'.
 * 꾹 누르면(PC는 오른쪽 클릭) 복사 · 내가 쓴 건 삭제 (담당자는 방 정리를 위해 누구 글이든 삭제)
 */
export function RoomMessages({
  messages,
  viewerId,
  jobId,
  moderator = false,
  members,
  reads,
}: {
  messages: Msg[]
  viewerId: string
  jobId: string
  moderator?: boolean
  members: Members
  reads: Record<string, string>
}) {
  let lastDay = ''
  const everyone = [...members.workers, ...members.admins]
  const me = everyone.find((p) => p.id === viewerId)
  return (
    <ol className="space-y-2">
      {messages.map((m, i) => {
        const mine = m.sender_id === viewerId
        const day = kstDate(m.created_at)
        const showDay = day !== lastDay
        lastDay = day
        const prev = messages[i - 1]
        const showName = !mine && (showDay || !prev || prev.sender_id !== m.sender_id)
        const st = stickerOf(m.body)
        const gone = isDeleted(m.body)
        const unread = gone ? [] : unreadFor(m, members, reads, viewerId)
        const callsMe = !gone && !mine && !!me && mentionedIn(m.body, [me]).length > 0
        return (
          <li key={m.id}>
            {showDay && <p className="my-4 text-center text-xs font-semibold text-mute">{fmtDate(day)}</p>}
            <div className={`flex animate-pop flex-col ${mine ? 'items-end' : 'items-start'}`}>
              {showName && (
                <span className="mb-1 ml-1 flex items-center gap-1 text-xs font-semibold text-sub">
                  {m.name}
                  {m.from_admin && <span className="rounded bg-brand-50 px-1 py-px text-[10px] font-bold text-brand-700">담당자</span>}
                </span>
              )}
              <div className={`flex items-end gap-1.5 ${mine ? 'flex-row-reverse' : ''}`}>
                {gone ? (
                  <DeletedBubble body={m.body} mine={mine} />
                ) : (
                  <MessageMenu
                    mine={mine}
                    copy={st ? null : m.body}
                    remove={mine || moderator ? deleteRoomMessage.bind(null, jobId, m.id) : undefined}
                    unread={moderator ? { names: unread.map((u) => u.name), nudge: unread.length ? nudgeRoomUnread.bind(null, jobId, m.id) : undefined } : undefined}
                  >
                    {st ? (
                      <Sticker id={st.id} size={120} />
                    ) : (
                      <p
                        data-mentions-me={callsMe ? '' : undefined}
                        className={`max-w-[78vw] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap sm:max-w-md ${
                          mine
                            ? 'rounded-br-md bg-brand-600 text-white'
                            : `rounded-bl-md text-ink ${m.from_admin ? 'bg-brand-50' : 'bg-white shadow-[0_1px_2px_rgba(0,0,0,0.05)]'} ${callsMe ? 'ring-2 ring-amber-400' : m.from_admin ? 'ring-1 ring-brand-100' : ''}`
                        }`}
                      >
                        {m.pinned_at && <span className="mr-1">📌</span>}
                        {withMentions(m.body, everyone, mine)}
                      </p>
                    )}
                  </MessageMenu>
                )}
                <span className={`mb-0.5 flex shrink-0 flex-col text-[11px] text-mute tabular-nums ${mine ? 'items-end' : 'items-start'}`}>
                  {unread.length > 0 && (
                    <b className="font-bold text-amber-500" data-unread-count title={`안 읽은 사람 ${unread.length}명`}>
                      {unread.length}
                    </b>
                  )}
                  {kstTime(m.created_at)}
                </span>
              </div>
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** 방 맨 위에 고정된 공지 (관리자는 내리기) */
type Reads = { seen: { id: string; name: string }[]; unseen: { id: string; name: string }[] }

// ✏️ 정기 개선 2027-01-02 10:35: fresh 추가 — '내 근무' 카드의 '📌 단체방 공지' 줄로 들어왔을 때(?pin=1) 📌 톡 + 카드 한 번 반짝 (PinFlash)
//   예전: export function RoomPinned({ msg, jobId, canUnpin, reads }: { msg: Msg; jobId: string; canUnpin: boolean; reads?: Reads }) {
//   예전: <p className="font-bold text-amber-900">📌 공지</p>   (글자는 그대로 · fresh 아닐 때 모양 그대로 · 관리자 방은 fresh를 안 넘김)
export function RoomPinned({ msg, jobId, canUnpin, reads, fresh }: { msg: Msg; jobId: string; canUnpin: boolean; reads?: Reads; fresh?: boolean }) {
  const st = stickerOf(msg.body)
  const total = reads ? reads.seen.length + reads.unseen.length : 0
  return (
    <div className="sticky top-[calc(3.5rem+env(safe-area-inset-top))] z-[5] rounded-2xl bg-amber-50 p-3.5 text-sm shadow-sm ring-1 ring-amber-200" data-room-pinned data-pin-fresh={fresh ? '' : undefined}>
      {fresh && <PinFlash />}
      <div className="flex items-center justify-between gap-2">
        <p className="font-bold text-amber-900">
          {fresh ? <span className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none">📌</span> : '📌'} 공지
        </p>
        <span className="shrink-0 text-xs text-amber-800">
          {msg.name} · {fmtDate(kstDate(msg.created_at))} {kstTime(msg.created_at)}
        </span>
      </div>
      <p className="mt-1 line-clamp-4 whitespace-pre-wrap text-ink">{st ? `[이모티콘] ${st.label}` : msg.body}</p>
      {/* 관리자: 근무자 중 몇 명이 공지를 봤는지 (고정된 뒤에 방을 연 사람) + 안 본 사람만 다시 알림 */}
      {reads && total > 0 && (
        <details className="mt-2.5 rounded-xl bg-white/70 p-2.5" data-pinned-reads>
          <summary className="flex cursor-pointer items-center gap-2 font-semibold text-amber-900 before:hidden">
            <span className="shrink-0">👀 확인</span>
            <SlotBar value={reads.seen.length} max={total} color="bg-amber-500" track="bg-amber-100" height="h-1.5" className="min-w-0 flex-1" />
            <span className="shrink-0 tabular-nums" data-pinned-count>
              {reads.seen.length}/{total}명
            </span>
          </summary>
          <div className="mt-2 space-y-2 text-xs">
            {reads.unseen.length > 0 ? (
              <>
                <p className="text-amber-900">
                  아직 안 봄: <b>{reads.unseen.map((w) => w.name).join(', ')}</b>
                </p>
                <PinnedNudge jobId={jobId} count={reads.unseen.length} />
              </>
            ) : (
              <p className="font-semibold text-emerald-700">✅ 모두 확인했어요</p>
            )}
          </div>
        </details>
      )}
      {canUnpin && (
        <form action={unpinRoom.bind(null, jobId)} className="mt-2 text-right">
          <ConfirmSubmit className="btn-gray btn-sm" confirmText="공지 내릴까요?">
            공지 내리기
          </ConfirmSubmit>
        </form>
      )}
    </div>
  )
}

/** 참여자 (근무자끼리는 이름만, 번호 없음) */
export function RoomMembersInfo({ workers, admins, worker }: { workers: { id: string; name: string }[]; admins: { id: string; name: string }[]; worker: boolean }) {
  return (
    <details className="card p-3.5 text-sm" data-room-members>
      <summary className="cursor-pointer font-semibold text-sub">
        👥 참여 {workers.length + admins.length}명 <span className="font-normal text-mute">(근무자 {workers.length} · 담당자 {admins.length})</span>
      </summary>
      <ul className="mt-2 flex flex-wrap gap-1.5">
        {admins.map((a) => (
          <li key={a.id} className="rounded-full bg-brand-50 px-2.5 py-1 font-semibold text-brand-700">
            {a.name} · 담당자
          </li>
        ))}
        {workers.map((w) => (
          <li key={w.id} className="rounded-full bg-bg px-2.5 py-1">
            {w.name}
          </li>
        ))}
      </ul>
      {worker && <p className="mt-2 text-xs text-mute">전화번호는 서로 보이지 않아요. 급한 일은 담당자에게 문의해 주세요.</p>}
    </details>
  )
}

/** 글 속 '@이름'(방 사람)을 굵게·색으로 (내 말풍선은 흰 글씨라 밑줄) */
function withMentions(body: string, people: { name: string }[], mine: boolean): React.ReactNode {
  const names = [...new Set(people.map((p) => p.name.trim()).filter(Boolean))].sort((a, b) => b.length - a.length)
  // 주소·휴대폰 번호는 눌러서 열기·전화 (사람 부르기 사이의 글에도)
  if (!names.length || !body.includes('@')) return linkify(body, mine)
  const esc = (x: string) => x.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const re = new RegExp(`(^|[\\s(\\[])(@(?:${names.map(esc).join('|')}))(?=$|[\\s.,!?~)\\]])`, 'g')
  const out: React.ReactNode[] = []
  let last = 0
  for (const m of body.matchAll(re)) {
    const start = (m.index ?? 0) + m[1].length
    out.push(...linkify(body.slice(last, start), mine, `t${last}-`))
    out.push(
      <b key={start} data-mention className={mine ? 'font-bold underline decoration-white/60 underline-offset-2' : 'font-bold text-brand-700'}>
        {m[2]}
      </b>,
    )
    last = start + m[2].length
  }
  out.push(...linkify(body.slice(last), mine, `t${last}-`))
  return out
}
