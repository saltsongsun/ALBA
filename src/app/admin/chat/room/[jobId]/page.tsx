import type { Metadata } from 'next'
import Link from 'next/link'
import Icon from '@/components/Icon'
import { notFound } from 'next/navigation'
import { joinRoom, leaveRoom, sendRoom } from '@/app/actions/room'
import AutoRefresh from '@/components/AutoRefresh'
import ChatComposer, { ScrollToEnd } from '@/components/ChatComposer'
import Empty from '@/components/Empty'
import Flash from '@/components/Flash'
import ReadSync from '@/components/ReadSync'
import { RoomMembersInfo, RoomMessages, RoomPinned } from '@/components/Room'
import { companyJob, jobInMyOtherCompany } from '@/lib/company'
import OtherCompanyJob from '@/components/OtherCompanyJob'
import { adminJoined, markRoomRead, pinnedReads, roomMembers, roomMessages, roomOpen, roomPinned, roomReads } from '@/lib/room'
import { ConfirmSubmit, SubmitButton } from '@/components/ui'
import { requireAdmin } from '@/lib/session'
import { fmtDate, fmtDateRange, hhmm, kstAt, kstDate } from '@/lib/time' // ✏️ 정기 개선 2027-01-02 09:35: kstDate 추가 · 예전: fmtDate, fmtDateRange, hhmm, kstAt
import { dayStart, jobDay } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 그날 시간 (새로 추가)
// ✏️ 정기 개선 2027-01-02 09:35 — 새로 추가: '📋 공고 내용으로 공지 쓰기' (공고에 적힌 시간·집결·복장·준비물·현장 담당)
import RoomFactsFill from '@/components/RoomFactsFill'
import { todayCrew } from '@/lib/todayCrew' // ✏️ 정기 개선 2027-01-02 13:35 (새로 추가): 방 머리 '● 오늘 · 근무 중 n · 미출근 n명' (이 회사 것만)
import { scheduleText } from '@/lib/docs'
import { phoneFmt } from '@/lib/format'

export const metadata: Metadata = { title: '단체방' }

