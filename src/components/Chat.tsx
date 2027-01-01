import Link from 'next/link'
import { deleteMessage } from '@/app/actions/chat'
import { approveArrival, decideFix } from '@/app/actions/admin'
import { declineInvite } from '@/app/actions/worker' // ✏️ 정기 개선 2027-01-01 07:35: '📣 새 모집'에 '이번엔 어려워요' 답 (새로 추가)
import { deletedText, isDeleted } from '@/lib/deleted'
// ✏️ 정기 개선 2027-01-01 09:35: SICK_TELL_HEAD 더함 (먼저 귀가 안내 아래 '그날 기록 보기 ›') — 예전: { ARRIVE_OK, fixDateOf, isAutoNotice, isFullTimeAsk, parseFix, pendingFix, SIGNAL, signalOf }
import { ARRIVE_OK, fixDateOf, isAutoNotice, isFullTimeAsk, parseFix, pendingFix, SICK_TELL_HEAD, SIGNAL, signalOf } from '@/lib/signals'
import { plainBody, stickerOf } from '@/lib/stickers'
import { splitButtons, type ChatButton } from '@/lib/chatButtons'
import { DONE_TEXT, type DoneKey } from '@/lib/chatDone' // ✏️ 정기 개선 2026-12-18 06:35: 이미 한 일 버튼 '✓' (새로 추가)
import Icon from './Icon'
import { linkify } from './Linkify'
import MessageMenu from './MessageMenu'
import Sticker from './Sticker'
import { ConfirmSubmit, SubmitButton } from './ui'
import { fmtDate, kstDate, kstTime } from '@/lib/time'

/** 대화 화면에서 메시지를 읽을 때의 select (공고 제목·보낸 사람 이름 포함) */
export const CHAT_MESSAGE_COLS = 'id, from_admin, sender_id, body, created_at, read_at, job:jobs(id, title), sender:users!messages_sender_id_fkey(name)'

export type ChatMessage = {
  id: number
  from_admin: boolean
  sender_id: string | null
  body: string
  created_at: string
  read_at: string | null
  job: { id: string; title: string } | null
  sender: { name: string } | null
}

/**
 * 근무자가 보낸 현장 알림·요청을 관리자가 바로 처리할 화면 (그 공고의 출퇴근·지원자 탭, 그 날짜).
 * 해당하지 않는 일반 문의면 null
 */
