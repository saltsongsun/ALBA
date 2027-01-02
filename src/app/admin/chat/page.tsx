import Icon from '@/components/Icon'
import type { Metadata } from 'next'
import Link from 'next/link'
import AutoRefresh from '@/components/AutoRefresh'
import Avatar from '@/components/Avatar'
import Empty from '@/components/Empty'
import { db, must } from '@/lib/db'
import { phoneFmt } from '@/lib/format'
import { requireAdmin } from '@/lib/session'
import { isDeleted } from '@/lib/deleted'
import { plainBody } from '@/lib/stickers'
import { adminRooms, roomEnded, pinnedReadCounts } from '@/lib/room' // ✏️ 정기 개선 2027-01-02 11:35: pinnedReadCounts 추가 (예전: import { adminRooms, roomEnded } from '@/lib/room')
import { fmtDateRange } from '@/lib/time'
import { fmtDate, kstDate, kstTime } from '@/lib/time'
import Flash from '@/components/Flash'
import SearchInput from '@/components/SearchInput'
import { ConfirmSubmit, ShareButton, SubmitButton } from '@/components/ui'
import { markAllInquiriesRead } from '@/app/actions/chat'
import { switchCompany } from '@/app/actions/company'
import { oldestUnreadAt, otherCompaniesUnread, soleUnreadThread } from '@/lib/data' // ✏️ 정기 개선 2026-12-30 19:35: oldestUnreadAt 더함 (예전: otherCompaniesUnread, soleUnreadThread)
import { ASK_INVOICE, askTag, isQuietNotice, needsReply, paidAfterAsk, SIGNAL } from '@/lib/signals'
// ✏️ 정기 개선 2026-12-12 11:35: 문의 줄마다 '오늘 근무' 한 줄 (대화 머리와 같은 기준) · '오늘 근무' 거르기
import { todayCrew } from '@/lib/todayCrew'
import { todayWorkLine, type WorkLine, type WorkMsg } from '@/lib/todayWork'
// ✏️ 정기 개선 2026-12-28 11:35: 찾기 아래 '내 다른 회사 대화에서도 찾았어요' 카드 (맡은 다른 회사 · 이름·번호로만)
import SearchOtherCo, { otherCoThreads } from './SearchOtherCo'
import { companyInitial, companyParts } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-30 19:35: '다른 회사 새 문의' 칩에 회사 첫 글자 · 짧은 이름
import HomeCountGo from '@/components/HomeCountGo' // ✏️ 정기 개선 2027-01-02 12:35: 오늘 방 카드 '미출근 n' → 그 행사 출퇴근 탭 미출근만 (새로 추가)
import { kstAt } from '@/lib/time' // ✏️ 정기 개선 2027-01-02 12:35 (새로 추가)
import { jobDay } from '@/lib/pay' // ✏️ 정기 개선 2027-01-02 12:35: 그날 시작 시각 (새로 추가)

export const metadata: Metadata = { title: '문의' }

type Row = {
  id: number
  thread_user_id: string
  from_admin: boolean
  body: string
  created_at: string
  read_at: string | null
  job_id?: string | null
  user: { id: string; name: string; phone: string; photo_at: string | null; member_type?: string | null } | null
}

// ✏️ 정기 개선 2026-12-28 11:35 — 새 함수: 찾은 글자를 옅은 노란 바탕으로 (공고 목록 찾기와 같은 모양)
//   이름·찾은 말 줄에서 왜 나왔는지 바로 보이게 · 0.25초 서서히 나타남 (움직임 줄이기면 그대로)
function Hit({ text, term }: { text: string; term: string }) {
  const i = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      {/* 글자처럼 이어 붙임 (한 줄 끝에서 잘려도 표시가 통째로 사라지지 않게) · 0.25초 서서히 나타남 */}
      <mark className="animate-[pop_0.25s_ease-out_both] rounded-[3px] bg-amber-100 px-px text-inherit motion-reduce:animate-none" data-hit>
        {text.slice(i, i + term.length)}
      </mark>
      {text.slice(i + term.length)}
    </>
  )
}

// ✏️ 정기 개선 2026-12-28 11:35 — 새 함수: 긴 메시지에서 찾은 말이 뒤쪽에 있으면 찾은 말 앞 8자 근처부터 보여 줌
//   (360px 한 줄에서 잘려 안 보이는 일 없게 · 앞은 '…' · 앞쪽 12자 안에 있으면 처음부터 그대로)
//   앞 8자가 낱말 한가운데서 시작하면 그 안의 다음 낱말부터 (예: '…혹시 주차장664' · '…[버튼] 서류 서명하러')
function nearHit(text: string, low: string) {
  const i = low ? text.toLowerCase().indexOf(low) : -1
  if (i <= 12) return text
  let s = i - 8
  if (!/\s/.test(text[s - 1])) {
    const sp = text.slice(s, i).search(/\s/)
    if (sp >= 0) s += sp + 1
  }
  return `…${text.slice(s)}`
}

// ✏️ 정기 개선 2026-12-30 19:35 — 새로 추가: '다른 회사 새 문의' 칩의 기다린 시간 (가장 오래된 새 문의 기준 · 분) · 시각이 없거나 미래면 0
function waitedMin(oldest: string | null | undefined): number {
  const t = oldest ? Date.parse(oldest) : NaN
  return Number.isFinite(t) ? Math.max(0, Math.floor((Date.now() - t) / 60_000)) : 0
}
// 60분 이상만 씀: '1시간째' … '23시간째' · 하루가 넘으면 '1일째'
const waitedText = (min: number) => (min >= 1440 ? `${Math.floor(min / 1440)}일째` : `${Math.floor(min / 60)}시간째`)