/** 같은 근무 단체방 (관리자): 이 회사 공고만. 글을 '공지로 고정'할 수 있음 */
export default async function AdminRoomPage(props: PageProps<'/admin/chat/room/[jobId]'>) {
  const admin = await requireAdmin()
  const [{ jobId }, sp] = await Promise.all([props.params, props.searchParams])
  const job = await companyJob(admin, jobId)
  if (!job) {
    // 내가 맡은 다른 회사의 단체방이면 (알림으로 열었을 때): 그 회사로 바꿔서 열기
    const other = await jobInMyOtherCompany(admin, jobId)
    if (!other) notFound()
    return <OtherCompanyJob title="다른 회사 단체방이에요" company={other} now={admin.companyName} open={`/admin/chat/room/${jobId}`} />
  }
  // 관리자는 '공고를 올린 사람 + 방에 들어온 사람'만 참여 — 참여 전에는 읽기만 (읽음 표시도 남기지 않아 참여로 치지 않음)
  const joined = await adminJoined(job, admin.id)
  const creator = job.created_by === admin.id
  const [messages, members, pinned, readMap] = await Promise.all([roomMessages(job.id), roomMembers(job), roomPinned(job.id), roomReads(job.id), joined ? markRoomRead(job.id, admin.id) : null])
  const open = roomOpen(job)
  const reads = pinned?.pinned_at ? await pinnedReads(job.id, pinned.pinned_at, members.workers) : undefined
  // 아직 대화가 없는 방: 첫 안내를 눌러서 채움 (여러 개를 이어 누르면 한 메시지로 · 고쳐서 보낼 수 있음) — 시작 전일 때만 집합 시각
  const firstNotes =
    messages.length === 0
      ? [
          `안녕하세요, 담당자 ${admin.name}입니다.`,
          // ✏️ 사용자 요청 2026-12-21 (날짜별 근무시간): 첫날 시간 (예전: kstAt(job.start_date, job.start_time) · hhmm(job.start_time))
          ...(dayStart(job, job.start_date).getTime() > Date.now() ? [`${fmtDate(job.start_date)} ${hhmm(jobDay(job, job.start_date).start_time)}까지 와 주세요.`] : []),
          '궁금한 점은 여기에 남겨 주세요.',
        ]
      : []
  // ✏️ 정기 개선 2027-01-02 09:35 — 새로 추가: '📋 공고 내용으로 공지 쓰기' — 이 회사 공고(companyJob로 확인한 job)에 적힌 것만 · 빈 칸은 빼고
  //   공고 탭 공지(Announce '📋 공고 내용 넣기')와 같은 줄 모양 · 시간 말고 적힌 게 하나도 없으면 버튼 없음 · 하루짜리 공고는 첫 줄에 '오늘/내일 M/D'
  const factItems = (
    [
      ['시간', scheduleText(job)],
      ['집결', job.meeting_point?.trim()],
      ['복장', job.dress_code?.trim()],
      ['준비물', job.supplies?.trim()],
      // 이름이 '담당'·'현장 담당'뿐이면 '· 현장 담당 담당 010…'처럼 겹치지 않게 빼요 (근무자 공고 화면 mgrName과 같은 규칙 · '김담당'은 그대로)
      ['현장 담당', [(job.manager_name ?? '').trim().replace(/^(현장\s*)?담당(자)?(\s+|$)/, '').trim(), phoneFmt(job.manager_phone)].filter(Boolean).join(' ')],
    ] as [string, string | null | undefined][]
  ).filter((f): f is [string, string] => !!f[1])
  const canFill = open && factItems.some(([k]) => k !== '시간')
  const factLines = factItems.map(([k, v]) => `· ${k} ${v}`).join('\n')
  const todayKst = kstDate()
  // ✏️ 정기 개선 2027-01-02 13:35 — 새로 추가: 오늘이 이 공고 기간이면 방 머리에 오늘 출근 상태 한 줄 (todayCrew: 이 회사 company_id 공고·지원·기록만 · 이 공고만 셈)
  //   미출근 = 확정 · 고른 날에 오늘 포함 · 시작 시각 지남 · 오늘 기록 없음 (관리자 홈·문의함 '미출근'과 같은 기준) · 못 읽으면 줄 없음
  const roomToday = await (async () => {
    if (job.status === 'cancelled' || todayKst < job.start_date || todayKst > job.end_date) return null
    const crew = await todayCrew(admin.companyId, todayKst)
    const nowMs = Date.now()
    const n = { working: 0, done: 0, absent: 0, before: 0 }
    for (const c of crew.values()) {
      const a = c.apps.find((x) => x.job?.id === job.id)
      if (!a?.job || (a.available_dates && !a.available_dates.includes(todayKst))) continue
      const t = c.atts.find((x) => x.job_id === job.id)
      if (t) {
        if (t.clock_out) n.done++
        else if (t.clock_in) n.working++
        continue
      }
      if (kstAt(todayKst, jobDay(a.job, todayKst).start_time).getTime() > nowMs) n.before++
      else n.absent++
    }
    return n.working + n.done + n.absent + n.before > 0 ? n : null
  })()
  const factDay =
    job.start_date !== job.end_date
      ? ''
      : job.start_date === todayKst
        ? `오늘 ${fmtDate(job.start_date)} `
        : job.start_date === kstDate(new Date(Date.now() + 86_400_000))
          ? `내일 ${fmtDate(job.start_date)} `
          : `${fmtDate(job.start_date)} `
  const factText = `${factDay}근무 안내예요.\n${factLines}`
  const factNames = factItems.map(([k]) => k).join('·')

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Flash m={sp.m} floating />
      <AutoRefresh seconds={5} quiet pulse={`/api/pulse?s=room&id=${job.id}`} />
      <ScrollToEnd count={messages.length} />
      <ReadSync tag={`room-${job.id}`} />
      <div className="flex items-center justify-between gap-2">
        <Link href="/admin/chat" className="tap text-sm font-semibold text-sub" transitionTypes={['nav-back']}>
          ← 문의 목록
        </Link>
        <span className="flex shrink-0 items-center gap-1.5">
          {/* 나가기는 위 줄에 (제목 줄이 두 줄로 밀리지 않게) · 공고를 올린 관리자는 늘 참여 */}
          {joined && !creator && (
            <form action={leaveRoom.bind(null, job.id)} data-room-leave>
              <ConfirmSubmit className="chip h-8 px-3 text-xs" confirmText="한 번 더 누르면 나가요">
                나가기
              </ConfirmSubmit>
            </form>
          )}
          <a href={`/admin/chat/room/${job.id}/export`} download className="chip h-8 px-3 text-xs" data-chat-export>
            <Icon name="download" className="text-mute" /> 대화 저장
          </a>
        </span>
      </div>
      <div className="flex items-end justify-between gap-2">
        <div className="min-w-0">
          <h1 className="truncate text-xl font-extrabold">👥 {job.title}</h1>
          <p className="text-sm text-sub">{fmtDateRange(job.start_date, job.end_date)} · 확정자 단체방</p>
        </div>
        <Link href={`/admin/jobs/${job.id}`} className="shrink-0 text-sm font-semibold text-brand-600">
          공고 관리 →
        </Link>
      </div>
      {/* ✏️ 정기 개선 2027-01-02 13:35 — 새로 추가: 오늘 출근 상태 한 줄 ('● 오늘' 0.25초 톡 · 숫자를 누르면 출퇴근 탭에서 그 상태인 사람만 · 0은 흐리게 · 누를 때 0.15초 살짝 작아짐, 움직임 줄이기면 없음) */}
      {roomToday && (
        <p className="flex min-w-0 flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-semibold" data-room-today-row>
          <span className="inline-flex shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 text-emerald-600 motion-reduce:animate-none">
            <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />
            오늘
          </span>
          <Link
            href={`/admin/jobs/${job.id}?tab=att&date=${todayKst}&st=working#att-stats`}
            data-room-today-go="working"
            className={`shrink-0 whitespace-nowrap underline decoration-dotted underline-offset-4 transition-transform duration-150 active:scale-95 motion-reduce:transition-none ${roomToday.working ? 'text-emerald-700' : 'text-sub opacity-45'}`}
          >
            근무 중 {roomToday.working}
          </Link>
          {roomToday.absent > 0 && (
            <Link
              href={`/admin/jobs/${job.id}?tab=att&date=${todayKst}&st=absent#att-stats`}
              data-room-today-go="absent"
              className="shrink-0 whitespace-nowrap text-rose-600 underline decoration-dotted underline-offset-4 transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
            >
              미출근 {roomToday.absent}명
            </Link>
          )}
          {roomToday.before > 0 && (
            <span className="shrink-0 whitespace-nowrap text-sub" data-room-today-before>
              출근 전 {roomToday.before}
            </span>
          )}
          {roomToday.done > 0 && (
            <span className="shrink-0 whitespace-nowrap text-mute" data-room-today-done>
              퇴근 {roomToday.done}
            </span>
          )}
        </p>
      )}
      {/* 참여 전: 읽기만 · 참여하면 알림·안 읽은 수·@부르기 대상 */}
      {!joined && (
        <div className="flex items-center gap-3 rounded-2xl bg-brand-50 px-4 py-3 ring-1 ring-brand-100" data-room-join>
          <p className="min-w-0 flex-1 text-sm text-brand-700">
            <b className="block">이 단체방에 참여하지 않았어요</b>
            <span className="text-[13px] text-sub">참여하면 새 메시지 알림을 받아요</span>
          </p>
          <form action={joinRoom.bind(null, job.id)}>
            <SubmitButton className="btn-primary btn-sm shrink-0" pendingText="참여 중…">
              참여하기
            </SubmitButton>
          </form>
        </div>
      )}
      <RoomMembersInfo workers={members.workers} admins={members.admins} worker={false} />
      {/* ✏️ 정기 개선 2027-01-02 09:35: 고정 공지가 없고 대화가 있으면 그 자리에 '📌 고정된 공지가 없어요 · 📋 공고 내용 넣기' (예전: 고정 공지 줄만) */}
      {pinned ? <RoomPinned msg={pinned} jobId={job.id} canUnpin reads={reads} /> : canFill && messages.length > 0 && <RoomFactsFill variant="slot" text={factText} lines={factLines} items={factNames} />}
      {/* 예전: {pinned && <RoomPinned msg={pinned} jobId={job.id} canUnpin reads={reads} />} */}
      {messages.length === 0 ? (
        <Empty icon="📢" title="아직 대화가 없어요">
          집합 장소·복장 같은 안내를 올리고 &lsquo;공지로 고정&rsquo;해 보세요
          {/* ✏️ 정기 개선 2027-01-02 09:35 — 새로 추가: 빈 안내 카드 안 '📋 공고 내용으로 공지 쓰기' 버튼 (안내 글은 그대로) */}
          {canFill && <RoomFactsFill variant="empty" text={factText} lines={factLines} items={factNames} />}
        </Empty>
      ) : (
        <RoomMessages messages={messages} viewerId={admin.id} jobId={job.id} moderator members={members} reads={readMap} />
      )}
      <div data-vv="end" className="sticky bottom-[calc(var(--tabbar-space)+6px-var(--vv,0px))] z-10 pt-2 sm:bottom-4">
        {open ? (
          <ChatComposer
            action={sendRoom.bind(null, job.id)}
            placeholder="모두에게 보낼 메시지"
            quickReplies={firstNotes}
            mentions={[...members.workers, ...members.admins.filter((p) => p.id !== admin.id).map((p) => ({ ...p, admin: true }))]}
            extra={
              // ✏️ 정기 개선 2027-01-02 09:35: 켜지면 연한 파랑 알약 + 📌 톡 (0.2초 색 · 움직임 줄이기면 색만) — 글·체크 칸은 그대로
              //   예전: <label className="flex items-center gap-2 px-2 text-sm text-sub"> … 📌 공지로 고정 (방 맨 위에 보여요)
              <label
                className="flex w-fit items-center gap-2 rounded-full px-2 py-1 text-sm text-sub transition-colors duration-200 has-[:checked]:bg-brand-50 has-[:checked]:font-semibold has-[:checked]:text-brand-700 [&:has(:checked)>[data-pin-mark]]:animate-pop"
                data-room-pin
              >
                <input type="checkbox" name="pin" className="size-4 accent-brand-600" />
                <span data-pin-mark className="inline-block">
                  📌
                </span>{' '}
                공지로 고정 (방 맨 위에 보여요)
              </label>
            }
          />
        ) : (
          <p className="card text-center text-sm text-sub">행사가 끝나고 7일이 지나 대화가 닫혔어요. 대화 저장은 할 수 있어요.</p>
        )}
      </div>
    </div>
  )
}