// ✏️ 정기 개선 2026-12-04 22:36: sender_id(있으면) 추가 — '계좌 변경'은 그 사람 줄로 바로 (예전: from_admin·body·created_at·job)
export function adminActionFor(m: Pick<ChatMessage, 'from_admin' | 'body' | 'created_at' | 'job'> & { sender_id?: string | null }): { href: string; label: string } | null {
  if (m.from_admin || !m.job) return null
  const head = m.body.split('\n', 1)[0]
  const base = `/admin/jobs/${m.job.id}`
  const sent = kstDate(m.created_at)
  // 본문의 'M/D(요일)' → 날짜 (연도는 보낸 날에 맞춤, 연말·연초 넘어가는 것 고려)
  const mdDate = () => {
    const x = m.body.match(/(\d{1,2})\/(\d{1,2})\(/)
    if (!x) return null
    const mo = Number(x[1])
    const sentMo = Number(sent.slice(5, 7))
    const y = Number(sent.slice(0, 4)) + (mo < sentMo - 6 ? 1 : mo > sentMo + 6 ? -1 : 0)
    return `${y}-${String(mo).padStart(2, '0')}-${String(Number(x[2])).padStart(2, '0')}`
  }
  const att = (d: string | null) => ({ href: `${base}?tab=att${d ? `&date=${d}` : ''}`, label: '출퇴근 탭에서 처리 →' })
  if (head.startsWith(SIGNAL.fix)) return att(fixDateOf(m.body, m.created_at))
  if ([SIGNAL.late, SIGNAL.arrive].some((s) => head.startsWith(s))) return att(sent)
  if (head.startsWith('🕒 근무 종료 늦게 입력') || head.startsWith('⚠️ 근무시간')) return att(mdDate())
  if (head.startsWith('⚠️ 근무일 취소')) {
    const d = mdDate()
    return { href: `${base}?tab=apps${d ? `&day=${d}` : ''}`, label: '빈자리 채우기 →' }
  }
  if (head.startsWith('⚠️ 확정 취소')) return { href: `${base}?tab=apps`, label: '빈자리 채우기 →' }
  // 요청했던 계좌를 등록했어요 → 그 공고 정산 탭 (지급할 차례 · 정기 개선 2026-11-26 05:35)
  if (head.startsWith(SIGNAL.accountDone)) return { href: `${base}?tab=pay`, label: '정산 탭 보기 →' }
  // ✏️ 정기 개선 2026-12-04 22:36: 지급 전에 계좌를 바꿨어요 → 그 공고 정산 탭 (새 계좌 칩으로 바로 확인)
  if (head.startsWith(SIGNAL.accountChanged)) return { href: `${base}?tab=pay${m.sender_id ? `&acc=${m.sender_id}` : ''}`, label: '정산 탭에서 새 계좌 보기 →' }
  return null
}

/**
 * 담당자 화면: 근무자 요청을 대화에서 바로 처리 (사용자 요청 2026-11-16 "문의에서 이렇게 뜨는 경우가 많은데 바로 처리하는 버튼을 띄우자").
 * - 기록 정정 요청: 아직 답하지 않은 가장 최근 요청에만 '요청대로 고치기 · 그대로 두기'
 * - 출근 확인 요청(위치 확인 실패): 오늘 것 · 아직 처리 안 한 가장 최근 것에만 'HH:MM 출근 처리'
 * 이미 답했거나 더 새 요청이 있으면 null (버튼 없이 말풍선만)
 */
type Quick = { kind: 'fix'; date: string; time: string; full: boolean } | { kind: 'arrive'; date: string; at: string }
function quickFor(m: ChatMessage, all: ChatMessage[]): Quick | null {
  if (m.from_admin || !m.job || !m.sender_id) return null
  const jobId = m.job.id
  const kind = signalOf(m.body)
  // 정정 요청은 본문의 근무 날 (지난 근무를 다음 날 요청할 수 있음) · 출근 확인은 보낸 날
  const date = kind === 'fix' ? fixDateOf(m.body, m.created_at) : kstDate(m.created_at)
  if (kind === 'fix') {
    const fix = parseFix(m.body)
    if (!fix || pendingFix(all.filter((x) => x.job?.id === jobId), date)?.id !== m.id) return null
    return { kind: 'fix', date, time: fix.time, full: isFullTimeAsk(m.body) && fix.field === 'out' }
  }
  if (kind === 'arrive' && date === kstDate()) {
    const later = all.filter((x) => x.job?.id === jobId && x.created_at > m.created_at)
    if (later.some((x) => (x.from_admin && x.body.startsWith(ARRIVE_OK)) || (!x.from_admin && signalOf(x.body) === 'arrive'))) return null
    return { kind: 'arrive', date, at: kstTime(m.created_at) }
  }
  return null
}

function QuickActions({ m, q }: { m: ChatMessage; q: Quick }) {
  const job = m.job!.id
  const uid = m.sender_id!
  return (
    <div className="mt-1.5 flex animate-pop flex-wrap gap-1.5" data-chat-quick={q.kind}>
      {q.kind === 'arrive' ? (
        <form action={approveArrival.bind(null, job, uid, q.date, 'chat')}>
          <SubmitButton className="chip-primary h-9 px-3.5 text-[13px]" pendingText="처리 중…">
            {q.at} 출근 처리
          </SubmitButton>
        </form>
      ) : (
        <>
          <form action={decideFix.bind(null, job, uid, q.date, true, 'chat')}>
            <SubmitButton className="chip-primary h-9 px-3.5 text-[13px]" pendingText={q.full ? '인정하는 중…' : '고치는 중…'}>
              {q.full ? `${q.time}까지 인정` : '요청대로 고치기'}
            </SubmitButton>
          </form>
          <form action={decideFix.bind(null, job, uid, q.date, false, 'chat')}>
            <ConfirmSubmit className="chip h-9 px-3.5 text-[13px]" confirmText="한 번 더 누르면 그대로 둬요">
              {q.full ? '실제 시각대로' : '그대로 두기'}
            </ConfirmSubmit>
          </form>
        </>
      )}
    </div>
  )
}

/**
 * 문의 대화 말풍선. 보는 사람(근무자/관리자)이 보낸 건 오른쪽 파란색, 받은 건 왼쪽 흰색.
 * 날짜가 바뀌면 구분선, 상대가 아직 안 읽은 내 메시지에는 '1'.
 * 말풍선을 꾹 누르면(PC는 오른쪽 클릭) 복사 · 내가 쓴 건 삭제 (앱이 보낸 현장 알림·요청은 기록이라 삭제 없음)
 */
export function ChatMessages({
  messages,
  viewer,
  viewerId,
  clock,
  resolve,
  done,
  invites, // ✏️ 정기 개선 2027-01-01 05:35 (새로 추가)
  coHref, // ✏️ 정기 개선 2027-01-01 05:35 (새로 추가)
}: {
  messages: ChatMessage[]
  viewer: 'worker' | 'admin'
  viewerId: string
  /** 근무자 화면: 담당자가 보낸 마지막 '근무 시작·종료' 버튼 자리에 넣을 진짜 근무 버튼 (채팅에서 바로 누름) */
  clock?: React.ReactNode
  /** 관리자 화면: 근무자 요청 말풍선 바로 아래의 처리 버튼 (메시지 id → 버튼 · 서버에서 지금 상황을 보고 정함) */
  resolve?: Record<number, React.ReactNode>
  /** ✏️ 정기 개선 2026-12-18 06:35 (새로 추가): 근무자가 이미 한 버튼 (계좌·사진·서명·근무시간 답 · chatDoneKeys) — 버튼에 '✓ 했어요' */
  done?: ReadonlySet<string>
  /** ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: 근무자 화면 — '📣 새 모집' 말풍선의 공고 지금 상태 (공고 id → 상태 · 이 회사 공고만 · 없으면 예전 그대로 주소 줄) */
  invites?: Record<string, InviteState>
  /** ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: 모집이 끝났을 때 '다른 공고 보기' 갈 곳 (이 회사 공고 모음) */
  coHref?: string
}) {
  let lastDay = ''
  // 진짜 근무 버튼은 맨 마지막 '근무 시작·종료' 버튼 메시지 아래 한 곳에만 (예전 것은 바로 가기 링크로)
  const clockAt = clock
    ? messages.findLastIndex((m) => m.from_admin && !isDeleted(m.body) && splitButtons(m.body).buttons.some((b) => CLOCK_KEYS.includes(b.key)))
    : -1
  return (
    <ol className="space-y-2">
      {messages.map((m, i) => {
        const mine = viewer === 'admin' ? m.from_admin : !m.from_admin
        const day = kstDate(m.created_at)
        const showDay = day !== lastDay
        lastDay = day
        // 같은 사람이 이어서 보낸 말풍선에는 이름을 다시 쓰지 않음
        const prev = messages[i - 1]
        const showName = !mine && (showDay || !prev || prev.from_admin !== m.from_admin || prev.sender?.name !== m.sender?.name)
        // 담당자가 보낸 바로 가기 버튼: 글 아래 버튼으로 (근무자가 쓴 버튼 모양 글은 버튼으로 바꾸지 않음)
        const { text, buttons } = m.from_admin && !isDeleted(m.body) ? splitButtons(m.body) : { text: m.body, buttons: [] as ChatButton[] }
        // ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: 근무자 화면의 '📣 새 모집' 말풍선 — 긴 '지원하기: 주소' 줄은 말풍선 아래 버튼으로 (복사·저장된 글은 그대로 · 상태를 모르면 예전 그대로)
        const inv = viewer === 'worker' && m.from_admin && m.job && !isDeleted(m.body) && m.body.startsWith('📣 새 모집') ? invites?.[m.job.id] : undefined
        const shown = inv ? text.split('\n').filter((l) => !l.startsWith('지원하기: ')).join('\n') : text
        // 담당자 화면: 우리가 자동으로 보낸 안내(확정·정산일·공지 등)는 한 줄로 작게 · 누르면 전체 (직접 주고받은 말이 눈에 띄게 · 사용자 요청 2026-11-16)
        if (viewer === 'admin' && !isDeleted(m.body) && isAutoNotice(m)) {
          const [head, ...rest] = text.split('\n')
          return (
            <li key={m.id}>
              {showDay && <p className="my-4 text-center text-xs font-semibold text-mute">{fmtDate(day)}</p>}
              <details className="group ml-auto flex max-w-[78vw] flex-col items-end sm:max-w-md" data-auto-notice>
                <summary className="flex cursor-pointer list-none items-center justify-end gap-1.5 before:hidden [&::-webkit-details-marker]:hidden">
                  <span className="flex min-w-0 items-center gap-1 rounded-full bg-line/60 px-2.5 py-1 text-xs font-semibold text-sub transition active:scale-95">
                    <span className="truncate">{head}</span>
                    <svg viewBox="0 0 24 24" className="size-3.5 shrink-0 text-mute transition duration-200 group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth={2.2} strokeLinecap="round" aria-hidden>
                      <path d="M6 9l6 6 6-6" />
                    </svg>
                  </span>
                  <span className="shrink-0 text-[11px] text-mute tabular-nums">
                    {!m.read_at && <b className="mr-1 text-brand-600">1</b>}
                    {kstTime(m.created_at)}
                  </span>
                </summary>
                {rest.join('\n').trim() && (
                  <p className="mt-1 animate-rise rounded-2xl rounded-br-md bg-white px-3 py-2 text-[13px] leading-relaxed whitespace-pre-wrap text-sub ring-1 ring-line [animation-duration:.2s]" data-auto-notice-body>
                    {linkify(rest.join('\n').trim(), false)}
                  </p>
                )}
                {buttons.length > 0 && <ChatButtons buttons={buttons} live={false} done={done} />}{/* ✏️ 정기 개선 2026-12-18 06:35: done 추가 · 예전: done 없음 */}
              </details>
            </li>
          )
        }
        return (
          <li key={m.id}>
            {showDay && <p className="my-4 text-center text-xs font-semibold text-mute">{fmtDate(day)}</p>}
            <div className={`flex animate-pop flex-col ${mine ? 'items-end' : 'items-start'}`}>
              {showName && <span className="mb-1 ml-1 text-xs font-semibold text-sub">{m.sender?.name ?? (m.from_admin ? '담당자' : '근무자')}</span>}
              {m.job && (
                // 관리자는 그 공고의 관리 화면으로
                <Link
                  href={viewer === 'admin' ? `/admin/jobs/${m.job.id}` : `/jobs/${m.job.id}`}
                  className="mb-1 rounded-md bg-white px-2 py-0.5 text-[11px] font-semibold text-sub ring-1 ring-line active:bg-bg"
                >
                  📌 {m.job.title} <span className="text-brand-600">공고 보기 ›</span>
                </Link>
              )}
              <div className={`flex items-end gap-1.5 ${mine ? 'flex-row-reverse' : ''}`}>
                {isDeleted(m.body) ? (
                  <DeletedBubble body={m.body} mine={mine} />
                ) : (
                  <MessageMenu
                    mine={mine}
                    copy={stickerOf(m.body) ? null : plainBody(m.body)}
                    remove={m.sender_id === viewerId && !signalOf(m.body) ? deleteMessage.bind(null, m.id) : undefined}
                  >
                    {stickerOf(m.body) ? (
                      // 이모티콘은 말풍선 없이 그림으로
                      <Sticker id={stickerOf(m.body)!.id} size={120} />
                    ) : (
                      <p
                        className={`max-w-[78vw] rounded-2xl px-3.5 py-2.5 text-[15px] leading-relaxed whitespace-pre-wrap sm:max-w-md ${
                          mine ? 'rounded-br-md bg-brand-600 text-white' : 'rounded-bl-md bg-white text-ink shadow-[0_1px_2px_rgba(0,0,0,0.05)]'
                        }`}
                      >
                        {/* 주소·휴대폰 번호는 눌러서 열기·전화 */}
                        {/* ✏️ 정기 개선 2027-01-01 05:35: text → shown ('📣 새 모집'의 주소 줄만 아래 버튼으로 · 다른 말풍선은 shown = text 그대로) */}
                        {!mine && isAutoNotice(m) && shown.includes('\n') ? (
                          // 회사가 보낸 안내(확정·공지·지원 결과 안내 등): 첫 줄을 굵게 — 긴 안내도 무슨 안내인지 한눈에
                          <>
                            <b className="font-bold" data-notice-head>
                              {linkify(shown.slice(0, shown.indexOf('\n')), mine)}
                            </b>
                            {'\n'}
                            {linkify(shown.slice(shown.indexOf('\n') + 1), mine)}
                          </>
                        ) : (
                          linkify(shown, mine)
                        )}
                      </p>
                    )}
                  </MessageMenu>
                )}
                <span className="mb-0.5 shrink-0 text-[11px] text-mute tabular-nums">
                  {mine && !m.read_at && <b className="mr-1 text-brand-600">1</b>}
                  {kstTime(m.created_at)}
                </span>
              </div>
              {/* ✏️ 정기 개선 2026-12-18 06:35: done 추가 (이미 한 일 '✓') · 예전: done 없음 */}
              {buttons.length > 0 && <ChatButtons buttons={buttons} live={viewer === 'worker'} clock={i === clockAt ? clock : undefined} done={done} />}
              {inv && m.job && <InviteAction jobId={m.job.id} state={inv} coHref={coHref ?? '/'} />}{/* ✏️ 정기 개선 2027-01-01 05:35: '📣 새 모집' 아래 버튼 (새로 추가) */}
              {/* ✏️ 정기 개선 2027-01-01 09:35 (새로 추가): 근무자 화면 — 담당자가 보낸 '🏠 귀가 조치 안내'·'🤒 먼저 귀가로 기록했어요' 아래
                  '그날 기록 보기 ›' → 지난 근무의 그날 줄(#hd-공고-날짜)로 바로 (접힌 기록을 펼치고 테두리) · 사유·점수 영향·문의를 한 곳에서 */}
              {viewer === 'worker' && m.from_admin && m.job && !isDeleted(m.body) && (m.body.startsWith('🏠 귀가 조치 안내') || m.body.startsWith(SICK_TELL_HEAD)) && (
                <Link
                  href={`/me/history#hd-${m.job.id}-${day}`}
                  className="mt-1.5 inline-flex h-8 animate-[pop_0.25s_var(--ease-spring)_both] items-center rounded-full bg-white px-3 text-xs font-semibold text-brand-600 ring-1 ring-line transition active:scale-95 motion-reduce:animate-none"
                  data-end-record={m.body.startsWith(SICK_TELL_HEAD) ? 'sick' : 'dismiss'}
                >
                  그날 기록 보기 ›
                </Link>
              )}
              {/* 근무자의 현장 알림·요청: 대화에서 바로 처리 (정정·출근 확인) · 그 밖은 처리할 화면으로 */}
              {viewer === 'admin' &&
                (() => {
                  if (resolve?.[m.id]) return resolve[m.id]
                  const q = quickFor(m, messages)
                  if (q) return <QuickActions m={m} q={q} />
                  // 이미 답한 정정·출근 확인 요청은 버튼 없이 (화면을 단순하게)
                  const kind = signalOf(m.body)
                  if (kind === 'fix' || (kind === 'arrive' && kstDate(m.created_at) === kstDate())) return null
                  const act = adminActionFor(m)
                  return act ? (
                    <Link href={act.href} className="chip-primary mt-1.5 h-8 px-3 text-xs">
                      {act.label}
                    </Link>
                  ) : null
                })()}
            </div>
          </li>
        )
      })}
    </ol>
  )
}

/** ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: '📣 새 모집' 공고의 지금 상태 (근무자 기준) */
// ✏️ 정기 개선 2027-01-01 07:35: 'declined'(이번엔 어렵다고 답함) 추가 — 예전: export type InviteState = 'apply' | 'applied' | 'approved' | 'rejected' | 'closed'
export type InviteState = 'apply' | 'applied' | 'approved' | 'rejected' | 'closed' | 'declined'

/**
 * ✏️ 정기 개선 2027-01-01 05:35 — 새로 추가: 근무자 대화방 '📣 새 모집' 말풍선 아래 버튼 하나.
 * 지원 전 → 파란 '지원하러 가기 ›' (공고 지원 칸으로) · 지원함/확정 → 흰 칸 + 초록 ✓ · 끝난 모집 → 회색 '다른 공고 보기 ›'
 * 0.25초 톡 (움직임 줄이기면 없음) · 누르면 0.15초 살짝 작아짐
 */
function InviteAction({ jobId, state, coHref }: { jobId: string; state: InviteState; coHref: string }) {
  const pop = 'animate-pop [animation-duration:250ms] motion-reduce:animate-none'
  // ✏️ 정기 개선 2027-01-01 07:35: 지원 전이면 '지원하러 가기 ›' 옆에 '이번엔 어려워요' (한 번 누르면 그 회사 담당자에게 알림 · 담당자는 다음 알림 때 이 사람을 처음부터 뺌)
  //   예전: if (state === 'apply') return (<Link … data-invite-act="apply">지원하러 가기 ›</Link>) — 파란 버튼은 그대로, 오른쪽에 회색 버튼만 더함
  if (state === 'apply')
    return (
      <div className="mt-1.5 flex max-w-[78vw] flex-wrap items-center gap-1.5 sm:max-w-md" data-invite-row>
        <Link href={`/jobs/${jobId}#apply`} className={`chip-primary h-9 px-3.5 text-[13px] transition duration-150 active:scale-95 ${pop}`} data-invite-act="apply">
          지원하러 가기 ›
        </Link>
        <form action={declineInvite.bind(null, jobId)}>
          <SubmitButton
            className={`chip h-9 px-3.5 text-[13px] text-sub transition duration-150 active:scale-95 ${pop} [animation-delay:60ms]`}
            pendingText="알리는 중…"
            track="모집 알림 · 이번엔 어려워요"
          >
            <span data-invite-no>이번엔 어려워요</span>
          </SubmitButton>
        </form>
      </div>
    )
  // ✏️ 정기 개선 2027-01-01 07:35 — 새로 추가: 이번엔 어렵다고 알린 뒤 — 회색 칸 + 체크 그려짐 · 마음이 바뀌면 '그래도 지원 ›'
  if (state === 'declined')
    return (
      <div className={`mt-1.5 flex max-w-[78vw] items-center gap-2 rounded-2xl bg-white py-1.5 pr-1.5 pl-1.5 text-[13px] shadow-sm ring-1 ring-line sm:max-w-md ${pop}`} data-invite-act="declined">
        <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-mute/15 text-sub">
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw motion-reduce:animate-none motion-reduce:[stroke-dashoffset:0]" />
          </svg>
        </span>
        <span className="min-w-0 truncate font-semibold text-sub">이번엔 어렵다고 알렸어요</span>
        <Link href={`/jobs/${jobId}#apply`} className="shrink-0 rounded-full px-2.5 py-1 text-[12px] font-bold text-brand transition duration-150 active:scale-95" data-invite-undo>
          그래도 지원 ›
        </Link>
      </div>
    )
  if (state === 'applied' || state === 'approved')
    return (
      <Link
        href={state === 'approved' ? '/me' : `/jobs/${jobId}`}
        className={`mt-1.5 flex max-w-[78vw] items-center gap-2 rounded-2xl bg-white py-1.5 pr-3.5 pl-1.5 text-[13px] font-bold text-ink shadow-sm ring-1 ring-emerald-200 transition duration-150 active:scale-95 sm:max-w-md ${pop}`}
        data-invite-act={state}
      >
        <span aria-hidden className="grid size-6 shrink-0 place-items-center rounded-full bg-emerald-500 text-white">
          <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
        <span className="min-w-0 truncate">{state === 'approved' ? '확정됐어요 · 내 근무 보기 ›' : '지원했어요 · 결과를 기다려요'}</span>
      </Link>
    )
  return (
    <Link href={coHref} className={`chip mt-1.5 h-9 px-3.5 text-[13px] text-sub transition duration-150 active:scale-95 ${pop}`} data-invite-act={state}>
      {state === 'rejected' ? '이번 모집은 끝났어요' : '모집이 끝났어요'} · 다른 공고 보기 ›
    </Link>
  )
}

/**
 * 담당자가 보낸 바로 가기 버튼 (말풍선 아래). 근무자: 누르면 그 화면으로 · 담당자: 어떻게 보이는지만 (누를 수 없음)
 */
const CLOCK_KEYS = ['clock-in', 'clock-out']

// ✏️ 정기 개선 2026-12-18 06:35: done 추가 · 예전: function ChatButtons({ buttons, live, clock }: { buttons: ChatButton[]; live: boolean; clock?: React.ReactNode })
function ChatButtons({ buttons, live, clock, done }: { buttons: ChatButton[]; live: boolean; clock?: React.ReactNode; done?: ReadonlySet<string> }) {
  // 근무 시작·종료 버튼이 둘 다 있어도 진짜 근무 버튼은 한 번만
  const shown = clock ? buttons.filter((b, i) => !CLOCK_KEYS.includes(b.key) || buttons.findIndex((x) => CLOCK_KEYS.includes(x.key)) === i) : buttons
  // ✏️ 정기 개선 2026-12-18 06:35 (새로 추가): 이미 한 일 (계좌·사진·서명·근무시간 답) — 무엇을 했는지 + 다시 누르면 할 수 있는 것
  const doneOf = (key: string) => (done?.has(key) && key in DONE_TEXT ? DONE_TEXT[key as DoneKey] : null)
  return (
    <div className={`mt-1.5 flex max-w-[78vw] flex-col gap-1.5 sm:max-w-md ${live ? 'items-start' : 'items-end'}`}>
      {shown.map((b) =>
        clock && CLOCK_KEYS.includes(b.key) ? (
          <div key={b.key}>{clock}</div>
        ) : live && doneOf(b.key) ? (
          // ✏️ 정기 개선 2026-12-18 06:35 (새로 추가): 근무자 — 이미 한 일은 흰 버튼 + 초록 ✓ (눌러서 다시 보기·바꾸기는 그대로)
          <Link
            key={b.key}
            href={b.href}
            data-chat-button={b.key}
            data-chat-done
            title={b.label}
            className="flex animate-pop items-center gap-2 rounded-2xl bg-white py-2 pr-3.5 pl-2 text-[14px] font-bold text-ink shadow-sm ring-1 ring-emerald-200 transition active:scale-95"
          >
            <span aria-hidden className="grid size-6 shrink-0 animate-pop place-items-center rounded-full bg-emerald-500 text-white [animation-duration:250ms] [animation-delay:120ms] motion-reduce:animate-none">
              <svg viewBox="0 0 24 24" className="size-3.5" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round">
                <path d="M5 12.5l4.5 4.5L19 7.5" />
              </svg>
            </span>
            <span className="min-w-0 truncate">{doneOf(b.key)!.worker}</span>
            <span className="shrink-0 text-[13px] font-semibold text-mute">
              {doneOf(b.key)!.again} <span aria-hidden>›</span>
            </span>
          </Link>
        ) : live ? (
          <Link
            key={b.key}
            href={b.href}
            data-chat-button={b.key}
            className="flex animate-pop items-center gap-2 rounded-2xl bg-brand-600 py-2.5 pr-3.5 pl-3 text-[15px] font-bold text-white shadow-sm transition active:scale-95"
          >
            <Icon name={b.icon} className="shrink-0 text-lg" />
            <span className="min-w-0 truncate">{b.label}</span>
            <span aria-hidden className="shrink-0 opacity-80">›</span>
          </Link>
        ) : (
          <span
            key={b.key}
            data-chat-button={b.key}
            title={doneOf(b.key) ? '근무자가 이미 했어요 · 근무자 화면에서는 누르는 버튼으로 보여요' : '근무자 화면에서는 누르는 버튼으로 보여요'} // ✏️ 정기 개선 2026-12-18 06:35: 이미 했으면 앞에 한 줄 · 예전: 늘 같은 글
            className="flex items-center gap-2 rounded-2xl bg-white py-2 pr-3.5 pl-3 text-sm font-bold text-brand-700 ring-1 ring-brand-200"
          >
            <Icon name={b.icon} className="shrink-0" />
            <span className="min-w-0 truncate">{b.label}</span>
            {/* ✏️ 정기 개선 2026-12-18 06:35: 근무자가 이미 했으면 '버튼' 대신 초록 '✓ 등록함/올림/서명 끝/답함' · 예전: 늘 '버튼' */}
            {doneOf(b.key) ? (
              <span data-chat-done className="shrink-0 animate-pop rounded bg-emerald-50 px-1 text-[10px] font-bold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none">
                ✓ {doneOf(b.key)!.admin}
              </span>
            ) : (
              <span className="shrink-0 rounded bg-brand-50 px-1 text-[10px] font-bold text-brand-600">버튼</span>
            )}
          </span>
        ),
      )}
    </div>
  )
}

/** 지운 메시지 자리 (대화 흐름은 그대로 두고 글은 보이지 않음) */
export function DeletedBubble({ body, mine }: { body: string; mine: boolean }) {
  return (
    <p data-deleted-msg className={`flex items-center gap-1.5 rounded-2xl bg-white/70 px-3.5 py-2.5 text-[14px] text-mute ring-1 ring-line ${mine ? 'rounded-br-md' : 'rounded-bl-md'}`}>
      <svg viewBox="0 0 24 24" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth={1.9} strokeLinecap="round" aria-hidden>
        <circle cx="12" cy="12" r="8.5" />
        <path d="M6 18L18 6" />
      </svg>
      {deletedText(body)}
    </p>
  )
}