export default async function AdminChatList(props: PageProps<'/admin/chat'>) {
  const admin = await requireAdmin()
  const sp = await props.searchParams
  const onlyUnread = sp.unread === '1'
  // '답장 전'만 모아 보기 (읽었지만 아직 답하지 않은 문의)
  const onlyNoReply = !onlyUnread && sp.noreply === '1'
  // ✏️ 정기 개선 2026-12-12 11:35: '오늘 근무'만 모아 보기 (이 회사에서 오늘 근무하는 사람의 문의 · 미출근부터)
  const onlyToday = !onlyUnread && !onlyNoReply && sp.today === '1'
  const today = kstDate()
  // ✏️ 정기 개선 2026-12-12 11:35: 이 회사에서 오늘 근무하는 사람 (확정 · 오늘 공고 · 오늘 출근 기록) — 아래 목록 읽기와 함께 출발
  const crewP = todayCrew(admin.companyId, today)
  // ✏️ 정기 개선 2026-12-28 11:35: 찾는 말이 있으면 내 다른 회사 문의 대화에서도 이름·번호로 찾기 — 아래 읽기와 함께 출발 (못 읽으면 칸 없음)
  const otherCoP = typeof sp.q === 'string' && sp.q.trim() ? otherCoThreads(admin, sp.q.trim().slice(0, 50)).catch(() => null) : Promise.resolve(null)
  // 단체방 목록 · 1:1 문의 · 지금 근무 중인 사람을 한 번에 출발 (예전에는 단체방을 다 읽은 뒤에야 문의를 읽기 시작했음)
  const [{ rooms, senderName, pinReads }, rows, workingIds, otherCos] = await Promise.all([ // ✏️ 정기 개선 2027-01-02 11:35: pinReads 추가 (예전: const [{ rooms, senderName }, rows, workingIds, otherCos] = …)
    adminRooms(admin.companyId, admin.id).then(async (rooms) => {
      // ✏️ 정기 개선 2027-01-02 11:35: 진행 중인 방의 고정 공지 읽음 수 (이 회사 방만 · 못 읽으면 빈 값 → 칩 없음) — 아래 이름 읽기와 함께 출발
      const pinReadsP = pinnedReadCounts(admin.companyId, rooms.filter((r) => !roomEnded(r)).map((r) => r.id)).catch(() => new Map<string, { seen: number; total: number }>())
      // 단체방 마지막 말을 쓴 사람 이름 (나는 '나')
      const lastSenders = [...new Set(rooms.map((r) => r.last?.sender_id).filter((id): id is string => !!id && id !== admin.id))]
      const senderName = new Map(
        lastSenders.length ? (((await db().from('users').select('id, name').in('id', lastSenders)).data ?? []) as { id: string; name: string }[]).map((u) => [u.id, u.name]) : [],
      )
      return { rooms, senderName, pinReads: await pinReadsP } // ✏️ 정기 개선 2027-01-02 11:35: pinReads 추가 (예전: return { rooms, senderName })
    }),
    // 최근 메시지에서 근무자별 대화방을 모음: 근무자가 쓴 글과 우리가 보낸 글을 따로 받아 옴
    // (한꺼번에 보낸 확정·공지 같은 안내가 수백 개여도 근무자 문의가 최근 1000개 밖으로 밀려나지 않게)
    Promise.all(
      [false, true].map((fromAdmin) =>
        db()
          .from('messages')
          .select('id, thread_user_id, from_admin, body, created_at, read_at, job_id, user:users!messages_thread_user_id_fkey(id, name, phone, photo_at, member_type)')
          .eq('company_id', admin.companyId)
          .eq('from_admin', fromAdmin)
          .order('created_at', { ascending: false })
          .limit(1000)
          .then((r) => must(r) as unknown as Row[]),
      ),
    ).then(([mine, ours]) => [...mine, ...ours].sort((a, b) => b.created_at.localeCompare(a.created_at))),
    // 지금 이 회사에서 근무 중인 사람 (오늘 근무를 시작했고 아직 끝내지 않음 · 이 회사 기록만)
    db()
      .from('attendance')
      .select('user_id, clock_out')
      .eq('company_id', admin.companyId)
      .eq('work_date', today)
      .is('clock_out', null)
      .limit(2000)
      .then(
        (r) => ((r.data ?? []) as { user_id: string; clock_out: string | null }[]).filter((a) => !a.clock_out).map((a) => a.user_id),
        () => [] as string[],
      ),
    // 여러 회사를 맡은 관리자: 다른 회사에 온 새 문의 수 (맡은 회사만 · 회사 이름과 수만, 글 내용은 읽지 않음)
    // 그 회사에 새 문의가 한 사람뿐이면 회사를 바꾸며 그 대화를 바로 엶 (정기 개선 2026-11-22 12:35)
    admin.companies.length > 1
      ? otherCompaniesUnread(admin.companies, admin.companyId).then(
          // ✏️ 정기 개선 2026-12-30 19:35: 그 회사에서 가장 오래 기다린 새 문의 시각도 같이 (oldestUnreadAt: 그 회사 글의 시각만 · 내용은 안 읽음)
          //   예전: ({ ...c, open: await soleUnreadThread(c.id).catch(() => null) })
          (list) =>
            Promise.all(
              list.map(async (c) => {
                const [open, oldest] = await Promise.all([soleUnreadThread(c.id).catch(() => null), oldestUnreadAt(c.id).catch(() => null)])
                return { ...c, open, oldest }
              }),
            ),
          () => [] as { id: string; name: string; n: number; open: string | null; oldest: string | null }[],
        )
      : ([] as { id: string; name: string; n: number; open: string | null; oldest: string | null }[]),
  ])
  // 대화마다: 사람이 직접 쓴 마지막 글(근무자 글 · 담당자가 직접 쓴 답장) · 자동 안내 수
  // 목록은 직접 쓴 마지막 글로 줄 세우고 미리보기도 그 글로 (자동 안내가 나중에 와도 위로 올라오지 않게)
  // 자동 안내만 있는 대화는 맨 아래 '알림만 보낸 대화'로 접어 둠
  // pays: '💸 급여 지급' 안내 — 급여 문의 뒤에 지급했으면 답한 것으로 ('✓ 지급함' · 답장 전에서 빠짐)
  const threads = new Map<string, { last: Row; real: Row | null; unread: number; auto: number; user: Row['user']; pays: Row[] }>()
  for (const r of rows) {
    const t = threads.get(r.thread_user_id) ?? threads.set(r.thread_user_id, { last: r, real: null, unread: 0, auto: 0, user: null, pays: [] }).get(r.thread_user_id)!
    t.user ??= r.user
    if (!r.from_admin && !r.read_at) t.unread++
    if (r.from_admin && r.body.startsWith(SIGNAL.paid)) t.pays.push(r)
    if (isQuietNotice(r)) t.auto++
    else t.real ??= r
  }
  // 근무자 정보는 그 대화의 어느 글에서든 (글마다 같은 사람)
  const every = [...threads.values()].filter((t) => t.user).map((t) => ({ ...t, last: { ...t.last, user: t.user } }))
  // 직접 쓴 글이 있는 대화 (그 글이 최근인 순서)
  const all = every
    .filter((t) => t.real)
    .map((t) => ({ last: { ...t.real!, user: t.user }, unread: t.unread, paid: paidAfterAsk(t.real!, t.pays) }))
    .sort((a, b) => b.last.created_at.localeCompare(a.last.created_at))
  // 우리가 보낸 자동 안내만 있는 대화 (근무자가 답하면 위로 올라감)
  const autoOnly = every.filter((t) => !t.real)
  // 지금 이 회사에서 근무 중인 사람 (사진 옆 초록 점 — 현장에서 온 문의를 먼저 보게)
  const inThreads = new Set(all.map((t) => t.last.thread_user_id))
  const workingNow = new Set(workingIds.filter((id) => inThreads.has(id)))
  // ✏️ 정기 개선 2026-12-12 11:35: 문의한 사람 중 오늘 이 회사 근무자 → 대화 머리와 같은 '오늘 근무' 한 줄 (미출근·출근 전·근무 중·퇴근)
  //   근무일을 고른 사람은 그 날만 · '늦어요'를 보냈으면 도착 시각도 (이 회사로 온 글만 · rows가 이미 이 회사 것)
  const crew = await crewP
  // ✏️ 정기 개선 2027-01-02 12:35 — 새로 추가: 오늘 방 카드 '미출근 n' (공고별)
  //   이 회사 오늘 근무 (todayCrew: company_id 확인 · 확정자만) 중 그날 시작 시각이 지났는데 오늘 출퇴근 기록이 없는 사람 — 관리자 홈 '미출근'과 같은 기준
  //   (근무일을 고른 사람은 그 날만)
  const absentByJob = new Map<string, number>()
  {
    const nowMs = Date.now()
    for (const c of crew.values()) {
      for (const a of c.apps) {
        const j = a.job
        if (!j || (a.available_dates && !a.available_dates.includes(today))) continue
        if (kstAt(today, jobDay(j, today).start_time).getTime() > nowMs) continue
        if (c.atts.some((x) => x.job_id === j.id)) continue
        absentByJob.set(j.id, (absentByJob.get(j.id) ?? 0) + 1)
      }
    }
  }
  const todayOf = new Map<string, WorkLine>()
  for (const t of all) {
    const uid = t.last.thread_user_id
    const c = crew.get(uid)
    if (!c) continue
    const msgs: WorkMsg[] = rows
      .filter((r) => r.thread_user_id === uid && kstDate(r.created_at) === today)
      .map((r) => ({ job_id: r.job_id ?? null, body: r.body, created_at: r.created_at, from_admin: r.from_admin }))
    // ✏️ 정기 개선 2026-12-17 21:35: Date.now(), { asks, userId } 더함 — 근무 중인데 종료 시각이 지났으면 '종료 안 누름'/'변경 동의 기다림' · 예전: todayWorkLine(c.apps, c.atts, msgs, today)
    const line = todayWorkLine(c.apps, c.atts, msgs, today, Date.now(), { asks: c.asks, userId: uid })
    if (line && line.state !== 'next') todayOf.set(uid, line)
  }
  // 급한 순: 미출근 → 출근 기록 없음 → 출근 전 → 근무 중 → 퇴근
  const TODAY_RANK: Record<WorkLine['state'], number> = { absent: 0, noRecord: 1, before: 2, working: 3, done: 4, next: 5 }
  // ✏️ 정기 개선 2026-12-17 21:35 — 새로 추가: 근무 중인데 종료 시각이 지나 '종료 안 누름'이면 기록 없음 다음 (처리할 일이라 출근 전·근무 중보다 위)
  const rankOf = (w: WorkLine) => (w.over === 'noEnd' ? 1.5 : TODAY_RANK[w.state])
  // ✏️ 정기 개선 2026-12-29 20:35 — 새로 추가: 상태 칸 이름 (아래 막대 segOf와 같은 기준) · 목록에서 칸마다 맨 위 사람 줄에 id → 범례를 누르면 그 줄로 바로
  const segKeyOf = (w: WorkLine) => (w.over === 'noEnd' ? 'noEnd' : w.state)
  const unreadCount = all.filter((t) => t.unread > 0).length
  // 검색: 근무자 이름 · 전화번호(숫자 3자리 이상) · 주고받은 메시지 내용 / 단체방은 공고 이름
  const term = typeof sp.q === 'string' ? sp.q.trim().slice(0, 50) : ''
  const low = term.toLowerCase()
  const digits = term.replace(/\D/g, '')
  const hitOf = new Map<string, Row>()
  if (term)
    for (const r of rows) {
      if (hitOf.has(r.thread_user_id) || isDeleted(r.body)) continue
      if (plainBody(r.body).toLowerCase().includes(low)) hitOf.set(r.thread_user_id, r)
    }
  const matches = (t: { last: Row }) =>
    !term ||
    t.last.user!.name.toLowerCase().includes(low) ||
    (digits.length >= 3 && (t.last.user!.phone ?? '').replace(/\D/g, '').includes(digits)) ||
    hitOf.has(t.last.thread_user_id)
  const found = all.filter(matches)
  // ✏️ 정기 개선 2026-12-28 11:35: 내 다른 회사 대화에서 찾은 사람 (위에서 함께 출발 · 없으면 null)
  const otherCo = term ? await otherCoP : null
  // 답장 전: 근무자가 마지막으로 보낸 글을 읽기만 하고 답하지 않은 대화 (최근 7일 · 알리기만 하는 글은 빼고) — 읽고 나면 빨간 숫자가 사라져 묻히기 쉬움
  const noReplySince = Date.now() - 7 * 86_400_000
  const noReply = (t: { last: Row; unread: number; paid?: boolean }) => !t.last.from_admin && !t.paid && t.unread === 0 && needsReply(t.last.body) && Date.parse(t.last.created_at) >= noReplySince
  const noReplyCount = found.filter(noReply).length
  // ✏️ 정기 개선 2026-12-12 11:35: '오늘 근무'로 거르면 오늘 근무자 문의만 급한 순 (같으면 최근 대화 순)
  //   (예전: const list = onlyUnread ? found.filter((t) => t.unread > 0) : onlyNoReply ? found.filter(noReply) : found)
  const todayFound = found.filter((t) => todayOf.has(t.last.thread_user_id))
  const todayAbsent = todayFound.filter((t) => todayOf.get(t.last.thread_user_id)!.state === 'absent').length
  const list = onlyUnread
    ? found.filter((t) => t.unread > 0)
    : onlyNoReply
      ? found.filter(noReply)
      : onlyToday
        ? // ✏️ 정기 개선 2026-12-17 21:35: rankOf (종료 안 누름 → 기록 없음 다음) · 예전: TODAY_RANK[….state] - TODAY_RANK[….state]
          [...todayFound].sort((a, b) => rankOf(todayOf.get(a.last.thread_user_id)!) - rankOf(todayOf.get(b.last.thread_user_id)!))
        : found
  // ✏️ 정기 개선 2026-12-29 20:35 — 새로 추가: '오늘 근무'로 거렀을 때 칸마다 맨 위 줄 (userId → 칸 이름)
  const segFirst = new Map<string, string>()
  if (onlyToday) {
    const seen = new Set<string>()
    for (const t of list) {
      const k = segKeyOf(todayOf.get(t.last.thread_user_id)!)
      if (seen.has(k)) continue
      seen.add(k)
      segFirst.set(t.last.thread_user_id, k)
    }
  }
  // 알림만 보낸 대화: 안 읽음·답장 전으로 거를 때는 숨김 (근무자 글이 없어 해당 없음) · 검색하면 거기서도 찾음
  // ✏️ 정기 개선 2026-12-12 11:35: '오늘 근무'로 거를 때도 숨김 (예전: onlyUnread || onlyNoReply ? [] : …)
  const autoShown = onlyUnread || onlyNoReply || onlyToday ? [] : autoOnly.filter(matches)
  const AUTO_MAX = 100
  const roomHits = term ? rooms.filter((r) => r.title.toLowerCase().includes(low)) : rooms
  // 아직 아무 대화도 없는 회사 (막 시작한 회사): 저장·찾기·거르기는 숨기고 빈 칸에서 다음에 할 일 하나만
  // 공고가 없으면 '첫 공고 등록' · 있으면 공고 모음 링크 공유 (근무자는 공고를 보고 앱의 '문의'로 연락)
  const nothing = !term && all.length === 0 && autoOnly.length === 0 && rooms.length === 0
  const hasJobs = nothing
    ? await db()
        .from('jobs')
        .select('id', { count: 'exact', head: true })
        .eq('company_id', admin.companyId)
        .then(
          (r) => (r.count ?? 1) > 0,
          () => true,
        )
    : true
  const qs = (unread: boolean, noreply = false) => {
    const p = new URLSearchParams()
    if (unread) p.set('unread', '1')
    else if (noreply) p.set('noreply', '1')
    if (term) p.set('q', term)
    const s = p.toString()
    return `/admin/chat${s ? `?${s}` : ''}`
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      <Flash m={sp.m} />
      <div className="flex items-start justify-between gap-2">
        <div>
          <h1 className="text-2xl font-extrabold">문의</h1>
          <AutoRefresh seconds={15} pulse="/api/pulse?s=admin-chat" />
        </div>
        {!nothing && (
          <a href="/admin/chat/export" download className="chip h-8 shrink-0 gap-1 px-3 text-xs text-sub transition active:scale-95" data-inbox-export>
            <Icon name="download" className="text-mute" /> 모든 대화 저장
          </a>
        )}
      </div>
      {/* 여러 회사를 맡았으면: 다른 회사에 온 새 문의 (회사 이름 · 수) — 누르면 그 회사로 바꾸고 문의함에 그대로 (한 사람뿐이면 그 대화로)
          회사를 바꾸는 서버 동작이 맡은 회사인지 다시 확인함 (정기 개선 2026-11-22 12:35) */}
      {otherCos.length > 0 && (
        <div className="fade-x -mx-4 -mt-1 flex items-center gap-2 overflow-x-auto px-4 [scrollbar-width:none]" data-inbox-others>
          <span className="shrink-0 text-xs font-semibold whitespace-nowrap text-sub">
            <Icon name="building" className="text-mute" /> 다른 회사 새 문의
          </span>
          {/* ✏️ 정기 개선 2026-12-30 19:35: 1시간 넘게 기다린 새 문의가 있는 회사를 앞으로 (오래 기다린 순 · 나머지는 예전 순서 그대로) · 예전: otherCos.map 순서 그대로 */}
          {otherCos
            .map((c, i) => ({ c, i, waited: waitedMin(c.oldest) }))
            .sort((a, b) => (b.waited >= 60 ? b.waited : -1) - (a.waited >= 60 ? a.waited : -1) || a.i - b.i)
            .map(({ c, waited }) => (
            <form key={c.id} action={switchCompany} className="shrink-0 animate-pop" data-inbox-other={c.id}>
              <input type="hidden" name="company" value={c.id} />
              <input type="hidden" name="back" value="/admin/chat" />
              {c.open && <input type="hidden" name="open" value={`/admin/chat/${c.open}`} />}
              <SubmitButton className="chip h-8 gap-1.5 px-3 text-xs transition active:scale-95" pendingText="바꾸는 중…" track="다른 회사 문의함으로 바꾸기">
                {/* ✏️ 정기 개선 2026-12-30 19:35: 회사 첫 글자 표시(0.25초 톡 · 글자는 ::before라 화면 글에는 안 섞임) + 짧은 이름 — '주식회사' 같은 앞뒤 말은 1px로 남겨 두고(읽기 프로그램은 그대로 읽음) 굵게, 길면 이름만 줄임 · 전체 이름은 title
                    예전: <span className="max-w-[9rem] truncate">{c.name}</span> — '주식회사 테스…'처럼 앞말 때문에 정작 회사 이름이 잘렸음 */}
                {(() => {
                  const p = companyParts(c.name)
                  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
                  return (
                    <span className="flex min-w-0 items-center gap-1" title={c.name} data-inbox-other-name={p.core.trim()}>
                      <span
                        aria-hidden
                        data-company-mark
                        data-initial={companyInitial(c.name)}
                        className="grid size-5 shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] place-items-center rounded-md bg-brand-50 text-[10px] font-extrabold text-brand-700 before:content-[attr(data-initial)] motion-reduce:animate-none"
                      />
                      <span className="max-w-[8rem] truncate font-bold text-ink">
                        {p.pre && <span className={legal}>{p.pre}</span>}
                        {p.core}
                        {p.post && <span className={legal}>{p.post}</span>}
                      </span>
                    </span>
                  )
                })()}
                {/* ✏️ 정기 개선 2026-12-30 19:35: 수가 바뀌면 0.25초 톡 (key=수 · 움직임 줄이기면 없음) · 예전: 수만 그대로 (톡 없음) */}
                <span
                  key={c.n}
                  className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white tabular-nums animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none"
                  data-inbox-other-n
                >
                  {c.n}
                </span>
                {/* ✏️ 정기 개선 2026-12-30 19:35: 가장 오래된 새 문의가 1시간 넘게 기다렸으면 '2시간째'/'1일째' (amber · 0.25초 톡 · 움직임 줄이기면 없음) — 1시간 안이면 예전처럼 안 보임
                    글자는 ::after(data-wait-text)로 보여 줘서 칩의 원래 글('회사 이름 수')은 그대로 둠 */}
                {waited >= 60 && (
                  <span
                    className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] font-bold whitespace-nowrap text-amber-700 after:content-[attr(data-wait-text)] motion-reduce:animate-none"
                    title={`가장 오래된 새 문의가 ${waitedText(waited)} 기다리고 있어요`}
                    data-inbox-other-wait={waited}
                    data-wait-text={waitedText(waited)}
                  />
                )}
              </SubmitButton>
            </form>
            ))}
        </div>
      )}
      {/* 같은 근무 단체방: 공고마다 확정자 + 참여한 담당자 · 참여 안 한 방·끝난 방은 아래에 접어 둠 */}
      {/* 검색 (공고 화면과 같은 모양): 이름·번호·메시지 내용 · 단체방 이름 */}
      {!nothing && (
        <form className="flex gap-1.5" role="search" data-chat-search>
          {onlyUnread && <input type="hidden" name="unread" value="1" />}
          {/* ✏️ 정기 개선 2026-12-12 11:35: '오늘 근무'로 거른 채 찾기 */}
          {onlyToday && <input type="hidden" name="today" value="1" />}
          <SearchInput name="q" enterKeyHint="search" defaultValue={term} className="input py-2 text-sm" placeholder="이름·번호·메시지 내용·단체방으로 찾기" aria-label="문의 찾기" />
          {term && (
            // ✏️ 정기 개선 2026-12-29 11:35: '오늘 근무'로 거른 채 찾았으면 지워도 '오늘 근무'는 그대로 (예전: onlyUnread ? '/admin/chat?unread=1' : '/admin/chat' — 오늘 근무 거르기가 풀렸음)
            <Link href={onlyUnread ? '/admin/chat?unread=1' : onlyToday ? '/admin/chat?today=1' : '/admin/chat'} className="btn-gray btn-sm shrink-0" data-chat-search-clear>
              지우기
            </Link>
          )}
        </form>
      )}
      {term && (
        <p className="text-sm text-sub" data-chat-search-result>
          ‘{term}’ 검색 결과 · 대화 {found.length}개{rooms.length > 0 ? ` · 단체방 ${roomHits.length}개` : ''}
          {/* ✏️ 정기 개선 2026-12-28 11:35: 내 다른 회사 대화에서도 찾았으면 그 카드로 내려가는 링크 (예전: 이 회사 결과 수만) */}
          {otherCo && (
            <>
              {' '}
              <a href="#chat-search-other-co" className="font-semibold whitespace-nowrap text-brand-700" data-chat-other-co-jump>
                · 내 다른 회사 {otherCo.rows.length}명 ↓
              </a>
            </>
          )}
        </p>
      )}
      {(() => {
        // 검색 중에는 찾은 방만, 접지 않고 모두 보여 줌
        // 평소: 내가 참여한 진행 중 방은 위 · 참여 안 한 진행 중 방은 '참여 안 한 단체방'으로 · 끝난 방은 '종료된 행사'로 접어 둠
        const shown = roomHits
        // ✏️ 정기 개선 2027-01-02 12:35: 오늘 행사 방 (행사 기간에 오늘이 들어가고 안 끝난 방) — 진행 중 방 맨 위로 + 카드에 '오늘' 표시
        //   나머지 순서는 그대로 (시작일 순 · 같은 '오늘' 끼리도 원래 순서) — 여러 방이 있어도 행사 날 찾느라 내리지 않게
        //   예전: const live = term ? shown : shown.filter((r) => !roomEnded(r) && r.joined)
        const todayRoom = (r: (typeof rooms)[number]) => !roomEnded(r) && r.start_date <= today && r.end_date >= today
        const live = (term ? shown : shown.filter((r) => !roomEnded(r) && r.joined)).slice().sort((a, b) => Number(todayRoom(b)) - Number(todayRoom(a)))
        const others = term ? [] : shown.filter((r) => !roomEnded(r) && !r.joined)
        const past = term ? [] : shown.filter((r) => roomEnded(r))
        const pastUnread = past.reduce((n, r) => n + r.unread, 0)
        // ✏️ 정기 개선 2027-01-02 12:35: 오늘 행사 방은 카드 왼쪽 초록 띠 + 아이콘 칸 초록 + 이름 옆 '● 오늘' (0.25초 톡 · 움직임 줄이기면 그냥 보임)
        // 근무자 문의 목록의 '오늘' 방과 같은 모양 · 아이콘은 그대로 선 아이콘 하나
        // 예전: <Link … className="card-link flex items-center gap-3 p-3.5" data-room-row …>
        // <span aria-hidden className="grid size-10 shrink-0 place-items-center rounded-full bg-brand-50 text-lg text-brand-600" data-room-icon>
        // <span className="flex items-baseline justify-between gap-2"><span className="truncate font-bold">{r.title}</span> …
        const card = (r: (typeof rooms)[number]) => (
          <Link key={r.id} href={`/admin/chat/room/${r.id}`} className={`card-link flex items-center gap-3 p-3.5 ${todayRoom(r) ? 'shadow-[inset_3px_0_0_var(--color-emerald-500)]' : ''}`} data-room-row data-joined={r.joined ? '1' : '0'}>
            <span aria-hidden className={`grid size-10 shrink-0 place-items-center rounded-full text-lg transition-colors duration-200 ${todayRoom(r) ? 'bg-emerald-50 text-emerald-600' : 'bg-brand-50 text-brand-600'}`} data-room-icon>
              <Icon name="users" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-2">
                <span className="flex min-w-0 items-center gap-1.5">
                  <span className="truncate font-bold">{r.title}</span>
                  {todayRoom(r) && (
                    <span className="flex shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 text-xs font-semibold text-emerald-600 motion-reduce:animate-none" data-room-today title="오늘 행사 날이에요">
                      <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" />
                      오늘
                    </span>
                  )}
                </span>
                {r.last && <span className="shrink-0 text-xs text-mute">{kstDate(r.last.created_at) === today ? kstTime(r.last.created_at) : fmtDate(kstDate(r.last.created_at))}</span>}
              </span>
              {/* ✏️ 정기 개선 2027-01-02 11:35: 진행 중인 방에 고정 공지가 있으면 오른쪽에 '📌 읽음 n/m' (다 읽으면 초록 '📌 다 읽음') — 방에 안 들어가도 공지 확인 상황이 보이게
                  날짜·확정 줄 글자는 그대로 (줄이 좁으면 날짜 쪽이 말줄임) · 칩은 튀어나오는 0.25s (움직임 줄이기면 없음)
                  예전: <span className="block truncate text-xs text-sub">{fmtDateRange(r.start_date, r.end_date)} · 확정 {r.members}명{!r.joined && ' · 참여 안 함'}</span> */}
              {(() => {
                const pr = roomEnded(r) ? undefined : pinReads.get(r.id)
                const line = (
                  <>
                    {fmtDateRange(r.start_date, r.end_date)} · 확정 {r.members}명{!r.joined && ' · 참여 안 함'}
                  </>
                )
                // ✏️ 정기 개선 2027-01-02 12:35: 오늘 방이고 시작했는데 안 온 사람이 있으면 줄 끝에 '미출근 n' (누르면 그 행사 출퇴근 탭에서 미출근만 · 카드 링크는 그대로)
                //   관리자 홈 오늘 카드 숫자와 같은 주소·같은 기준 · 튀어나오는 0.25s (움직임 줄이기면 없음) · 예전: 이 칩 없음
                const ab = todayRoom(r) ? (absentByJob.get(r.id) ?? 0) : 0
                const absentChip = ab > 0 && (
                  <span className="shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] text-[11px] font-semibold whitespace-nowrap text-rose-600 motion-reduce:animate-none" data-room-absent={ab}>
                    <HomeCountGo st="absent" n={ab} href={`/admin/jobs/${r.id}?tab=att&date=${today}&st=absent#att-stats`}>
                      미출근 {ab}명
                    </HomeCountGo>
                  </span>
                )
                // 예전: if (!pr) return <span className="block truncate text-xs text-sub">{line}</span>
                if (!pr && !absentChip) return <span className="block truncate text-xs text-sub">{line}</span>
                if (!pr)
                  return (
                    <span className="flex items-center gap-1.5 text-xs text-sub">
                      <span className="min-w-0 truncate">{line}</span>
                      {absentChip}
                    </span>
                  )
                const all = pr.seen >= pr.total
                return (
                  <span className="flex items-center gap-1.5 text-xs text-sub">
                    <span className="min-w-0 truncate">{line}</span>
                    {absentChip}
                    <span
                      className={`shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] rounded-full px-1.5 py-px text-[11px] font-semibold whitespace-nowrap motion-reduce:animate-none ${all ? 'bg-emerald-50 text-emerald-700' : 'bg-amber-50 text-amber-700'}`}
                      data-room-pin-reads={all ? 'all' : `${pr.seen}/${pr.total}`}
                      title={all ? `고정 공지를 확정된 ${pr.total}명 모두 읽었어요` : `고정 공지를 확정된 ${pr.total}명 중 ${pr.seen}명이 읽었어요`}
                    >
                      {all ? '📌 다 읽음' : `📌 읽음 ${pr.seen}/${pr.total}`}
                    </span>
                  </span>
                )
              })()}
              {/* 마지막 말 미리보기: 방에 들어가지 않고도 무슨 얘기가 오갔는지 */}
              {r.last && (
                <span className={`mt-0.5 block truncate text-[13px] ${r.unread ? 'font-semibold text-ink' : 'text-sub'}`} data-room-last>
                  <span className="text-mute">{r.last.sender_id === admin.id ? '나' : (senderName.get(r.last.sender_id ?? '') ?? (r.last.from_admin ? '담당자' : '근무자'))}: </span>
                  {plainBody(r.last.body)}
                </span>
              )}
            </span>
            {r.unread > 0 && <span className="grid h-5 min-w-5 shrink-0 animate-pop place-items-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">{r.unread}</span>}
          </Link>
        )
        const fold = (key: string, icon: 'clock' | 'users', label: string, list: typeof rooms, unread: number, hint?: string) => (
          <details className="group" {...{ [key]: '' }}>
            <summary className="flex cursor-pointer list-none items-center gap-2 rounded-2xl before:hidden bg-white px-4 py-3 text-sm font-semibold text-sub ring-1 ring-line [&::-webkit-details-marker]:hidden">
              <Icon name={icon} className="text-mute" />
              {label} {list.length}
              {unread > 0 && <span className="grid h-5 min-w-5 place-items-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white tabular-nums">{unread}</span>}
              <svg viewBox="0 0 24 24" className="ml-auto size-4 text-mute transition group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
                <path d="M6 9l6 6 6-6" />
              </svg>
            </summary>
            {hint && <p className="mt-2 px-1 text-[13px] text-mute">{hint}</p>}
            <div className="mt-2 space-y-2 opacity-90">{list.map(card)}</div>
          </details>
        )
        if (!shown.length) return null
        return (
          <section className="space-y-2" aria-label="단체방">
            <h2 className="flex items-center gap-1.5 text-sm font-bold text-sub">
              <Icon name="users" /> 단체방
            </h2>
            {live.length === 0 && !term && <p className="text-sm text-mute">{others.length ? '내가 참여한 진행 중 단체방이 없어요.' : '진행 중인 행사 단체방이 없어요.'}</p>}
            {live.map(card)}
            {others.length > 0 && fold('data-rooms-others', 'users', '참여 안 한 단체방', others, 0, '다른 관리자가 올린 공고의 방이에요. 들어가서 ‘참여하기’를 누르면 알림을 받아요.')}
            {past.length > 0 && fold('data-rooms-ended', 'clock', '종료된 행사 단체방', past, pastUnread)}
          </section>
        )
      })()}
      {/* ✏️ 정기 개선 2026-12-12 11:35: 칩이 늘어 360px에서 넘치지 않게 줄바꿈 · '전체'는 오늘 근무로 거를 때도 꺼짐
          (예전: className="flex gap-1.5" · !onlyUnread && !onlyNoReply ? 'bg-ink text-white' …) */}
      {!nothing && (
        <div className="flex flex-wrap gap-1.5">
          <Link href={qs(false)} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold transition duration-200 active:scale-95 ${!onlyUnread && !onlyNoReply && !onlyToday ? 'bg-ink text-white' : 'bg-white text-sub ring-1 ring-line'}`}>
            전체 {found.length}
          </Link>
          <Link href={qs(true)} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold transition duration-200 active:scale-95 ${onlyUnread ? 'bg-rose-600 text-white' : 'bg-white text-sub ring-1 ring-line'}`}>
            안 읽음 {term ? found.filter((t) => t.unread > 0).length : unreadCount}
          </Link>
          {/* 읽고 답하지 않은 문의가 있을 때만 */}
          {(noReplyCount > 0 || onlyNoReply) && (
            <Link href={qs(false, true)} className={`rounded-full px-3 py-1.5 text-[13px] font-semibold transition duration-200 active:scale-95 ${onlyNoReply ? 'bg-amber-500 text-white' : 'bg-white text-sub ring-1 ring-line'}`} data-inbox-noreply-chip>
              답장 전 {noReplyCount}
            </Link>
          )}
          {/* ✏️ 정기 개선 2026-12-12 11:35: 오늘 이 회사에서 근무하는 사람의 문의만 (미출근부터) — 미출근이 있으면 빨간 숫자 */}
          {(todayFound.length > 0 || onlyToday) && (
            <Link
              href={`/admin/chat?today=1${term ? `&q=${encodeURIComponent(term)}` : ''}`}
              aria-current={onlyToday ? 'true' : undefined}
              className={`inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-[13px] font-semibold transition duration-200 active:scale-95 ${onlyToday ? 'bg-emerald-600 text-white' : 'bg-white text-sub ring-1 ring-line'}`}
              data-inbox-today-chip
            >
              오늘 근무 {todayFound.length}
              {todayAbsent > 0 && (
                <span
                  className={`grid h-4 min-w-4 animate-pop place-items-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white tabular-nums [animation-duration:250ms] ${onlyToday ? 'ring-1 ring-white/80' : ''}`}
                  title={`미출근 ${todayAbsent}명`}
                  aria-label={`미출근 ${todayAbsent}명`}
                  data-inbox-today-absent
                >
                  {todayAbsent}
                </span>
              )}
            </Link>
          )}
          {/* 안 읽은 대화가 둘 이상이면 하나씩 열지 않고 한 번에 읽음 (두 번 눌러야) */}
          {unreadCount > 1 && !term && (
            <form action={markAllInquiriesRead} className="ml-auto">
              <ConfirmSubmit className="rounded-full px-3 py-1.5 text-[13px] font-semibold text-sub ring-1 ring-line active:scale-95" confirmText="모두 읽음으로?" track="문의 모두 읽음">
                모두 읽음
              </ConfirmSubmit>
            </form>
          )}
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-12 11:35: '오늘 근무'로 거르면 위에 상태별 막대 한 줄 (미출근·기록 없음·출근 전·근무 중·퇴근 · 0명은 뺌) — 막대는 0.25초 동안 차오름 (움직임 줄이기면 바로) */}
      {onlyToday &&
        todayFound.length > 0 &&
        (() => {
          // ✏️ 정기 개선 2026-12-17 21:35: '종료 안 누름' 칸 더함 (근무 중인데 종료 시각이 지난 사람 · 진한 주황 · 근무 중 칸에서는 뺌) — 순서는 목록 순서와 같게
          //   예전: 미출근 · 기록 없음 · 출근 전 · 근무 중 · 퇴근 (종료 시각이 지나도 근무 중으로 셈)
          const SEG = [
            { key: 'absent', label: '미출근', bg: 'bg-rose-500' },
            { key: 'noRecord', label: '기록 없음', bg: 'bg-amber-500' },
            { key: 'noEnd', label: '종료 안 누름', bg: 'bg-amber-600' },
            { key: 'before', label: '출근 전', bg: 'bg-amber-300' },
            { key: 'working', label: '근무 중', bg: 'bg-emerald-500' },
            { key: 'done', label: '퇴근', bg: 'bg-gray-400' },
          ] as const
          const segOf = (w: WorkLine) => (w.over === 'noEnd' ? 'noEnd' : w.state)
          const segs = SEG.map((g) => ({ ...g, n: todayFound.filter((t) => segOf(todayOf.get(t.last.thread_user_id)!) === g.key).length })).filter((g) => g.n > 0)
          const noEndN = segs.find((g) => g.key === 'noEnd')?.n ?? 0
          return (
            <div className="animate-rise rounded-2xl bg-white p-3.5 ring-1 ring-line [animation-duration:250ms]" data-inbox-today-sum>
              <p className="flex items-baseline justify-between gap-2 text-sm">
                <b className="truncate">오늘 근무하는 사람의 문의</b>
                <span className="shrink-0 text-xs text-mute tabular-nums">{todayFound.length}명</span>
              </p>
              <div className="mt-2 flex h-2 gap-0.5 overflow-hidden rounded-full bg-gray-100" role="img" aria-label={segs.map((g) => `${g.label} ${g.n}명`).join(' · ')}>
                {segs.map((g, i) => (
                  <span
                    key={g.key}
                    className={`block h-full basis-0 origin-left animate-grow rounded-full [animation-duration:250ms] ${g.bg}`}
                    style={{ flexGrow: g.n, animationDelay: `${i * 60}ms` }}
                    data-inbox-today-seg={g.key}
                  />
                ))}
              </div>
              {/* ✏️ 정기 개선 2026-12-29 20:35: 범례를 누르면 목록에서 그 칸 맨 위 사람 줄로 내려가 테두리가 한 번 반짝 (0.3초 · 움직임 줄이기면 바로·반짝임 없음)
                  예전: <span className="inline-flex items-center gap-1 whitespace-nowrap"> (누를 수 없는 글자) */}
              <p className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 text-xs text-sub">
                {segs.map((g) => (
                  <a
                    key={g.key}
                    href={`#today-seg-${g.key}`}
                    className="-mx-1 -my-0.5 inline-flex items-center gap-1 rounded px-1 py-0.5 whitespace-nowrap underline decoration-line decoration-dotted underline-offset-[3px] transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
                    aria-label={`${g.label} ${g.n}명 · 목록에서 보기`}
                    data-inbox-today-jump={g.key}
                  >
                    <span aria-hidden className={`size-1.5 rounded-full ${g.bg}`} />
                    {g.label} <b className="text-ink tabular-nums">{g.n}</b>
                  </a>
                ))}
              </p>
              {todayAbsent > 0 && <p className="mt-1 text-xs font-semibold text-rose-600" data-inbox-today-first>미출근인 사람을 맨 위에 두었어요.</p>}
              {/* ✏️ 정기 개선 2026-12-17 21:35 — 새로 추가: 종료 시각이 지났는데 근무 종료를 안 누른 사람이 있으면 한 줄 (누르면 그 사람 대화의 '오늘 근무' 줄에서 바로 출퇴근 탭으로) */}
              {noEndN > 0 && (
                <p className="mt-1 text-xs font-semibold text-amber-700" data-inbox-today-noend>
                  종료 시각이 지난 {noEndN}명은 근무 종료를 아직 안 눌렀어요.
                </p>
              )}
            </div>
          )
        })()}
      {list.length === 0 ? (
        term ? (
          <Empty icon="🔍" title={`‘${term}’에 맞는 대화가 없어요`}>
            <p>근무자 이름·전화번호·메시지 내용으로 찾아요.</p>
            {/* ✏️ 정기 개선 2026-12-29 11:35: '오늘 근무' 거르기는 그대로 두고 검색만 지움 (예전: onlyUnread ? '/admin/chat?unread=1' : '/admin/chat') */}
            <Link href={onlyUnread ? '/admin/chat?unread=1' : onlyToday ? '/admin/chat?today=1' : '/admin/chat'} className="btn-gray btn-sm mt-3 inline-flex" data-chat-search-clear-empty>
              검색 지우기
            </Link>
          </Empty>
        ) : (
          // ✏️ 정기 개선 2026-12-12 11:35: '오늘 근무'로 거렀는데 없음 (예전: onlyNoReply ? … : nothing ? …)
          onlyToday ? (
            <div data-inbox-today-empty>
              <Empty icon="🗓️" title="오늘 근무하는 사람의 문의가 없어요">
                <p>오늘 이 회사에서 근무하는 사람이 문의하면 여기에 모여요.</p>
                <Link href="/admin/chat" className="btn-gray btn-sm mt-3 inline-flex">
                  전체 보기
                </Link>
              </Empty>
            </div>
          ) : onlyNoReply ? (
            <Empty icon="✅" title="답장을 기다리는 문의가 없어요">읽은 문의에는 모두 답했어요.</Empty>
          ) : nothing ? (
            // 막 시작한 회사: 문의가 들어오려면 무엇부터 할지 (문장마다 한 줄 · 버튼 하나)
            <div data-inbox-start={hasJobs ? 'share' : 'job'}>
              <Empty icon="💬" title="아직 들어온 문의가 없어요">
                {hasJobs ? (
                  <p>
                    <span className="block">공고 모음 링크를 단톡방에 올려 두면</span>
                    <span className="block">근무자가 앱에서 바로 문의해요.</span>
                  </p>
                ) : (
                  <p>
                    <span className="block">근무자는 공고를 보고 여기로 문의해요.</span>
                    <span className="block">먼저 첫 공고를 올려 보세요.</span>
                  </p>
                )}
                <div className="mt-4 flex justify-center">
                  {hasJobs ? (
                    <ShareButton className="btn-primary btn-sm" title={`${admin.companyName} 모집 공고`} text={`${admin.companyName} 모집 공고 모음`} path={`/?co=${admin.companyId}`} />
                  ) : (
                    <Link href="/admin/jobs/new" className="btn-primary btn-sm" data-track="문의함 첫 공고 등록">
                      + 첫 공고 등록
                    </Link>
                  )}
                </div>
              </Empty>
            </div>
          ) : (
            <Empty icon="💬" title="아직 들어온 문의가 없어요">근무자가 앱의 &lsquo;문의&rsquo;에서 보낸 메시지가 여기에 모여요.</Empty>
          )
        )
      ) : (
        <div className="stagger space-y-2">
          {list.map(({ last, unread, paid }) => (
            // ✏️ 정기 개선 2026-12-29 20:35: '오늘 근무' 칸마다 맨 위 줄이면 id·data-target-land·scroll-mt-20 더함 (위 범례에서 바로 내려옴)
            //   예전: <Link key=… data-inbox-row=… href=… className="card-link flex items-center gap-3 p-4">
            <Link
              key={last.thread_user_id}
              data-inbox-row={last.thread_user_id}
              href={`/admin/chat/${last.thread_user_id}`}
              id={segFirst.has(last.thread_user_id) ? `today-seg-${segFirst.get(last.thread_user_id)}` : undefined}
              data-target-land={segFirst.has(last.thread_user_id) ? '' : undefined}
              className={`card-link flex items-center gap-3 p-4 ${segFirst.has(last.thread_user_id) ? 'scroll-mt-20' : ''}`}
            >
              <span className="relative shrink-0">
                <Avatar id={last.user!.id} name={last.user!.name} photoAt={last.user!.photo_at} zoom={false} />
                {workingNow.has(last.thread_user_id) && (
                  <span role="img" aria-label="지금 근무 중" title="지금 근무 중" className="absolute right-0 bottom-0 size-3 rounded-full bg-emerald-500 ring-2 ring-white" data-inbox-working />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex items-baseline justify-between gap-2">
                  <p className="truncate font-bold">
                    {/* ✏️ 정기 개선 2026-12-28 11:35: 찾는 중이면 이름에서 맞은 글자 표시 (예전: {last.user!.name}) */}
                    {term ? <Hit text={last.user!.name} term={term} /> : last.user!.name}{' '}
                    {/* 외주 업체·전문가가 보낸 문의는 근무자 문의와 구분되게 (계산서·견적 이야기) */}
                    {(last.user!.member_type === 'vendor' || last.user!.member_type === 'expert') && (
                      <span className="mr-1 rounded bg-violet-50 px-1 align-[1px] text-[11px] font-bold text-violet-700" data-inbox-member={last.user!.member_type}>
                        {last.user!.member_type === 'vendor' ? '외주' : '전문가'}
                      </span>
                    )}
                    <span className="text-xs font-medium text-mute">{phoneFmt(last.user!.phone)}</span>
                  </p>
                  <span className="shrink-0 text-xs text-mute">{kstDate(last.created_at) === today ? kstTime(last.created_at) : fmtDate(kstDate(last.created_at))}</span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  {(() => {
                    // 메시지 내용으로 찾았으면 그 메시지를 보여 줌 (이름·번호로 찾았으면 마지막 메시지)
                    const hit = term && !last.user!.name.toLowerCase().includes(low) ? hitOf.get(last.thread_user_id) : undefined
                    const m = hit ?? last
                    // 바로 처리할 요청이면 종류를 짧게 (출근 확인 · 출근 기록 · 기록 정정 · 확정 문의 · 계산서) — 머리말 줄은 같은 말이라 빼고 내용만
                    // 급여 문의 뒤에 지급까지 했으면 빨간 '급여 문의' 대신 '✓ 지급함'
                    // 요청했던 계좌를 등록했다는 알림은 초록 '✓ 계좌 등록' (답장할 일 아님 · 정기 개선 2026-11-26 05:35)
                    const acct = !hit && !m.from_admin && m.body.startsWith(SIGNAL.accountDone)
                    const tag = !hit && !m.from_admin ? (paid ? { label: '✓ 지급함', urgent: false, done: true } : acct ? { label: '✓ 계좌 등록', urgent: false, done: true } : askTag(m.body)) : null
                    // 머리말과 같은 말은 빼고 내용만 (계산서: '개막식 음향 · 1,500,000원')
                    // ✏️ 정기 개선 2026-12-04 22:36: '계좌 변경'도 머리말을 빼고 내용만 (예전: acct || /^(📍|✏️)/)
                    const rest = tag && (acct || /^(📍|✏️)/.test(m.body) || m.body.startsWith(SIGNAL.accountChanged)) ? m.body.split('\n').slice(1).join(' ').trim() : tag && m.body.startsWith(ASK_INVOICE) ? m.body.slice(ASK_INVOICE.length).trim() : ''
                    return (
                      <p className={`truncate text-sm ${unread ? 'font-semibold text-ink' : 'text-sub'}`} data-chat-snippet>
                        {m.from_admin && <span className="text-mute">답장: </span>}
                        {hit && <span className="mr-1 rounded bg-amber-100 px-1 text-[11px] font-bold text-amber-800">찾은 말</span>}
                        {tag && (
                          <>
                            <span className={`rounded px-1 text-[11px] font-bold ${tag.urgent ? 'bg-rose-50 text-rose-600' : 'done' in tag ? 'bg-emerald-50 text-emerald-700' : 'bg-brand-50 text-brand-700'}`} data-inbox-tag={tag.urgent ? 'urgent' : 'done' in tag ? 'paid' : 'ask'}>
                              {tag.label}
                            </span>{' '}
                          </>
                        )}
                        {/* ✏️ 정기 개선 2026-12-28 11:35: 메시지 내용으로 찾았으면 찾은 말 근처부터 + 맞은 글자 표시 (예전: {rest || plainBody(m.body)}) */}
                        {hit ? <Hit text={nearHit(plainBody(m.body), low)} term={term} /> : rest || plainBody(m.body)}
                      </p>
                    )
                  })()}
                  {unread > 0 ? (
                    <span className="grid h-5 min-w-5 shrink-0 animate-pop place-items-center rounded-full bg-rose-500 px-1.5 text-[11px] font-bold text-white">{unread}</span>
                  ) : (
                    // 읽었지만 아직 답하지 않음
                    noReply({ last, unread, paid }) && (
                      <span className="shrink-0 text-[11px] font-bold whitespace-nowrap text-amber-700" data-inbox-noreply>
                        답장 전
                      </span>
                    )
                  )}
                </div>
                {/* ✏️ 정기 개선 2026-12-12 11:35: 오늘 이 회사 근무자면 대화 머리와 같은 한 줄 (미출근·출근 전·근무 중·퇴근 · 늦어요면 도착 시각) — 점은 근무 중·미출근일 때 퍼짐 (움직임 줄이기면 점만) */}
                {(() => {
                  const w = todayOf.get(last.thread_user_id)
                  if (!w) return null
                  const tone = w.state === 'absent' ? 'text-rose-600' : w.state === 'working' ? 'text-emerald-700' : w.state === 'done' ? 'text-sub' : 'text-amber-700'
                  return (
                    // ✏️ 정기 개선 2026-12-17 21:35: data-inbox-today-over 더함 (근무 중인데 종료 시각 지남: noEnd · wait)
                    <p className="mt-1 flex min-w-0 items-center gap-1.5 text-xs" data-inbox-today={w.state} data-inbox-today-over={w.over}>
                      <span aria-hidden className="relative flex size-2 shrink-0">
                        {w.live && <span className={`absolute inline-flex size-full animate-ping rounded-full opacity-60 motion-reduce:hidden ${w.dot}`} />}
                        <span className={`relative inline-flex size-2 rounded-full ${w.dot}`} />
                      </span>
                      <span className={`truncate font-semibold ${tone}`}>{w.text}</span>
                      {w.told && (
                        // ✏️ 정기 개선 2026-12-17 21:35: 종료 시각이 지났으면 0.25초 톡 (움직임 줄이기면 그대로) · 예전: 늘 그냥 글자
                        <span className={`shrink-0 font-bold ${w.told.tone} ${w.over ? 'animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`} data-inbox-today-told>
                          · {w.told.text}
                        </span>
                      )}
                    </p>
                  )
                })()}
              </div>
            </Link>
          ))}
        </div>
      )}
      {/* ✏️ 정기 개선 2026-12-28 11:35: 찾기 결과 아래 '내 다른 회사 대화에서도 찾았어요' (이 회사 결과가 없어도 보임 · 맡은 다른 회사만) */}
      {otherCo && <SearchOtherCo data={otherCo} term={term} />}
      {/* 우리가 보낸 자동 안내(확정·미선발·정산일·공지 등)만 있는 대화: 문의 목록을 덮지 않게 맨 아래에 접어 둠 · 근무자가 답하면 위 목록으로 올라감 */}
      {autoShown.length > 0 && (
        <details className="group" data-inbox-auto open={!!term || undefined}>
          <summary className="flex cursor-pointer list-none items-center gap-2 rounded-2xl bg-white px-4 py-3 text-sm font-semibold text-sub ring-1 ring-line before:hidden [&::-webkit-details-marker]:hidden">
            <Icon name="chat" className="text-mute" />
            알림만 보낸 대화 <span className="tabular-nums">{autoShown.length}</span>
            <svg viewBox="0 0 24 24" className="ml-auto size-4 text-mute transition duration-200 group-open:rotate-180" fill="none" stroke="currentColor" strokeWidth={2} strokeLinecap="round" aria-hidden>
              <path d="M6 9l6 6 6-6" />
            </svg>
          </summary>
          <p className="mt-2 px-1 text-[13px] text-mute">확정·미선발·정산일처럼 앱이 보낸 안내만 있어요. 근무자가 답하면 위로 올라가요.</p>
          <div className="mt-2 space-y-1.5">
            {autoShown.slice(0, AUTO_MAX).map((t) => (
              <Link key={t.last.thread_user_id} href={`/admin/chat/${t.last.thread_user_id}`} className="card-link flex items-center gap-3 px-4 py-2.5" data-inbox-auto-row={t.last.thread_user_id}>
                <span className="min-w-0 flex-1">
                  <span className="flex items-baseline justify-between gap-2">
                    <span className="truncate text-sm font-semibold">{t.last.user!.name}</span>
                    <span className="shrink-0 text-xs text-mute">{kstDate(t.last.created_at) === today ? kstTime(t.last.created_at) : fmtDate(kstDate(t.last.created_at))}</span>
                  </span>
                  <span className="block truncate text-xs text-mute">
                    {t.last.body.split('\n', 1)[0]}
                    {t.auto > 1 && ` 외 ${t.auto - 1}개`}
                  </span>
                </span>
              </Link>
            ))}
            {autoShown.length > AUTO_MAX && <p className="px-1 text-xs text-mute">최근 {AUTO_MAX}명만 보여요. 이름으로 찾아보세요.</p>}
          </div>
        </details>
      )}
    </div>
  )
}
