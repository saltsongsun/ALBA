import Link from 'next/link'
import { decideJoin, removeTeamAdmin, renewJoinCode } from '@/app/actions/team'
import { ConfirmSubmit, CopyButton, ShareButton } from '@/components/ui'
import Icon from '@/components/Icon'
import { db } from '@/lib/db'
import { phoneFmt } from '@/lib/format'
import { fmtJoinCode, joinCodeOf } from '@/lib/joinCode'
import type { AdminUser } from '@/lib/session'
import { fmtDate, kstDate, kstTime, waitedText } from '@/lib/time'
import SibInvite, { type SibAdmin } from './SibInvite' // ✏️ 정기 개선 2026-12-25 10:35: 새로 추가
import SibWorkBadge, { type SibWork } from '@/components/SibWorkBadge' // ✏️ 정기 개선 2026-12-30 12:35: 가입 신청 줄 '다른 회사 ○○ n일' (새로 추가)
import { companyParts } from '@/components/CompanyMark' // ✏️ 정기 개선 2026-12-30 12:35: 가입 신청 줄 짧은 회사 이름 (새로 추가)
import HashFocus from '@/components/HashFocus' // ✏️ 정기 개선 2026-12-31 08:35: 앱 안에서 #sib-invite로 넘어와도 테두리 (기존 부품 · 새로 추가)

type Person = { id: string; name: string; phone: string }

/** 관리자 목록 '새로' 표시 기간 (관리자 홈 '○○ 관리자가 됐어요'와 같은 사흘 · 정기 개선 2026-11-23 01:35) */
const JOINED_DAYS = 3

/**
 * 회사 설정 맨 위 '관리자' 칸.
 * 대표 관리자: 초대 코드(복사·공유·바꾸기) + 가입 신청 승인·거절 + 관리자 빼기 / 일반 관리자: 관리자 목록만
 */
export default async function Team({ admin }: { admin: AdminUser }) {
  const owner = admin.isSuper || admin.companies.find((c) => c.id === admin.companyId)?.role === 'owner'
  // ✏️ 정기 개선 2026-12-05 10:36: 다섯째 renewedAt 추가 (예전: [members, reqs, code, myWaiting] 네 개)
  const [members, reqs, code, myWaiting, renewedAt] = await Promise.all([
    db()
      .from('company_members')
      .select('user_id, role, created_at')
      .eq('company_id', admin.companyId)
      .order('created_at')
      .then((r) => (r.data ?? []) as { user_id: string; role: 'owner' | 'admin'; created_at: string }[]),
    owner
      ? db()
          .from('company_join_requests')
          .select('user_id, created_at')
          .eq('company_id', admin.companyId)
          .order('created_at')
          .then((r) => (r.data ?? []) as { user_id: string; created_at: string }[])
      : [],
    owner ? joinCodeOf(admin.companyId) : null,
    // 내가 다른 회사에 낸 관리자 가입 신청 중 아직 승인 안 된 것 (내 신청만 셈 · 최고 관리자는 회사 관리 화면을 씀)
    admin.isSuper
      ? 0
      : db()
          .from('company_join_requests')
          .select('company_id', { count: 'exact', head: true })
          .eq('user_id', admin.id)
          .then((r) => (r.error ? 0 : (r.count ?? 0)), () => 0),
    // ✏️ 정기 개선 2026-12-05 10:36: 이 회사 초대 코드를 마지막으로 바꾼 때 (이 회사 기록만 · 대표 관리자만 읽음 · 못 읽으면 표시 안 함) — 예전: 읽지 않음
    owner
      ? db()
          .from('audit_logs')
          .select('created_at')
          .eq('company_id', admin.companyId)
          .eq('action', 'company.join_code_renew')
          .order('created_at', { ascending: false })
          .limit(20)
          .then(
            (r) => ((r.data ?? []) as { created_at: string }[]).reduce<string | null>((a, x) => (!a || x.created_at > a ? x.created_at : a), null),
            () => null,
          )
      : null,
  ])
  const ids = [...members.map((m) => m.user_id), ...reqs.map((r) => r.user_id)]
  const people = new Map(
    ids.length
      ? (((await db().from('users').select('id, name, phone').in('id', ids)).data ?? []) as Person[]).map((p) => [p.id, p])
      : [],
  )
  const now = Date.now()
  const today = kstDate(now)
  // ✏️ 정기 개선 2026-12-30 12:35 (새로 추가): 가입 신청한 사람이 '아는 사람'인지 보여 주는 기록 — 승인 전에 확인하기 쉽게
  //   ① 이 회사에서 출근한 날 (이 회사 기록만) ② 내가 함께 맡은 다른 회사의 관리자인지 ③ 그 회사에서 출근한 날
  //   다른 회사는 내가 소속된 곳만 (최고 관리자로 둘러보는 회사·지금 회사는 뺌 · 위 '내 다른 회사 관리자'와 같은 기준) · 못 읽으면 표시 없음 (승인·거절은 그대로)
  const reqKnown = new Map<string, { here: number; admin: string[]; sib: SibWork[] }>()
  if (owner && reqs.length) {
    const reqIds = reqs.map((r) => r.user_id)
    const sibOf = admin.isSuper ? [] : admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
    const coIds = [admin.companyId, ...sibOf.map((c) => c.id)]
    const [att, mem] = await Promise.all([
      db()
        .from('attendance')
        .select('user_id, company_id, work_date, clock_in')
        .in('company_id', coIds)
        .in('user_id', reqIds)
        .lte('work_date', today)
        .range(0, 4999)
        .then(
          (r) => (r.error ? [] : ((r.data ?? []) as { user_id: string; company_id: string; work_date: string; clock_in: string | null }[])),
          () => [],
        ),
      sibOf.length
        ? db()
            .from('company_members')
            .select('user_id, company_id')
            .in(
              'company_id',
              sibOf.map((c) => c.id),
            )
            .in('user_id', reqIds)
            .then(
              (r) => (r.error ? [] : ((r.data ?? []) as { user_id: string; company_id: string }[])),
              () => [],
            )
        : ([] as { user_id: string; company_id: string }[]),
    ])
    for (const uid of reqIds) {
      // 한 번 더 확인: 이 회사·내가 맡은 다른 회사 기록만 · 출근한 날 · 오늘까지
      const days = new Map<string, Set<string>>()
      for (const a of att) {
        if (a.user_id !== uid || !a.clock_in || a.work_date > today || !coIds.includes(a.company_id)) continue
        days.set(a.company_id, (days.get(a.company_id) ?? new Set<string>()).add(a.work_date))
      }
      reqKnown.set(uid, {
        here: days.get(admin.companyId)?.size ?? 0,
        admin: sibOf.filter((c) => mem.some((m) => m.user_id === uid && m.company_id === c.id)).map((c) => c.name),
        sib: sibOf
          .filter((c) => days.has(c.id))
          .map((c) => ({ name: c.name, days: days.get(c.id)!.size }))
          .sort((x, y) => y.days - x.days),
      })
    }
  }
  // ✏️ 정기 개선 2026-12-31 05:35 (새로 추가): 관리자 목록 '○○도 관리' — 이 회사 관리자 중 내가 함께 맡은 다른 회사에서도 관리자인 사람
  //   다른 회사는 내가 소속된 곳만 (최고 관리자로 둘러보는 회사·지금 회사는 뺌 · 위 '함께한 기록'과 같은 기준) · 이 회사 관리자 id만 물어봄 · 못 읽으면 표시 없음
  const alsoCos = admin.isSuper ? [] : admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super')
  const alsoAdmin = new Map<string, string[]>()
  if (alsoCos.length && members.length > 1) {
    const rows = await db()
      .from('company_members')
      .select('user_id, company_id')
      .in(
        'company_id',
        alsoCos.map((c) => c.id),
      )
      .in(
        'user_id',
        members.map((m) => m.user_id),
      )
      .then(
        (r) => (r.error ? [] : ((r.data ?? []) as { user_id: string; company_id: string }[])),
        () => [],
      )
    for (const m of members) {
      // 한 번 더 확인: 내가 맡은 다른 회사 · 그 사람 줄만 (회사 목록 순서)
      const names = alsoCos.filter((c) => rows.some((x) => x.user_id === m.user_id && x.company_id === c.id)).map((c) => c.name)
      if (names.length && m.user_id !== admin.id) alsoAdmin.set(m.user_id, names)
    }
  }
  const ownerNames = members.filter((m) => m.role === 'owner').map((m) => people.get(m.user_id)?.name).filter(Boolean)
  // 대표 관리자 먼저
  const sorted = [...members].sort((a, b) => (a.role === b.role ? 0 : a.role === 'owner' ? -1 : 1))
  // ✏️ 정기 개선 2026-12-05 10:36: 초대 코드를 바꾼 지 10분 안이면 '방금 바꿈'(새 코드를 다시 알려 줄 차례) · 30일 안이면 언제 바꿨는지 작게
  const renewedAgo = renewedAt ? now - Date.parse(renewedAt) : Infinity
  const justRenewed = renewedAgo < 10 * 60_000
  const renewedLabel =
    renewedAt && !justRenewed && renewedAgo < 30 * 864e5
      ? kstDate(renewedAt) === today
        ? `오늘 ${kstTime(renewedAt)} 바꿈`
        : `${fmtDate(kstDate(renewedAt)).replace(/\(.\)$/, '')} 바꿈`
      : null
  // ✏️ 정기 개선 2026-12-25 10:35 (새로 추가): '내 다른 회사 관리자 · 문자로 초대' — 대표만 · 최고 관리자(둘러보는 회사) 제외
  // 내가 소속된 다른 회사(admin.companies)의 관리자 중 이 회사 관리자·가입 신청자·나를 뺀 사람 (다른 사람 회사는 읽지 않음)
  // 한 사람이 여러 회사에 있으면 회사 목록 순서로 첫 회사 · 대표 먼저 · 5명까지 + '외 n명' · 못 읽으면 안 보임
  const SIB_MAX = 5
  const sibCos = owner && code && !admin.isSuper ? admin.companies.filter((c) => c.id !== admin.companyId) : []
  const sibAll: SibAdmin[] = []
  if (sibCos.length) {
    const skip = new Set([admin.id, ...members.map((m) => m.user_id), ...reqs.map((r) => r.user_id)])
    const rows = await db()
      .from('company_members')
      .select('user_id, company_id, role')
      .in(
        'company_id',
        sibCos.map((c) => c.id),
      )
      .then(
        (r) => ((r.data ?? []) as { user_id: string; company_id: string; role: 'owner' | 'admin' }[]).filter((m) => !skip.has(m.user_id)),
        () => [],
      )
    const order = new Map(sibCos.map((c, i) => [c.id, i]))
    const pick = new Map<string, { company_id: string; role: 'owner' | 'admin' }>()
    for (const m of [...rows].sort((a, b) => (order.get(a.company_id) ?? 0) - (order.get(b.company_id) ?? 0) || (a.role === b.role ? 0 : a.role === 'owner' ? -1 : 1)))
      if (!pick.has(m.user_id)) pick.set(m.user_id, m)
    const users = pick.size
      ? await db()
          .from('users')
          .select('id, name, phone, active')
          .in('id', [...pick.keys()])
          .then(
            (r) => ((r.data ?? []) as (Person & { active: boolean | null })[]).filter((u) => u.active !== false),
            () => [],
          )
      : []
    const byId = new Map(users.map((u) => [u.id, u]))
    for (const [uid, m] of pick) {
      const u = byId.get(uid)
      const digits = (u?.phone ?? '').replace(/\D/g, '')
      if (!u || digits.length < 9) continue
      sibAll.push({ id: uid, name: u.name || '관리자', phone: digits, company: sibCos.find((c) => c.id === m.company_id)?.name ?? '', owner: m.role === 'owner' })
    }
  }

  return (
    // 관리자 홈 '○○ 관리자가 됐어요 ›'·처음 시작 단계에서 #admins로 오면 테두리가 한 번 퍼짐 (어디인지 보이게 · 움직임 줄이기면 없음)
    <section id="admins" className="card scroll-mt-20 space-y-4" data-target-flash>
      <div className="flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-1.5 text-lg font-bold">
          <Icon name="users" className="text-brand-600" />
          관리자
        </h2>
        <span className="text-sm text-mute">{members.length}명</span>
      </div>

      {/* 가입 신청: 아는 사람만 승인 (승인하면 우리 회사 근무자 정보를 봄) */}
      {reqs.length > 0 && (
        <div className="space-y-2 rounded-2xl bg-amber-50 p-3">
          <p className="font-bold text-amber-900">가입 신청 {reqs.length}명</p>
          {reqs.map((r) => {
            const p = people.get(r.user_id)
            // ✏️ 정기 개선 2026-12-30 12:35: 함께한 기록 (이 회사 출근 · 내 다른 회사 관리자 · 내 다른 회사 출근) — 하나도 없으면 승인 두 번째 누름 글자를 '그래도 승인?'으로
            const known = reqKnown.get(r.user_id)
            const knownAny = !!known && (known.here > 0 || known.admin.length > 0 || known.sib.length > 0)
            return (
              // ✏️ 정기 개선 2026-12-30 12:35: flex-wrap 추가 — 맨 아래 '함께한 기록' 줄이 버튼 아래 한 줄을 다 쓰게 (예전: "flex items-center gap-2 rounded-xl bg-white p-3")
              <div key={r.user_id} className="flex flex-wrap items-center gap-2 rounded-xl bg-white p-3" data-join-req={r.user_id}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-bold">{p?.name ?? '회원'}</span>
                  {/* 아는 사람인지 바로 전화로 확인 (번호를 누르면 전화) */}
                  {p?.phone ? (
                    <a href={`tel:${p.phone.replace(/\D/g, '')}`} className="inline-flex min-h-8 items-center gap-1 text-sm font-semibold text-brand-700" data-join-req-call>
                      <Icon name="phone" className="text-emerald-600" />
                      {phoneFmt(p.phone)}
                    </a>
                  ) : null}
                  {/* 한 줄로: 기다린 시간 · 오늘 신청이면 시각, 아니면 날짜 */}
                  <span className="block truncate text-xs text-mute">
                    <b className="font-semibold text-amber-700" data-join-req-waited>
                      {waitedText(now - Date.parse(r.created_at))}
                    </b>{' '}
                    · {kstDate(r.created_at) === today ? kstTime(r.created_at) : fmtDate(kstDate(r.created_at)).replace(/\(.\)$/, '')} 신청
                  </span>
                </span>
                <form action={decideJoin.bind(null, r.user_id, false)} className="shrink-0">
                  <ConfirmSubmit className="btn-gray btn-sm" confirmText="거절?">
                    거절
                  </ConfirmSubmit>
                </form>
                <form action={decideJoin.bind(null, r.user_id, true)} className="shrink-0">
                  {/* ✏️ 정기 개선 2026-12-30 12:35: 함께한 기록이 없으면 '그래도 승인?' (예전: 늘 confirmText="승인?") */}
                  <ConfirmSubmit className="btn-primary btn-sm" confirmText={known && !knownAny ? '그래도 승인?' : '승인?'}>
                    승인
                  </ConfirmSubmit>
                </form>
                {/* ✏️ 정기 개선 2026-12-30 12:35 (새로 추가): 함께한 기록 칩 — 버튼 아래 한 줄 (360px에서 넘치면 다음 줄로) · 0.2초 톡 · 움직임 줄이기면 없음
                    이 회사 출근(초록) · 내 다른 회사 관리자(파랑) · 내 다른 회사 출근(파랑, 지원자 탭과 같은 배지) · 없으면 회색 '함께한 기록 없음' */}
                {known && (
                  <span className="flex w-full flex-wrap items-center gap-1" data-join-known={knownAny ? 'yes' : 'none'}>
                    {known.here > 0 && (
                      <span
                        className="badge animate-pop bg-emerald-50 text-emerald-700 [animation-duration:200ms] motion-reduce:animate-none"
                        data-join-known-here={known.here}
                      >
                        이 회사 근무 {known.here}일
                      </span>
                    )}
                    {known.admin.length > 0 && (
                      <span
                        className="badge max-w-full animate-pop gap-1 bg-brand-50 text-brand-700 [animation-duration:200ms] motion-reduce:animate-none"
                        title={`내가 함께 맡은 회사의 관리자 · ${known.admin.join(' · ')}`}
                        data-join-known-admin={known.admin.length}
                      >
                        {known.admin.length === 1 ? (
                          <>
                            <span className="shrink-0">다른 회사</span> <b className="min-w-0 truncate font-bold">{companyParts(known.admin[0]).core}</b>{' '}
                            <span className="shrink-0">관리자</span>
                          </>
                        ) : (
                          <span className="whitespace-nowrap">내 다른 회사 {known.admin.length}곳 관리자</span>
                        )}
                      </span>
                    )}
                    <SibWorkBadge rows={known.sib} />
                    {!knownAny && (
                      <span className="badge bg-gray-100 text-sub" data-join-known-none>
                        앱에서 함께한 기록 없음
                      </span>
                    )}
                  </span>
                )}
              </div>
            )
          })}
          <p className="text-xs text-amber-800">승인하면 우리 회사 근무자 연락처·계좌를 볼 수 있어요. 번호를 눌러 아는 사람인지 확인한 뒤 승인해 주세요.</p>
        </div>
      )}

      {owner && code ? (
        <div className="space-y-2.5 rounded-2xl p-4 ring-1 ring-line">
          {/* ✏️ 정기 개선 2026-12-05 10:36: 제목 줄 오른쪽에 언제 바꿨는지 — 방금(10분 안)이면 초록 '방금 바꿈' 톡 (0.25초 · 움직임 줄이기면 안 움직임), 30일 안이면 'M/D 바꿈'
              예전: <p className="text-sm font-semibold text-sub">관리자 초대 코드</p> 한 줄만 */}
          <div className="flex items-center justify-between gap-2">
            <p className="text-sm font-semibold text-sub">관리자 초대 코드</p>
            {justRenewed ? (
              <span
                className="badge shrink-0 animate-pop bg-emerald-50 text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none"
                data-join-code-renewed="just"
              >
                방금 바꿈
              </span>
            ) : renewedLabel ? (
              <span className="shrink-0 text-xs text-mute" data-join-code-renewed="past">
                {renewedLabel}
              </span>
            ) : null}
          </div>
          {/* ✏️ 정기 개선 2026-12-05 10:36: 방금 바꾼 코드는 글자가 차례로 톡 (한 글자 0.25초, 0.02초씩 차례 · 움직임 줄이기면 그냥 보임) — 예전: 늘 {fmtJoinCode(code)} 글자 그대로 */}
          <p className="font-mono text-3xl font-extrabold tracking-[0.15em]" data-join-code>
            {justRenewed
              ? [...fmtJoinCode(code)].map((ch, i) => (
                  <span
                    key={i}
                    className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] motion-reduce:animate-none"
                    style={{ animationDelay: `${i * 20}ms` }}
                    data-join-code-char
                  >
                    {ch}
                  </span>
                ))
              : fmtJoinCode(code)}
          </p>
          {/* ✏️ 정기 개선 2026-12-05 10:36: 방금 바꿨으면 '새 코드를 다시 알려 주세요' (예전 코드는 막혔으니) — 예전: 늘 '직원에게 이 코드를 알려 주세요' */}
          {justRenewed ? (
            <p className="text-sm font-semibold text-emerald-700" data-join-code-hint="renewed">
              새 코드를 다시 알려 주세요
            </p>
          ) : (
            <p className="text-sm text-sub">직원에게 이 코드를 알려 주세요</p>
          )}
          {/* 버튼 셋 한 줄 (360px에서 '새 코드로 바꾸기'가 아래 줄로 떨어지지 않게 짧게) */}
          <div className="flex flex-wrap gap-2" data-join-tools>
            {/* ✏️ 정기 개선 2026-12-05 10:36: 방금 바꿨으면 공유 버튼을 파랗게 (다음에 할 일) — 예전: 늘 className="btn-soft btn-sm" */}
            <ShareButton
              title={`${admin.companyName} 관리자 초대`}
              text={`해피워크에서 ${admin.companyName} 관리자로 가입해 주세요.\n회사 코드: ${fmtJoinCode(code)}`}
              path={`/start?tab=join&code=${code}`}
              className={justRenewed ? 'btn-primary btn-sm' : 'btn-soft btn-sm'}
            />
            <CopyButton text={fmtJoinCode(code)} label="코드 복사" />
            <form action={renewJoinCode}>
              <ConfirmSubmit className="btn-gray btn-sm" confirmText="예전 코드는 막혀요">
                새 코드
              </ConfirmSubmit>
            </form>
          </div>
        </div>
      ) : (
        // 고르게 두 줄로 ('할 / 수 있어요'처럼 끝말만 떨어지지 않게 · 정기 개선 2026-11-23 08:35)
        <p className="text-balance rounded-2xl bg-bg p-3 text-sm text-sub" data-team-owner-note>
          관리자 초대·승인은 대표 관리자{ownerNames.length ? `(${ownerNames.join(', ')})` : ''}가 할 수 있어요.
        </p>
      )}

      {/* ✏️ 정기 개선 2026-12-25 10:35 (새로 추가): 내 다른 회사 관리자 중 이 회사엔 아직 없는 사람 → '문자로 초대' (초대 코드 글 + 합류 주소) */}
      {/* ✏️ 정기 개선 2026-12-31 08:35: id="sib-invite" · scroll-mt-20 · data-target-land · data-[hash-focus] 테두리 추가 — 관리자 홈 '시작하기'의 '내 다른 회사 관리자 n명 · 문자로 초대 ›'에서 오면 이 칸으로 내려와 테두리가 한 번 퍼짐 (0.3초 · 움직임 줄이기면 없음)
          앱 안 이동(주소 #만 바뀜)은 :target이 안 바뀌어서 HashFocus가 표시(data-hash-focus)를 붙여 같은 테두리 · 주소로 바로 열면 :target(data-target-land)
          (예전: <div className="space-y-1 rounded-2xl p-4 ring-1 ring-line" data-sib-invites=…>) */}
      {code && sibAll.length > 0 && <HashFocus prefix="sib-invite" />}
      {code && sibAll.length > 0 && (
        <div
          id="sib-invite"
          className="scroll-mt-20 space-y-1 rounded-2xl p-4 ring-1 ring-line data-[hash-focus]:animate-[flash-ring_0.3s_ease-out_0.3s_1] motion-reduce:data-[hash-focus]:animate-none"
          data-sib-invites={sibAll.length}
          data-target-land
        >
          <div className="flex items-center justify-between gap-2">
            <p className="truncate text-sm font-semibold text-sub">내 다른 회사 관리자</p>
            <span className="shrink-0 text-xs text-mute tabular-nums">{sibAll.length}명</span>
          </div>
          <p className="text-xs text-mute">이 회사엔 아직 없어요. 문자로 초대 코드를 보내요.</p>
          <SibInvite
            companyId={admin.companyId}
            list={sibAll.slice(0, SIB_MAX)}
            more={Math.max(0, sibAll.length - SIB_MAX)}
            text={`해피워크에서 ${admin.companyName} 관리자로 가입해 주세요.\n회사 코드: ${fmtJoinCode(code)}`}
            path={`/start?tab=join&code=${code}`}
          />
        </div>
      )}

      <ul className="divide-y divide-line">
        {sorted.map((m) => {
          const p = people.get(m.user_id)
          const me = m.user_id === admin.id
          // 관리자(대표 아님)는 언제 합류했는지 · 사흘 안이면 '새로' (누가 우리 회사 자료를 보는지 한눈에)
          const joined = m.role === 'admin' && m.created_at ? kstDate(m.created_at) : null
          const fresh = !!joined && now - Date.parse(m.created_at) < JOINED_DAYS * 864e5
          // ✏️ 정기 개선 2026-12-30 12:35 (새로 추가): 방금(10분 안) 합류한 관리자 — 위 가입 신청에서 '승인'을 누르고 돌아왔을 때 어느 줄이 새로 생겼는지 보이게
          //   '새로' 대신 '✓ 방금 합류' 톡 (0.25초) + 줄 테두리가 한 번 퍼짐 (0.3초 · 움직임 줄이기면 둘 다 없음)
          const just = fresh && now - Date.parse(m.created_at) < 10 * 60_000
          const also = alsoAdmin.get(m.user_id) // ✏️ 정기 개선 2026-12-31 05:35: 내 다른 회사에서도 관리자인지 (새로 추가)
          return (
            // ✏️ 정기 개선 2026-12-30 12:35: 방금 합류면 둥근 모서리 + data-ring-once (옆 여백은 그대로라 이름 줄이 다른 줄과 맞음 · 예전: 늘 className="flex items-center gap-2 py-2.5")
            <li
              key={m.user_id}
              className={just ? 'flex items-center gap-2 rounded-xl py-2.5' : 'flex items-center gap-2 py-2.5'}
              data-admin-row={m.role}
              data-ring-once={just ? '' : undefined}
              data-admin-just={just ? '' : undefined}
            >
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1.5">
                  <b className="truncate">{p?.name ?? '관리자'}</b>
                  {me && <span className="shrink-0 text-sm text-mute">(나)</span>}
                  <span className={`badge shrink-0 ${m.role === 'owner' ? 'bg-brand-50 text-brand-700' : 'bg-gray-100 text-sub'}`}>{m.role === 'owner' ? '대표' : '관리자'}</span>
                  {/* ✏️ 정기 개선 2026-12-30 12:35: 10분 안이면 '✓ 방금 합류' (예전: 사흘 동안 늘 '새로') · 움직임 줄이기면 톡 없음 */}
                  {fresh && (
                    <span
                      className="badge shrink-0 animate-[pop_0.25s_var(--ease-spring)_both] bg-emerald-50 text-emerald-700 motion-reduce:animate-none"
                      data-admin-new={just ? 'just' : ''}
                    >
                      {just ? '✓ 방금 합류' : '새로'}
                    </span>
                  )}
                </span>
                <span className="block truncate text-sm text-sub">
                  {/* 다른 관리자 번호는 눌러서 바로 전화 (현장에서 서로 찾을 때) · 내 번호는 글자만 */}
                  {p?.phone && !me ? (
                    <a href={`tel:${p.phone}`} className="tabular-nums transition active:opacity-60" data-admin-tel>
                      {phoneFmt(p.phone)}
                    </a>
                  ) : (
                    <span className="tabular-nums">{phoneFmt(p?.phone)}</span>
                  )}
                  {joined && (
                    <span className="whitespace-nowrap text-mute" data-admin-joined>
                      {' '}
                      · {fmtDate(joined)} 합류
                    </span>
                  )}
                </span>
                {/* ✏️ 정기 개선 2026-12-31 05:35 (새로 추가): 내가 함께 맡은 다른 회사에서도 관리자면 작은 칩 한 줄 — '둘째도 관리' / '내 다른 회사 n곳도 관리'
                    짧은 이름(법인 표시 뺌) · 전체 이름은 title · 0.25초 톡 · 움직임 줄이기면 없음 · 위 '빼기'를 한 번 누르면 이 칩에 테두리(이 회사에서만 빠진다는 뜻) */}
                {also && (
                  <span
                    className="mt-1 inline-flex max-w-full animate-[pop_0.25s_var(--ease-spring)_both] items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-xs font-semibold text-brand-700 motion-reduce:animate-none"
                    title={`내가 함께 맡은 회사에서도 관리자 · ${also.join(' · ')}`}
                    data-admin-also={also.length}
                  >
                    <Icon name="building" className="shrink-0 text-brand-500" />
                    {also.length === 1 ? (
                      // 이름과 '도'를 붙여 한 덩어리로 ('둘째도 관리' · 사이 틈 없음 · 길면 끝이 …)
                      <span className="min-w-0 truncate">
                        <b className="font-bold">{companyParts(also[0]).core}</b>도 관리
                      </span>
                    ) : (
                      <span className="whitespace-nowrap">내 다른 회사 {also.length}곳도 관리</span>
                    )}
                  </span>
                )}
              </span>
              {owner && !me && (m.role === 'admin' || admin.isSuper) && (
                // ✏️ 정기 개선 2026-12-31 05:35: 다른 회사에서도 관리자면 두 번째 누름 글자를 '이 회사만 빼요' (그 회사에서는 그대로 · 빼는 규칙은 같음) — 예전: 늘 confirmText="뺄까요?"
                <form action={removeTeamAdmin.bind(null, m.user_id)} className="shrink-0" data-admin-remove={also ? 'also' : undefined}>
                  <ConfirmSubmit className="btn-gray btn-sm" confirmText={also ? '이 회사만 빼요' : '뺄까요?'}>
                    빼기
                  </ConfirmSubmit>
                </form>
              )}
            </li>
          )
        })}
      </ul>

      {/* 다른 회사도 맡는 관리자: 이 계정 그대로 다른 회사에 합류하거나 회사를 하나 더 (주소를 몰라 새 계정을 만들지 않게 · 정기 개선 2026-11-23 06:35) */}
      {!admin.isSuper && (
        <div className="space-y-2 border-t border-line pt-3" data-team-more>
          <p className="text-sm text-mute">다른 회사도 맡나요? 이 계정 그대로 써요.</p>
          <div className="grid grid-cols-2 gap-2">
            <Link href="/start?tab=join" className="btn-gray btn-sm transition active:scale-95" data-team-join>
              코드로 합류
            </Link>
            <Link href="/start" className="btn-gray btn-sm transition active:scale-95" data-team-new>
              새 회사 등록
            </Link>
          </div>
          {myWaiting > 0 && (
            <Link href="/start/wait" className="tap flex items-center justify-between gap-2 text-sm font-semibold text-amber-700" data-team-wait>
              <span>합류 승인을 기다리는 회사 {myWaiting}곳</span>
              <span aria-hidden>›</span>
            </Link>
          )}
        </div>
      )}
    </section>
  )
}
