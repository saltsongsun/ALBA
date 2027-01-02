import Icon from '@/components/Icon'
import PayTools from '@/components/PayTools'
import { RosterOpenBar } from '@/components/RosterLock'
import Empty from '@/components/Empty'
import Link from 'next/link'
import { announcePayday, nudgeWorkers, setAllPaid, setPaid, setPaidSelected } from '@/app/actions/admin'
import { PickAll, PickBar } from '@/components/BulkApprove'
import { GroupContact } from '@/components/GroupContact'
import { ConfirmSubmit, SubmitButton } from '@/components/ui'
import { decrypt } from '@/lib/crypto'
import { maskAccount, smsHead, won } from '@/lib/format'
import { calcDay, settle, TAX_LABEL, workingToday, roundCut, shiftOf, scheduledEnd } from '@/lib/pay' // ✏️ 정기 개선 2026-12-20 08:35: scheduledEnd 추가 (예전: shiftOf 까지)
import { OT_ASK_MIN } from '@/lib/pay' // ✏️ 사용자 요청 2026-12-21 (급여 수정 1): 기록보다 짧게 계산된 근무 (새로 추가)
import { fmtDate, kstAt, kstDate, kstDateTime, minutesText } from '@/lib/time'
import { kstTime } from '@/lib/time' // ✏️ 사용자 요청 2026-12-21 (급여 수정 1) (새로 추가)
import { paydayDate, paydayGuess } from '@/lib/payday'
import { ASK_PAYLATE, ASK_PAYWAIT, isPayAsk, parsePayday, SIGNAL } from '@/lib/signals' // ✏️ 정기 개선 2026-12-28 02:35: ASK_PAYWAIT·isPayAsk (예전: ASK_PAYLATE, isPayLateAsk, parsePayday, SIGNAL)
import type { Attendance, Job, VendorPayment } from '@/lib/types'
import { db } from '@/lib/db'
import { payState } from '@/lib/vendors'
import { weeklyPayMap } from '@/lib/weekly'
import { lastNudgeAt, nudgeAgo } from '@/lib/nudge'

/** 정산 탭 위 한 줄용 짧은 세금 이름 (자세한 설명은 '세금 계산 방법'에) */
// 정산 탭 '골라서 지급 완료' 폼 (체크칸이 form 속성으로 묶임)
const PAY_FORM = 'pay-pick'
const TAX_SHORT: Record<Job['tax_type'], string> = { daily: '일용근로 2.7%', business: '사업소득 3.3%', other: '기타소득 8.8%', none: '공제 없음' }
import type { WorkerLite } from './page'
import TransferCopy from '@/components/TransferCopy'
import LiveNumber from '@/components/LiveNumber'
import LedgerPanel from '../../LedgerPanel'
import { ledgerStatusIfOn } from '@/lib/ledger'
import { SwipeHint } from '@/components/SwipeHint'
// ✏️ 정기 개선 2026-12-04 19:36: 최근 계좌를 넣거나 바꾼 사람 '새 계좌' 칩
import AccountPeek from '@/components/AccountPeek'
import PayLand from '@/components/PayLand' // ✏️ 정기 개선 2026-12-28 02:35 (새로 추가)
import { isPaidAck, PAID_ACK } from '@/lib/signals' // ✏️ 정기 개선 2026-12-28 04:35: 근무자 '✓ 받았어요' (새로 추가)
import { newAccountDate } from '@/lib/newAccount'
// ✏️ 정기 개선 2026-12-12 01:35: 계좌번호와 은행이 엇갈려 보이는 사람 '⚠ 은행 확인' 칩
import BankCheck from '@/components/BankCheck'
import { holidayExtra, holidayName } from '@/lib/holidays' // ✏️ 정기 개선 2026-12-31 10:35: 공휴일 근무 · 가산 안 넣음 (새로 추가)
import { low2027, WAGE_2027_FROM } from '@/lib/wage2027' // ✏️ 정기 개선 2027-01-01 14:35: 최저임금보다 낮게 계산되는 근무 (새로 추가)
import { numFit } from '@/lib/numFit' // ✏️ 정기 개선 2026-12-12 14:35: 큰 금액이 칸에서 잘리지 않게 글자 크기 맞춤
import { arriveFar, distText } from '@/lib/coords' // ✏️ 정기 개선 2026-12-16 10:35: 현장에서 먼 곳에서 누른 출퇴근 (새로 추가)
import { DISMISS_NOTE, sickOf } from '@/lib/signals' // ✏️ 정기 개선 2026-12-20 08:35: 일찍 끝난 근무에서 먼저 귀가·귀가 조치 기록은 빼려고 (새로 추가)
import { EMERGENCY_MEMO } from '@/lib/emergency' // ✏️ 정기 개선 2026-12-22 00:35: 늦게 시작한 근무에서 긴급 QR로 중간에 합류한 사람은 빼려고 (새로 추가)
import SitTile, { SIT_RANK, SIT_WRAP, type SitTone } from '@/components/SitTile' // ✏️ 사용자 요청 2026-12-22: 정산 탭 위쪽 상황 버튼 (새로 추가)

// ✏️ 정기 개선 2026-12-04 22:36: peekUser 추가 (문의함 '계좌 변경'에서 들어오면 그 사람 '새 계좌' 칩을 저절로 한 번 · 예전: filesLeft 까지)
// ✏️ 정기 개선 2026-12-28 02:35: unpay 추가 (출석 체크 탭 '🔒 지급 완료 · 정산 탭 ›'에서 온 사람 · 그 사람 '지급완료' 버튼으로 데려가고, 미지급으로 바꾸면 '기록 고치러 가기' · 예전: peekUser 까지)
// ✏️ 정기 개선 2026-12-28 03:35: pay 추가 (문의 대화 '지급 전 n일 · 정산 ›'에서 온 사람 · 그 사람 '미지급' 버튼으로 데려가고, 지급 완료로 바꾸면 '대화로 돌아가기' · 예전: unpay 까지)
// ✏️ 정기 개선 2026-12-31 10:35: fivePlus(회사 '5인 이상' 체크) 받음 — 공휴일 근무 확인 줄에만 씀 (예전: pay?: string 까지)
export default async function PayTab({ job, atts, users, origin, company = '', filesOpen = true, filesLeft = 0, peekUser, unpay, pay, fivePlus = false }: { job: Job; atts: Attendance[]; users: Map<string, WorkerLite>; origin: string; company?: string; filesOpen?: boolean; filesLeft?: number; peekUser?: string; unpay?: { uid: string; date?: string }; pay?: string; fivePlus?: boolean }) {
  const userIds = [...new Set(atts.map((a) => a.user_id))]
  // 아래 조회들은 서로 기다릴 필요가 없어서 한 번에 출발 (예전: 외주 비용 → 업체 이름 → 주휴 → 계좌 요청 → 정산일 안내를 차례로)
  const noAccountIds = userIds.filter((uid) => !users.get(uid)?.bank_account_enc)
  // ✏️ 정기 개선 2026-12-22 00:35 (새로 추가): 이 공고에 긴급 QR로 그날 중간에 합류한 사람 (늦게 시작한 게 원래 계획이라 '늦게 시작한 근무'에서 뺌)
  //   우리 회사 · 이 공고 지원만 · 못 읽으면 빈 목록 (그러면 그냥 다 보여 줌) · 아래 조회들과 함께 출발
  const qrJoinedP = userIds.length
    ? db()
        .from('applications')
        .select('user_id, admin_memo')
        .eq('company_id', job.company_id)
        .eq('job_id', job.id)
        .eq('admin_memo', EMERGENCY_MEMO)
        .then(
          (r) => new Set(((r.data ?? []) as { user_id: string; admin_memo: string | null }[]).filter((x) => x.admin_memo === EMERGENCY_MEMO).map((x) => x.user_id)),
          () => new Set<string>(),
        )
    : Promise.resolve(new Set<string>())
  // ✏️ 정기 개선 2026-12-28 04:35 (새로 추가): 근무자가 '지난 근무'에서 '✓ 받았어요'를 누른 사람 → 이름 칸 '✓ 받았대요' 칩
  //   이 공고 · 우리 회사 문의함 · 근무자 글만 · 그 사람에게 보낸 마지막 '💸 급여 지급' 알림 뒤에 보낸 것만 (지급을 취소했다가 다시 하면 새로 받아야 함)
  type AckMsg = { thread_user_id: string; company_id: string | null; body: string; created_at: string }
  const ackRead = (fromAdmin: boolean, head: string) =>
    db()
      .from('messages')
      .select('thread_user_id, company_id, body, created_at')
      .eq('company_id', job.company_id)
      .eq('job_id', job.id)
      .eq('from_admin', fromAdmin)
      .like('body', `${head}%`)
      .limit(500)
      .then(
        (r) => ((r.data ?? []) as AckMsg[]).filter((m) => m.company_id === job.company_id && m.body.startsWith(head)),
        () => [] as AckMsg[],
      )
  const paidAckP: Promise<Map<string, string>> = userIds.length
    ? Promise.all([ackRead(true, SIGNAL.paid), ackRead(false, PAID_ACK)]).then(([sent, acks]) => {
        const lastSent = new Map<string, string>()
        for (const m of sent) if ((lastSent.get(m.thread_user_id) ?? '') < m.created_at) lastSent.set(m.thread_user_id, m.created_at)
        const out = new Map<string, string>()
        for (const m of acks) {
          const at = lastSent.get(m.thread_user_id)
          if (!at || m.created_at < at || !isPaidAck(m.body)) continue
          if ((out.get(m.thread_user_id) ?? '') < m.created_at) out.set(m.thread_user_id, m.created_at)
        }
        return out
      })
    : Promise.resolve(new Map<string, string>())
  const [{ vpays, vnames }, weekly, accountAt, lastPayday, payAsked, ledger] = await Promise.all([
    // 이 행사의 외주 비용 (협력업체 대금) → 인건비와 합쳐 행사 비용 합계
    db()
      .from('vendor_payments')
      .select('*').eq('company_id', job.company_id)
      .eq('job_id', job.id)
      .then((r) => (r.error ? [] : (r.data as VendorPayment[]).filter((p) => p.job_id === job.id)))
      .then(async (vpays) => ({
        vpays,
        vnames: vpays.length
          ? await db()
              .from('vendors')
              .select('id, name').eq('company_id', job.company_id)
              .in('id', [...new Set(vpays.map((p) => p.vendor_id))])
              .then((r) => new Map(((r.data ?? []) as { id: string; name: string }[]).map((v) => [v.id, v.name])))
          : new Map<string, string>(),
      })),
    // 주휴수당: 같은 회사 여러 공고를 합쳐 주(월~일)마다 요건을 확인 → 그 주 마지막 근무일 기록에 붙음 (lib/weekly)
    weeklyPayMap(job.company_id, atts).catch(() => new Map<string, number>()),
    // 마지막 '계좌 등록 요청' 앱 알림 때 (같은 알림을 금방 또 보내지 않게) — 이 공고 · 우리 회사 문의함에서만
    noAccountIds.length ? lastNudgeAt(job.company_id, job.id, SIGNAL.account) : Promise.resolve(null),
    // 정산 예정일: 마지막으로 알린 것 (근무자 문의함에 남은 안내)
    userIds.length
      ? db()
          .from('messages')
          .select('body, created_at')
          .eq('company_id', job.company_id)
          .eq('job_id', job.id)
          .eq('from_admin', true)
          .like('body', `${SIGNAL.payday}%`)
          .order('created_at', { ascending: false })
          .limit(1)
          .then((r) => {
            const m = ((r.data ?? []) as { body: string; created_at: string }[]).filter((x) => x.body.startsWith(SIGNAL.payday)).sort((a, b) => b.created_at.localeCompare(a.created_at))[0]
            return m ? { label: parsePayday(m.body), at: kstDateTime(m.created_at), day: kstDate(new Date(m.created_at)) } : null
          })
      : Promise.resolve(null),
    // 근무자가 '지난 근무'에서 보낸 급여 문의 (정산일이 지났는데 안 들어왔어요) — 이 공고 · 우리 회사 문의함에서만
    // ✏️ 정기 개선 2026-12-28 02:35: 근무자 '급여가 아직 안 들어왔어요…'(평소보다 늦어요 · 물어보기 · ASK_PAYWAIT)도 같은 '💬 급여 문의' 칩
    //   앞부분 두 가지를 따로 찾아 합침 (회사·공고·근무자 글 조건은 그대로 · isPayAsk로 한 번 더 확인)
    //   예전: .like('body', `${ASK_PAYLATE.slice(0, 12)}%`) 한 번 + .filter((m) => isPayLateAsk(m.body))
    userIds.length
      ? Promise.all(
          [ASK_PAYLATE, ASK_PAYWAIT].map((head) =>
            db()
              .from('messages')
              .select('thread_user_id, body')
              .eq('company_id', job.company_id)
              .eq('job_id', job.id)
              .eq('from_admin', false)
              .like('body', `${head.slice(0, 12)}%`)
              .limit(500)
              .then(
                (r) => (r.data ?? []) as { thread_user_id: string; body: string }[],
                () => [] as { thread_user_id: string; body: string }[],
              ),
          ),
        ).then((lists) => new Set(lists.flat().filter((m) => isPayAsk(m.body)).map((m) => m.thread_user_id)))
      : Promise.resolve(new Set<string>()),
    // 대금 시트(거래장부) 연동: 장부 회사의 관리자 화면에만 · 이 공고에서 장부에 올린 사람 / 장부 입금확인으로 지급 완료가 된 사람
    ledgerStatusIfOn(job.company_id, job.id), // 회사 확인·기록 읽기를 함께 (속도 개선 2026-11-22)
  ])
  const paidAcked = await paidAckP // ✏️ 정기 개선 2026-12-28 04:35 (새로 추가)
  const wk = (a: Attendance) => ({ ...a, weekly_pay: weekly.get(a.id) ?? 0 })
  const rows = userIds
    .map((uid) => {
      const mine = atts.filter((a) => a.user_id === uid)
      const done = mine.filter((a) => a.clock_out)
      const days = mine.map((a) => calcDay(job, wk(a)))
      return {
        uid,
        user: users.get(uid),
        s: settle(job, days),
        // 절사 단위(예: 30분) 때문에 인정시간에서 빠진 분 (휴게 뺀 실제 근무 − 인정시간 · 보여 주기만)
        cut: days.reduce((t, d) => t + roundCut(d), 0),
        paid: done.length > 0 && done.every((a) => a.paid),
        done: done.length,
        unconfirmed: done.filter((a) => !a.confirmed).length,
      }
    })
    .sort((a, b) => (a.user?.name ?? '').localeCompare(b.user?.name ?? '', 'ko'))
  const sum = (k: 'gross' | 'incomeTax' | 'localTax' | 'insurance' | 'deduction' | 'net' | 'paidMin' | 'days') =>
    rows.reduce((t, r) => t + r.s[k], 0)
  const incomplete = rows.reduce((t, r) => t + r.s.incomplete, 0)
  const unconfirmed = rows.reduce((t, r) => t + r.unconfirmed, 0)
  // 계좌가 없으면 입금을 못 하므로 정산 전에 한 번에 요청
  const noAccount = rows.filter((r) => !r.user?.bank_account_enc)
  // 마지막 '계좌 등록 요청' 앱 알림 때 (같은 알림을 금방 또 보내지 않게) — 이 공고 · 우리 회사 문의함에서만
  const accountAgo = noAccount.length ? nudgeAgo(accountAt) : null
  const unpaid = rows.filter((r) => r.done > 0 && !r.paid)
  // ✏️ 정기 개선 2026-12-28 02:35 (새로 추가): 출석 체크 탭에서 온 그 사람·그날 기록 (그날 기록이 정말 미지급이 됐을 때만 '기록 고치러 가기' · 일부만 지급된 사람은 안내 없음)
  const unpayDay = unpay?.date ? atts.find((a) => a.user_id === unpay.uid && a.work_date === unpay.date && a.clock_out) : undefined
  // 계약 종료 시각 이후 기록이 있는데 아직 서로 확인이 안 끝난 근무 (금액에서 빠져 있음)
  const otWaiting = atts.filter((a) => a.clock_out && calcDay(job, a).otOpen).length
  // 오늘 아직 근무 중(퇴근 전)은 따로: 고칠 일이 아니라 퇴근하면 금액에 들어감
  const todayKst = kstDate()
  const live = workingToday(atts, todayKst)
  // ✏️ 정기 개선 2026-11-29 16:36: 지금 근무 중인 사람 (위 '오늘 근무 중 n명'과 같은 기준) → 표의 그 줄 이름 아래 '근무 중 · 퇴근하면 계산'
  //   (0분·0원 줄을 잘못된 기록으로 알거나 먼저 지급하지 않게 · 계산은 그대로)
  const liveIds = new Set(atts.filter((a) => !!a.clock_in && !a.clock_out && a.work_date === todayKst).map((a) => a.user_id))
  // ✏️ 정기 개선 2026-11-29 16:36: 표의 0일·0분·0원 칸은 흐리게 (숫자가 있는 칸이 먼저 보이게 · 값은 그대로)
  const z = (n: number) => (n === 0 ? 'text-mute' : '')
  // 지난날 퇴근 기록이 없는 근무 → 출퇴근 탭의 그 날짜·그 사람으로 바로 가서 고치기
  const missing = atts.filter((a) => a.clock_in && !a.clock_out && a.work_date !== todayKst).sort((a, b) => a.work_date.localeCompare(b.work_date))
  const fixHref = missing[0] ? `/admin/jobs/${job.id}?tab=att&date=${missing[0].work_date}&fix=${missing[0].user_id}#att-${missing[0].user_id}` : null
  // ✏️ 정기 개선 2026-12-14 18:35: 노란 '정리할 근무' 상자를 줄마다 바로 가는 줄로 (새로 추가 · 세는 기준은 위 otWaiting·unconfirmed·missing 그대로 · 계산 규칙 그대로)
  //   연장 확인 전: 내가 정할 것(인정·불인정)을 먼저, 없으면 근무자 확인을 기다리는 것 → 출퇴근 탭 그날 · 그 사람 연장 칸(#ot-사람)
  const md = (d: string) => `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`
  const nameOf = (uid: string) => users.get(uid)?.name ?? '근무자'
  const otList = atts.filter((a) => a.clock_out && calcDay(job, a).otOpen).sort((a, b) => a.work_date.localeCompare(b.work_date))
  const otWait = otList.filter((a) => a.ot_status === 'pending' && a.ot_by === 'admin') // 내가 인정함 · 근무자 확인 기다림
  const otMine = otList.filter((a) => !(a.ot_status === 'pending' && a.ot_by === 'admin')) // 내가 정할 것
  const otFirst = otMine[0] ?? otWait[0]
  const otHref = otFirst ? `/admin/jobs/${job.id}?tab=att&date=${otFirst.work_date}#ot-${otFirst.user_id}` : null
  //   확정 전: 날짜마다 몇 건 → 그날 출퇴근 탭 '이날 근무 확정' 버튼(#confirm-day)으로 (앞 3일 · 나머지는 '+n일')
  const unconfDays = [...atts.filter((a) => a.clock_out && !a.confirmed).reduce((m, a) => m.set(a.work_date, (m.get(a.work_date) ?? 0) + 1), new Map<string, number>())].sort((a, b) => a[0].localeCompare(b[0]))
  // ✏️ 정기 개선 2026-11-27 03:36: 시작보다 1시간 넘게 일찍 찍힌 출근 (밤에 잘못 눌렀거나 미리 누른 경우)
  //   '시작 전 근무는 급여에 안 넣기'를 켜지 않은 공고라 그 시간이 급여에 그대로 들어감 → 지급 전에 한 번 보게 (계산 규칙은 그대로 · 알리기만)
  //   출퇴근 탭의 '조기' 배지와 같은 기준(그 기록의 시작 시각) · 이미 고친 기록(보정)·지급 끝난 기록은 뺌
  const early = job.early_clamp
    ? []
    : atts
        .filter((a) => a.clock_in && !a.adj_in && !a.paid && a.work_date)
        .map((a) => {
          const start = shiftOf(job, a).start_time
          return { a, start: start.slice(0, 5), min: Math.round((kstAt(a.work_date, start).getTime() - Date.parse(a.clock_in)) / 60_000) }
        })
        .filter((x) => x.min > 60)
        .sort((x, y) => y.min - x.min)
  // ✏️ 정기 개선 2026-11-27 11:36: 같은 날 · 같은 시작 시각에 2건 이상이면 '한 번에 고치기' → 출퇴근 탭 '여러 명 시간 한 번에 고치기'가
  //   그 사람들을 고르고 출근 칸을 시작 시각으로 채운 채 열림 (저장은 원래처럼 두 번 눌러서 · 날짜·시작이 섞이면 한 사람씩)
  const earlyBulk = early.length >= 2 && early.every((x) => x.a.work_date === early[0].a.work_date && x.start === early[0].start)
  const earlyHref = !early.length
    ? null
    : earlyBulk
      ? `/admin/jobs/${job.id}?tab=att&date=${early[0].a.work_date}&bulk=${early.slice(0, 100).map((x) => x.a.user_id).join(',')}&in=${early[0].start}&from=pay#bulk-adjust`
      : `/admin/jobs/${job.id}?tab=att&date=${early[0].a.work_date}&fix=${early[0].a.user_id}&from=pay#att-${early[0].a.user_id}`
  // ✏️ 정기 개선 2026-12-16 10:35: 현장에서 한참 먼 곳에서 누른 출근·퇴근 (새로 추가 · 알리기만 · 계산 규칙·금액은 그대로)
  //   앱이 그때 잰 거리(출근 in_distance_m · 퇴근 out_distance_m)가 허용 반경을 많이 넘은 기록 = 집·차 안에서 누른 퇴근일 수 있음 → 지급 전에 시간 한 번 보기
  //   기준은 출퇴근 탭 거리 막대와 같은 arriveFar('mid'·'far' = 반경보다 300m(또는 반경) 넘게 더 먼 곳) · 현장 좌표가 없는 공고는 안 셈
  //   이미 시간을 고친 쪽(보정)·지급 끝난 기록은 뺌 · 한 기록에 두 쪽이 다 멀면 더 먼 쪽 하나로 · 먼 순서
  const farRecs =
    job.lat == null || job.lng == null
      ? []
      : atts
          .filter((a) => a.clock_in && !a.paid && a.work_date)
          .flatMap((a) => {
            const sides: { side: 'in' | 'out'; m: number }[] = []
            const inK = arriveFar(a.in_distance_m, job.gps_radius_m)
            if (!a.adj_in && a.in_distance_m != null && (inK === 'mid' || inK === 'far')) sides.push({ side: 'in', m: a.in_distance_m })
            const outK = arriveFar(a.out_distance_m, job.gps_radius_m)
            if (a.clock_out && !a.adj_out && a.out_distance_m != null && (outK === 'mid' || outK === 'far')) sides.push({ side: 'out', m: a.out_distance_m })
            if (!sides.length) return []
            const top = sides.sort((x, y) => y.m - x.m)[0]
            return [{ a, side: top.side, m: top.m }]
          })
          .sort((x, y) => y.m - x.m)
  const farHref = farRecs[0] ? `/admin/jobs/${job.id}?tab=att&date=${farRecs[0].a.work_date}&fix=${farRecs[0].a.user_id}&from=pay#att-${farRecs[0].a.user_id}` : null
  // ✏️ 정기 개선 2026-12-20 08:35: 예정 종료보다 1시간 넘게 일찍 누른 퇴근 (새로 추가 · 알리기만 · 계산 규칙·금액은 그대로 — 일한 만큼만 들어감)
  //   종료를 잘못 일찍 눌렀거나, 일찍 끝났는데 담당자가 모르는 경우를 지급 전에 한 번 보게
  //   기준 시각: 그 기록의 예정 종료 (동의한 근무시간 변경은 출근 기록 sched_end에 들어가 있어 shiftOf가 그대로 씀 · 밤샘은 다음 날)
  //   빼는 것: 이미 고친 퇴근(보정)·지급 끝남·아직 근무 중·아파서/다쳐서/개인 사정으로 먼저 귀가·귀가 조치 (이유를 이미 아는 기록)
  const short = atts
    .filter((a) => a.clock_in && a.clock_out && !a.adj_out && !a.paid && a.work_date && !sickOf(a.note) && !a.note?.startsWith(DISMISS_NOTE))
    .map((a) => {
      const sh = shiftOf(job, a)
      const startAt = kstAt(a.work_date, sh.start_time).getTime()
      const endAt = scheduledEnd(sh, a.work_date).getTime()
      const out = Date.parse(a.clock_out as string)
      // 막대용: 예정 시간 중 몇 %까지 했는지 (시작 전에 끝났으면 0)
      const pct = endAt > startAt ? Math.max(0, Math.min(100, Math.round(((out - startAt) / (endAt - startAt)) * 100))) : 0
      return { a, end: sh.end_time.slice(0, 5), out, min: Math.round((endAt - out) / 60_000), pct }
    })
    .filter((x) => x.min > 60)
    .sort((x, y) => y.min - x.min)
  const shortHref = short[0] ? `/admin/jobs/${job.id}?tab=att&date=${short[0].a.work_date}&fix=${short[0].a.user_id}&from=pay#att-${short[0].a.user_id}` : null
  // ✏️ 사용자 요청 2026-12-21 (급여 수정 1): 기록된 종료보다 짧게 계산된 근무 → 왜 거기까지만 들어갔는지 한 줄로 (새로 추가 · 알리기만 · 계산 규칙·금액은 그대로)
  //   계약 종료 뒤는 서로 확인한(agreed) 연장만큼만 들어감 → 확인된 연장이 기록보다 짧거나(종료를 20:00으로 고쳤는데 확인은 84분) 불인정이면
  //   '종료 20:00 · 계산은 19:24까지 · 확인된 연장 1시간 24분'처럼 · 아직 확인 전(otOpen)은 위 '연장 확인 전' 줄에 있어서 뺌 · 지급 끝난 기록도 뺌
  //   차이가 10분(OT_ASK_MIN) 이상일 때만 · 차이가 큰 순서 · 기준 시각은 그 기록의 예정 종료(동의한 변경 포함 · 밤샘은 다음 날)
  const capped = atts
    .filter((a) => a.clock_in && a.clock_out && !a.paid && a.work_date)
    .flatMap((a) => {
      const d = calcDay(job, a)
      const gap = d.afterMin - d.agreedOtMin
      if (d.otOpen || gap < OT_ASK_MIN) return []
      const limit = scheduledEnd(shiftOf(job, a), a.work_date).getTime()
      const why = a.ot_status === 'agreed' ? `확인된 연장 ${minutesText(d.agreedOtMin)}` : a.ot_by === 'worker' ? '근무자가 제시간에 끝났다고 답함' : '연장 불인정'
      // ✏️ 사용자 요청 2026-12-21 (급여 수정 1 · 다시 인정): 담당자가 늘려 인정해 근무자 확인을 기다리는 중이면 '늘린 2시간 확인 기다림'을 따로 덧붙임 (확인 전까지 계산은 그대로)
      const wait = a.ot_status === 'agreed' && a.ot_raise_minutes != null && Math.min(a.ot_raise_minutes, d.afterMin) > d.agreedOtMin ? `늘린 ${minutesText(Math.min(a.ot_raise_minutes, d.afterMin))} 확인 기다림` : null
      return [{
        a,
        wait,
        end: kstTime(new Date(a.adj_out ?? (a.clock_out as string))),
        cap: kstTime(new Date(limit + d.agreedOtMin * 60_000)),
        gap,
        why,
        // 막대용: 계약 종료 뒤 기록 중 계산에 들어간 몫 (%)
        pct: d.afterMin > 0 ? Math.round((d.agreedOtMin / d.afterMin) * 100) : 0,
      }]
    })
    .sort((x, y) => y.gap - x.gap)
  const cappedHref = capped[0] ? `/admin/jobs/${job.id}?tab=att&date=${capped[0].a.work_date}#ot-${capped[0].a.user_id}` : null
  // ✏️ 정기 개선 2026-12-22 00:35: 예정 시작보다 1시간 넘게 늦게 누른 근무 시작 (새로 추가 · 알리기만 · 계산 규칙·금액은 그대로 — 시작 뒤 일한 만큼만 들어감)
  //   현장엔 제시간에 왔는데 '근무 시작'을 늦게 눌렀거나, 실제로 늦게 온 경우를 지급 전에 한 번 보게 (위 '일찍 끝난 근무'의 짝)
  //   기준 시각: 그 기록의 예정 시작 (출퇴근 탭 '지각 n' 배지와 같은 기준 · 동의한 근무시간 변경은 sched_*로 shiftOf가 그대로 씀)
  //   빼는 것: 이미 고친 출근(보정)·지급 끝남·긴급 QR로 그날 중간에 합류한 사람 · 늦은 순서
  const qrJoined = await qrJoinedP
  const late = atts
    .filter((a) => a.clock_in && !a.adj_in && !a.paid && a.work_date && !qrJoined.has(a.user_id))
    .map((a) => {
      const sh = shiftOf(job, a)
      const startAt = kstAt(a.work_date, sh.start_time).getTime()
      const endAt = scheduledEnd(sh, a.work_date).getTime()
      const inAt = Date.parse(a.clock_in)
      // 막대용: 예정 시간(시작 → 예정 종료) 중 근무 시작을 누른 뒤 몫 (%) — 늦을수록 짧음 · 예정 종료 뒤에 눌렀으면 0
      const pct = endAt > startAt ? Math.max(0, Math.min(100, Math.round(((endAt - inAt) / (endAt - startAt)) * 100))) : 0
      return { a, start: sh.start_time.slice(0, 5), at: kstTime(a.clock_in), min: Math.round((inAt - startAt) / 60_000), pct }
    })
    .filter((x) => x.min > 60)
    .sort((x, y) => y.min - x.min)
  const lateHref = late[0] ? `/admin/jobs/${job.id}?tab=att&date=${late[0].a.work_date}&fix=${late[0].a.user_id}&from=pay#att-${late[0].a.user_id}` : null
  // ✏️ 정기 개선 2026-12-31 10:35: 공휴일에 일했는데 추가지급이 비어 있는 근무 (새로 추가 · 알리기만 · 급여 계산 규칙·금액은 그대로)
  //   앱은 공휴일 휴일 가산을 자동으로 더하지 않음 → 5인 이상 회사만 지급 전에 한 번 보게 (출퇴근 탭 '추가지급에 넣기'로 바로)
  //   대상: 회사 '5인 이상' 체크 · 근무 시작·종료 둘 다 있음 · 지급 전 · 정해진 날 공휴일 · 추가지급 0 · 계산된 근무 시간 있음 · 날짜 순
  //   어림 금액: 시급 공고만 (출퇴근 탭 HolidayFill과 같은 holidayExtra) · 일급 등은 금액 없이
  const holi = fivePlus
    ? atts
        .filter((a) => a.clock_in && a.clock_out && !a.paid && a.work_date && holidayName(a.work_date) && !((a.extra_pay ?? 0) > 0))
        .map((a) => ({ a, name: holidayName(a.work_date)!, min: calcDay(job, a).paidMin }))
        .filter((x) => x.min > 0)
        .sort((x, y) => x.a.work_date.localeCompare(y.a.work_date) || nameOf(x.a.user_id).localeCompare(nameOf(y.a.user_id)))
    : []
  const holiWon = job.pay_type === 'hourly' && holi[0] ? holidayExtra(holi[0].min, job.hourly_wage, job.premium_enabled) : 0
  const holiHref = holi[0] ? `/admin/jobs/${job.id}?tab=att&date=${holi[0].a.work_date}&fix=${holi[0].a.user_id}&from=pay#att-${holi[0].a.user_id}` : null
  // ✏️ 정기 개선 2027-01-01 14:35: 1/1부터 최저임금(시급 10,700원)보다 낮은 공고 급여로 계산되는 근무 (새로 추가 · 알리기만 · 급여 계산 규칙·금액은 그대로)
  //   12/30 전에 저장된 공고는 급여가 예전 그대로일 수 있음 → 2027년 날의 근무가 생기면 지급 전에 한 번 보게 (공고 급여 칸 #wage-2027로 바로)
  //   대상: 공고 급여가 low2027(저장할 때 서버 검사와 같은 셈법)에 걸림 · 근무일 2027-01-01부터 · 근무 시작 있음 · 지급 전 · 날짜 → 이름 순
  const w27 = low2027(job)
  const w27Recs = w27
    ? atts
        .filter((a) => a.clock_in && !a.paid && a.work_date && a.work_date >= WAGE_2027_FROM)
        .sort((x, y) => x.work_date.localeCompare(y.work_date) || nameOf(x.user_id).localeCompare(nameOf(y.user_id)))
    : []
  const w27Href = w27 && w27Recs[0] ? `/admin/jobs/${job.id}/edit#wage-2027` : null

  // 한눈에: 지급할 사람 중 몇 명에게 보냈는지 · 남은 금액 (계산은 위 정산과 같은 값 — 규칙은 그대로)
  const payable = rows.filter((r) => r.done > 0)
  const paidN = payable.filter((r) => r.paid).length
  const leftWon = unpaid.reduce((t, r) => t + r.s.net, 0)
  const paidPct = payable.length ? Math.round((paidN / payable.length) * 100) : 0
  // 처음 고를 정산 예정일은 공고의 지급일 글자로 짐작 (마지막으로 알린 날짜는 위에서 함께 받아 옴)
  const guess = paydayGuess(job.pay_day, job.end_date)
  // 근무자에게 알린 정산일 (날짜 모양으로 알렸을 때만)
  const promised = lastPayday?.label ? paydayDate(lastPayday.label, lastPayday.day) : null

  // ✏️ 사용자 요청 2026-12-22 "버튼위주로 하고 누르면 나오는 식으로해서 심플하게 … 상황별로 버튼을 잘 정리해줘" (새로 추가): 정산 탭 위쪽 '상황 버튼' 4개
  //   지급 전 확인 · 계좌 없음 · 예정일 알리기 · 지급 · 파일 — 버튼에 건수와 가장 급한 것 한 줄 · 누르면 그 상자들만 버튼 아래에 펼침 (한 번에 하나)
  //   처음 펼쳐 두는 것: 확인할 근무 → (지급 전인데) 계좌 없음 → 알린 정산일이 오늘·지남 → 지급 · 파일(지급 전 사람이 있을 때) · 모두 없으면 다 닫힘
  //   세는 기준·상자 안 글·숫자·버튼·동작은 아래 상자들 그대로 (자리만 버튼 아래로 옮김)
  const checks = (
    [
      otWaiting > 0 && otFirst && otHref ? { t: `연장 확인 전 ${otWaiting}건`, n: otWaiting, tone: 'amber' } : null,
      missing.length > 0 && fixHref ? { t: `퇴근 기록 없음 ${missing.length}건`, n: missing.length, tone: 'rose' } : null,
      unconfirmed > 0 ? { t: `확정 전 근무 ${unconfirmed}건`, n: unconfirmed, tone: 'amber' } : null,
      early.length > 0 && earlyHref ? { t: `일찍 찍힌 출근 ${early.length}건`, n: early.length, tone: 'amber' } : null,
      farRecs.length > 0 && farHref ? { t: `먼 곳에서 누른 출퇴근 ${farRecs.length}건`, n: farRecs.length, tone: 'rose' } : null,
      short.length > 0 && shortHref ? { t: `일찍 끝난 근무 ${short.length}건`, n: short.length, tone: 'amber' } : null,
      capped.length > 0 && cappedHref ? { t: `기록보다 짧게 계산된 근무 ${capped.length}건`, n: capped.length, tone: 'calm' } : null,
      late.length > 0 && lateHref ? { t: `늦게 시작한 근무 ${late.length}건`, n: late.length, tone: 'amber' } : null,
      // ✏️ 정기 개선 2026-12-31 10:35: 공휴일 근무 · 가산 안 넣음 (새로 추가)
      holi.length > 0 && holiHref ? { t: `공휴일 근무 ${holi.length}건`, n: holi.length, tone: 'amber' } : null,
      // ✏️ 정기 개선 2027-01-01 14:35: 최저임금보다 낮게 계산되는 근무 (새로 추가 · 빨강이라 버튼 둘째 줄에 먼저)
      w27Recs.length > 0 && w27Href ? { t: `최저임금보다 낮은 근무 ${w27Recs.length}건`, n: w27Recs.length, tone: 'rose' } : null,
    ] as ({ t: string; n: number; tone: SitTone } | null)[]
  )
    .filter((x): x is { t: string; n: number; tone: SitTone } => !!x)
    // 버튼 둘째 줄은 가장 급한 것 (빨강 → 주황 → 파랑 · 같으면 위 차례)
    .sort((a, b) => SIT_RANK[b.tone] - SIT_RANK[a.tone])
  const checkTone: SitTone = checks[0]?.tone ?? 'calm'
  const noAccUnpaid = unpaid.some((r) => !r.user?.bank_account_enc)
  const canNotice = userIds.length > 0 && unpaid.length > 0
  const noticeTone: SitTone = promised && promised < todayKst ? 'rose' : promised && promised === todayKst ? 'amber' : 'calm'
  const noticeTop =
    promised && promised <= todayKst
      ? promised < todayKst
        ? `정산일 ${fmtDate(promised)} 지남`
        : '오늘이 정산일이에요'
      : lastPayday?.label
        ? `'${lastPayday.label}'로 알렸어요`
        : '아직 안 알렸어요'
  const payOpen = checks.length
    ? 'check'
    : noAccUnpaid
      ? 'account'
      : canNotice && promised && promised <= todayKst
        ? 'notice'
        : unpaid.length
          ? 'tools'
          : null

  return (
    <div className="space-y-4">
      {payable.length > 0 && (
        <div className="card space-y-3" data-pay-summary>
          <div className="grid grid-cols-3 gap-2 text-center">
            <div className="min-w-0">
              <p className="text-xs text-mute">실수령 합계</p>
              {/* ✏️ 정기 개선 2026-12-12 14:35: 7자리 이상이면 글자를 한 단계씩 작게 (360px에서 '1,234,5..'로 잘리던 것) · 예전: className="mt-0.5 truncate text-lg font-extrabold" */}
              <p className={`mt-0.5 truncate ${numFit(sum('net'), 'cell')} font-extrabold`} data-num-fit>
                <LiveNumber value={sum('net')} countUp />
                <span className="text-sm font-bold">원</span>
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-mute">지급 완료</p>
              <p className={`mt-0.5 text-lg font-extrabold ${paidN === payable.length ? 'text-emerald-600' : ''}`} data-paid-count>
                <LiveNumber value={paidN} />
                <span className="text-sm font-bold text-mute">/{payable.length}명</span>
              </p>
            </div>
            <div className="min-w-0">
              <p className="text-xs text-mute">남은 지급</p>
              {/* ✏️ 정기 개선 2026-12-12 14:35: 남은 금액도 자릿수에 맞춰 글자 크기 맞춤 · 예전: … truncate text-lg font-extrabold … */}
              <p className={`mt-0.5 truncate ${leftWon > 0 ? numFit(leftWon, 'cell') : 'text-lg'} font-extrabold ${leftWon > 0 ? 'text-rose-600' : 'text-emerald-600'}`} data-left data-num-fit>
                {leftWon > 0 ? (
                  <>
                    <LiveNumber value={leftWon} countUp />
                    <span className="text-sm font-bold">원</span>
                  </>
                ) : (
                  '없음'
                )}
              </p>
            </div>
          </div>
          {/* 지급 진행 막대 (보낸 사람 비율) */}
          <div className="h-2 overflow-hidden rounded-full bg-line" role="progressbar" aria-label="지급 진행" aria-valuenow={paidPct} aria-valuemin={0} aria-valuemax={100}>
            <div className="h-full origin-left rounded-full bg-emerald-500 transition-transform duration-500" style={{ transform: `scaleX(${paidPct / 100})` }} />
          </div>
          {/* 모두 지급하면: 체크가 그려지며 한 줄 (마지막 한 명까지 끝났다는 걸 바로 알게) */}
          {paidN === payable.length && (
            <p className="flex animate-pop items-center justify-center gap-1.5 text-sm font-bold text-emerald-700" data-all-paid>
              <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
                <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw" />
              </svg>
              모두 지급했어요
            </p>
          )}
          {/* ✏️ 정기 개선 2026-12-28 05:35 (새로 추가): 지급한 사람 중 '✓ 받았어요'를 누른 사람 수 (아래 이름 칸 '✓ 받았대요' 칩을 하나씩 세지 않아도 되게)
              · 한 명이라도 알렸을 때만 · 모두 알리면 초록 '지급한 n명 모두 받았대요' · 숫자 0.25초 톡 (움직임 줄이기면 없음) · 위 숫자·막대는 그대로 */}
          {(() => {
            const ackN = payable.filter((r) => r.paid && paidAcked.has(r.uid)).length
            if (!ackN || !paidN) return null
            const all = ackN >= paidN
            return (
              <p className={`text-center text-xs ${all ? 'animate-[pop_0.25s_var(--ease-spring)_both] font-semibold text-emerald-700 motion-reduce:animate-none' : 'text-sub'}`} data-paid-ack-sum={`${ackN}/${paidN}`}>
                {all ? (
                  <>💬 지급한 {paidN}명 모두 받았대요</>
                ) : (
                  <>
                    💬 지급한 {paidN}명 중{' '}
                    <b key={ackN} className="inline-block animate-[pop_0.25s_var(--ease-spring)_both] font-bold text-emerald-700 tabular-nums motion-reduce:animate-none">
                      {ackN}명이
                    </b>{' '}
                    받았대요
                  </>
                )}
              </p>
            )
          })()}
          {/* 주휴수당이 붙은 사람 (같은 회사 여러 공고를 합쳐 주마다 확인 → 그 주 마지막 근무일 정산에 들어감) */}
          {(() => {
            const wp = rows.filter((r) => r.s.weeklyPay > 0)
            if (!wp.length) return null
            return (
              <Link href={`/admin/weekly?w=${job.start_date}`} className="flex items-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-xs text-emerald-800" data-weekly-note>
                <b className="min-w-0 flex-1 truncate">주휴수당 {wp.length}명 · {won(wp.reduce((t, r) => t + r.s.weeklyPay, 0))} 포함</b>
                <span aria-hidden className="shrink-0">›</span>
              </Link>
            )
          })()}
        </div>
      )}
      {/* ✏️ 사용자 요청 2026-12-22 (위 '상황 버튼' 계산 참고): 요약 아래에 상황 버튼 4개 (휴대폰 2×2 · 넓은 화면 한 줄) → 누르면 그 상자들만 아래에 펼침
          예전 차례 (모두 펼친 채 위에서부터 길게): 정산 예정일 알리기 → 요약 → 규칙 한 줄·지급 버튼·급여 설정/엑셀/인쇄 → 대금 시트 → 계좌 미등록
            → 오늘 근무 중 → 정리할 근무·일찍 찍힌 출근·먼 곳·일찍 끝남·짧게 계산·늦게 시작 → 표
          지금 차례: 요약 → 규칙 한 줄 → 상황 버튼 [지급 전 확인 · 계좌 없음 · 예정일 알리기 · 지급 · 파일] → 오늘 근무 중 → 표 */}
      {/* ✏️ 사용자 요청 2026-12-22: 규칙 한 줄은 따로 (예전: 아래 지급 버튼들과 한 줄 <div className="flex flex-wrap items-center justify-between gap-3"> 안) */}
      {/* 한 줄로 짧게 (자세한 세금 계산은 맨 아래 '세금 계산 방법'에 접어 둠) */}
      <p className="text-sm text-sub" data-pay-rule>
        {job.pay_type === 'daily' ? `일급 ${won(job.daily_wage)}` : `시급 ${won(job.hourly_wage)}`} · {TAX_SHORT[job.tax_type]}
        {job.tax_type === 'daily' && job.employment_insurance ? ' · 고용보험' : ''}
        {job.premium_enabled ? ' · 가산' : ''}
      </p>
      <div className={SIT_WRAP} data-pay-sits={payOpen ?? ''}>
        <SitTile name="pay-sit" id="check" i={0} icon="alert" label="지급 전 확인" n={checks.reduce((t, c) => t + c.n, 0)} top={checks[0]?.t} more={checks.length - 1} tone={checkTone} open={payOpen === 'check'} empty={checks.length ? null : '✓ 확인할 것 없음'} data="pay">
          {/* ✏️ 정기 개선 2026-12-14 18:35: 한 문단 → 줄마다 '무엇 n건 / 어떻게 되는지 · 누구' + 오른쪽 바로 가기 (누름 반응 0.15초 · 줄이 차례로 0.25초 · 움직임 줄이기면 없음)
              예전: <p className="rounded-xl bg-amber-50 px-4 py-3 text-sm text-amber-800" data-pay-warn> 안에
                '계약 종료 시각 이후 근무 n건은 아직 서로 확인되지 않아 종료 시각까지만 계산돼 있어요.' (바로 가기 없음)
                '퇴근 기록이 없는 근무 n건은 금액에서 빠져 있어요. 출퇴근에서 고치기 →'
                '아직 확정하지 않은 근무 n건이 있어요. 출퇴근 탭에서 확인해 주세요.' (바로 가기 없음) */}
          {/* ✏️ 정기 개선 2027-01-01 14:35: 1/1부터 최저임금보다 낮은 공고 급여로 계산되는 근무 → 공고 급여 칸으로 바로 (새로 추가 · 맨 위 · 아래 상자들과 같은 두 줄 모양 · 빨강)
              윗줄: 몇 건 + '급여 고치기 ›' · 아랫줄: 첫 사람 · 날짜 (외 n건) · 공고 시급(일급) → 최저 · 지급 전에 고쳐요
              0.25초 떠오름 · 누름 0.15초 · 움직임 줄이기면 멈춤 · 급여 계산 규칙·금액은 그대로 (알리기만) */}
          {w27 && w27Recs.length > 0 && w27Href && (
            <Link
              href={w27Href}
              className="block animate-rise rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-900 transition duration-150 [animation-duration:250ms] active:scale-[0.99] motion-reduce:animate-none motion-reduce:transition-none"
              data-pay-w27={w27Recs.length}
              data-pay-w27-kind={w27.kind}
            >
              <span className="flex items-center gap-2">
                <span aria-hidden className="shrink-0 leading-none">📅</span>
                <b className="min-w-0 flex-1 truncate">최저임금보다 낮은 근무 {w27Recs.length}건</b>
                <span className="shrink-0 font-bold whitespace-nowrap" data-pay-w27-go>
                  급여 고치기 ›
                </span>
              </span>
              <span className="mt-0.5 block text-xs break-keep text-pretty text-rose-800/90" data-pay-w27-top>
                {/* ✏️ 정기 개선 2027-01-02 18:35: '누가 · 언제' 한 줄 + '시급 → 최저 · 지급 전에 고쳐요' 한 줄로 나눔 (글은 그대로)
                    360px에서 '근무자 · 1/2 ·'처럼 윗줄 끝에 '·'만 달랑 남고 금액이 아랫줄로 꺾이던 것
                    예전: {nameOf(w27Recs[0].user_id)} · {md(w27Recs[0].work_date)}{w27Recs.length > 1 && ` (외 …건)`}{'\u00a0·'}{' '}<span className="whitespace-nowrap" data-pay-w27-wage> (한 덩어리로 이어 씀) */}
                <span className="block" data-pay-w27-who>
                  {nameOf(w27Recs[0].user_id)} · {md(w27Recs[0].work_date)}
                  {w27Recs.length > 1 && ` (외 ${w27Recs.length - 1}건)`}
                </span>
                <span className="whitespace-nowrap" data-pay-w27-wage>
                  {w27.kind === 'hourly' ? '시급' : '일급'} <b className="tabular-nums">{won(w27.now)}</b> → 최저 <b className="tabular-nums">{won(w27.min)}</b>
                </span>
                {'\u00a0·'} <span className="whitespace-nowrap">지급 전에 고쳐요</span>
              </span>
            </Link>
          )}
          {(missing.length > 0 || unconfirmed > 0 || otWaiting > 0) && (
            <div className="divide-y divide-amber-200/70 overflow-hidden rounded-xl bg-amber-50 text-sm text-amber-900" data-pay-warn>
              {otWaiting > 0 && otFirst && otHref && (
                <Link
                  href={otHref}
                  className="flex animate-rise items-center gap-3 px-4 py-2.5 transition-colors duration-150 [animation-duration:250ms] hover:bg-amber-100/60 active:bg-amber-100 motion-reduce:animate-none"
                  data-pay-todo="ot"
                >
                  <span className="min-w-0 flex-1">
                    <b className="block">연장 확인 전 {otWaiting}건</b>
                    <span className="block text-xs text-amber-800/90 break-keep" data-pay-todo-sub>
                      종료 시각까지만 계산돼 있어요 · {nameOf(otFirst.user_id)} {md(otFirst.work_date)}
                      {otList.length > 1 && ` 외 ${otList.length - 1}건`}
                      {otWait.length > 0 && otMine.length > 0 && ` · 근무자 확인 기다림 ${otWait.length}`}
                    </span>
                  </span>
                  <span className="shrink-0 font-bold whitespace-nowrap" data-pay-todo-go>
                    {otMine.length > 0 ? '확인 ›' : '다시 알리기 ›'}
                  </span>
                </Link>
              )}
              {missing.length > 0 && fixHref && (
                <Link
                  href={fixHref}
                  className="flex animate-rise items-center gap-3 px-4 py-2.5 transition-colors duration-150 [animation-delay:40ms] [animation-duration:250ms] hover:bg-amber-100/60 active:bg-amber-100 motion-reduce:animate-none"
                  data-pay-todo="missing"
                  data-fix-link
                >
                  <span className="min-w-0 flex-1">
                    <b className="block">퇴근 기록 없음 {missing.length}건</b>
                    <span className="block text-xs text-amber-800/90 break-keep" data-pay-todo-sub>
                      퇴근 기록이 없는 근무 {missing.length}건은 금액에서 빠져 있어요 · {nameOf(missing[0].user_id)} {md(missing[0].work_date)}
                    </span>
                  </span>
                  <span className="shrink-0 font-bold whitespace-nowrap" data-pay-todo-go>
                    고치기 ›
                  </span>
                </Link>
              )}
              {unconfirmed > 0 && (
                <div className="flex animate-rise flex-wrap items-center gap-x-3 gap-y-1.5 px-4 py-2.5 [animation-delay:80ms] [animation-duration:250ms] motion-reduce:animate-none" data-pay-todo="unconfirmed">
                  <span className="min-w-0 flex-1">
                    <b className="block whitespace-nowrap">확정 전 근무 {unconfirmed}건</b>
                    <span className="block text-xs text-amber-800/90">날짜를 누르면 그날 확정해요</span>
                  </span>
                  <span className="flex shrink-0 flex-wrap gap-1.5">
                    {unconfDays.slice(0, 3).map(([d, n]) => (
                      <Link
                        key={d}
                        href={`/admin/jobs/${job.id}?tab=att&date=${d}#confirm-day`}
                        className="inline-flex h-8 items-center gap-1 rounded-full bg-white px-3 text-xs font-bold text-amber-900 ring-1 ring-amber-200 transition duration-150 active:scale-95 motion-reduce:transition-none"
                        data-pay-unconf-day={d}
                      >
                        {md(d)} · {n}건 <span aria-hidden>›</span>
                      </Link>
                    ))}
                    {unconfDays.length > 3 && <span className="inline-flex h-8 items-center text-xs font-semibold text-amber-800">+{unconfDays.length - 3}일</span>}
                  </span>
                </div>
              )}
            </div>
          )}
          {/* ✏️ 정기 개선 2026-11-27 03:36: 시작보다 한참 일찍 찍힌 출근 → 그 기록 고치는 칸으로 바로 (고친 뒤 정산 탭으로 돌아옴)
              두 줄로 짧게: 몇 건 · 무슨 일인지 / 가장 이른 사람 · 얼마나 일찍 (나머지는 출퇴근 탭 '조기' 배지) */}
          {early.length > 0 && earlyHref && (
            <Link
              href={earlyHref}
              className="block animate-rise rounded-xl bg-sky-50 px-4 py-2.5 text-sm text-sky-900 transition [animation-duration:250ms] active:scale-[0.99]"
              data-pay-early={early.length}
            >
              {/* 윗줄: 몇 건 + 고치기 (짧게) · 아랫줄: 누가·언제·얼마나 + 급여에 들어감 (잘리지 않게 두 줄까지 넘어감) */}
              <span className="flex items-center gap-2">
                <Icon name="clock" className="shrink-0 text-sky-600" />
                <b className="min-w-0 flex-1 truncate">일찍 찍힌 출근 {early.length}건</b>
                <span className="shrink-0 font-bold whitespace-nowrap" data-pay-early-go={earlyBulk ? 'bulk' : 'one'}>
                  {earlyBulk ? '한 번에 고치기 ›' : '고치기 ›'}
                </span>
              </span>
              <span className="mt-0.5 block text-xs break-keep text-pretty text-sky-800/90" data-pay-early-top>
                {users.get(early[0].a.user_id)?.name ?? '근무자'}
                {/* ✏️ 정기 개선 2026-11-27 11:36: 한 번에 고칠 때는 '○○ 외 n명 · … 최대 3시간 일찍' */}
                {earlyBulk && ` 외 ${early.length - 1}명`} · {fmtDate(early[0].a.work_date)} 시작 {early[0].start}보다 {earlyBulk ? '최대 ' : ''}
                {minutesText(early[0].min)} 일찍 · <span className="whitespace-nowrap">급여에 그대로 들어가요</span>
              </span>
            </Link>
          )}
          {/* ✏️ 정기 개선 2026-12-16 10:35: 현장에서 먼 곳에서 누른 출퇴근 → 그 사람 기록 칸으로 바로 (새로 추가 · 위 '일찍 찍힌 출근'과 같은 두 줄 모양)
              윗줄: 몇 건 + 확인 · 아랫줄: 가장 먼 사람 · 날짜 · 출근/퇴근 · 약 몇 km (외 n건) · 무엇을 보면 되는지 */}
          {farRecs.length > 0 && farHref && (
            <Link
              href={farHref}
              className="block animate-rise rounded-xl bg-rose-50 px-4 py-2.5 text-sm text-rose-900 transition [animation-delay:40ms] [animation-duration:250ms] active:scale-[0.99] motion-reduce:animate-none motion-reduce:transition-none"
              data-pay-far={farRecs.length}
            >
              <span className="flex items-center gap-2">
                <Icon name="pin" className="shrink-0 text-rose-600" />
                <b className="min-w-0 flex-1 truncate">먼 곳에서 누른 출퇴근 {farRecs.length}건</b>
                <span className="shrink-0 font-bold whitespace-nowrap" data-pay-far-go>
                  확인 ›
                </span>
              </span>
              <span className="mt-0.5 block text-xs break-keep text-pretty text-rose-800/90" data-pay-far-top={farRecs[0].side}>
                {nameOf(farRecs[0].a.user_id)} · {md(farRecs[0].a.work_date)} {farRecs[0].side === 'out' ? '퇴근' : '출근'}{' '}
                <b className="tabular-nums">약 {distText(farRecs[0].m)}</b>
                {farRecs.length > 1 && ` (외 ${farRecs.length - 1}건)`} · <span className="whitespace-nowrap">시간이 맞는지 보고 지급해요</span>
              </span>
            </Link>
          )}
          {/* ✏️ 정기 개선 2026-12-20 08:35: 예정보다 1시간 넘게 일찍 끝난 근무 → 그 사람 기록 칸으로 바로 (새로 추가 · 위 두 상자와 같은 두 줄 모양)
              윗줄: 몇 건 + 확인 · 아랫줄: 가장 많이 일찍 끝난 사람 · 날짜 · 종료 몇 시보다 얼마나 일찍 (외 n건) · 일한 만큼만 들어감
              맨 아래 얇은 막대: 그 사람 예정 시간 중 한 만큼 (자라는 0.25s · 움직임 줄이기면 멈춤) */}
          {short.length > 0 && shortHref && (
            <Link
              href={shortHref}
              className="block animate-rise rounded-xl bg-indigo-50 px-4 py-2.5 text-sm text-indigo-900 transition [animation-delay:80ms] [animation-duration:250ms] active:scale-[0.99] motion-reduce:animate-none motion-reduce:transition-none"
              data-pay-short={short.length}
            >
              <span className="flex items-center gap-2">
                <Icon name="clock" className="shrink-0 text-indigo-600" />
                <b className="min-w-0 flex-1 truncate">일찍 끝난 근무 {short.length}건</b>
                <span className="shrink-0 font-bold whitespace-nowrap" data-pay-short-go>
                  확인 ›
                </span>
              </span>
              <span className="mt-0.5 block text-xs break-keep text-pretty text-indigo-800/90" data-pay-short-top={short[0].min}>
                {nameOf(short[0].a.user_id)} · {md(short[0].a.work_date)} 종료 {short[0].end}보다 <b className="tabular-nums">{minutesText(short[0].min)}</b> 일찍
                {short.length > 1 && ` (외 ${short.length - 1}건)`} · <span className="whitespace-nowrap">일한 만큼만 들어가요</span>
              </span>
              <span className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-indigo-100" aria-hidden data-pay-short-bar={short[0].pct}>
                <span className="block h-full origin-left animate-[grow_0.25s_ease-out_both] rounded-full bg-indigo-400 motion-reduce:animate-none" style={{ width: `${short[0].pct}%` }} />
              </span>
            </Link>
          )}
          {/* ✏️ 사용자 요청 2026-12-21 (급여 수정 1): 기록보다 짧게 계산된 근무 → 그날 그 사람 연장 칸(#ot-사람)으로 (새로 추가 · 위 상자들과 같은 두 줄 모양)
              윗줄: 몇 건 + 보기 · 아랫줄: 차이가 가장 큰 사람 · 날짜 · 종료 몇 시 · 계산은 몇 시까지 · 이유 (외 n건)
              맨 아래 얇은 막대: 계약 종료 뒤 기록 중 계산에 들어간 몫 (자라는 0.25s · 움직임 줄이기면 멈춤) */}
          {capped.length > 0 && cappedHref && (
            <Link
              href={cappedHref}
              className="block animate-rise rounded-xl bg-brand-50 px-4 py-2.5 text-sm text-ink transition [animation-delay:120ms] [animation-duration:250ms] active:scale-[0.99] motion-reduce:animate-none motion-reduce:transition-none"
              data-pay-capped={capped.length}
            >
              <span className="flex items-center gap-2">
                <Icon name="clock" className="shrink-0 text-brand-600" />
                <b className="min-w-0 flex-1 truncate">기록보다 짧게 계산된 근무 {capped.length}건</b>
                <span className="shrink-0 font-bold whitespace-nowrap text-brand-700" data-pay-capped-go>
                  보기 ›
                </span>
              </span>
              <span className="mt-0.5 block text-xs break-keep text-pretty text-sub" data-pay-capped-top={capped[0].gap}>
                {nameOf(capped[0].a.user_id)} · {md(capped[0].a.work_date)} 종료 {capped[0].end} ·{' '}
                <b className="tabular-nums text-ink">계산은 {capped[0].cap}까지</b> · <span className="whitespace-nowrap">{capped[0].why}</span>
                {/* ✏️ 사용자 요청 2026-12-21 (급여 수정 1 · 다시 인정): 늘린 연장 확인 기다림 (amber · 새로 추가 · main과 합치면서 옮겨진 상자에 그대로 넣음) */}
                {capped[0].wait && <> · <span className="whitespace-nowrap font-medium text-amber-700" data-pay-capped-wait>{capped[0].wait}</span></>}
                {capped.length > 1 && ` (외 ${capped.length - 1}건)`}
              </span>
              <span className="mt-1.5 flex h-1.5 overflow-hidden rounded-full bg-brand-100" aria-hidden data-pay-capped-bar={capped[0].pct}>
                <span className="block h-full origin-left animate-[grow_0.25s_ease-out_both] rounded-full bg-brand-500 motion-reduce:animate-none" style={{ width: `${capped[0].pct}%` }} />
              </span>
            </Link>
          )}
          {/* ✏️ 정기 개선 2026-12-22 00:35: 예정보다 1시간 넘게 늦게 누른 근무 시작 → 그 사람 기록 칸으로 바로 (새로 추가 · 위 상자들과 같은 두 줄 모양 · 주황)
              윗줄: 몇 건 + 확인 · 아랫줄: 가장 늦은 사람 · 날짜 · 시작 몇 시보다 얼마나 늦게(누른 시각) (외 n건) · 시작 뒤만 들어감
              맨 아래 얇은 막대: 예정 시간 중 시작을 누른 뒤 몫 — 오른쪽에 붙어 왼쪽으로 차오름 (0.25s · 움직임 줄이기면 멈춤) */}
          {late.length > 0 && lateHref && (
            <Link
              href={lateHref}
              className="block animate-rise rounded-xl bg-orange-50 px-4 py-2.5 text-sm text-orange-900 transition [animation-delay:160ms] [animation-duration:250ms] active:scale-[0.99] motion-reduce:animate-none motion-reduce:transition-none"
              data-pay-late={late.length}
            >
              <span className="flex items-center gap-2">
                <Icon name="clock" className="shrink-0 text-orange-600" />
                <b className="min-w-0 flex-1 truncate">늦게 시작한 근무 {late.length}건</b>
                <span className="shrink-0 font-bold whitespace-nowrap" data-pay-late-go>
                  확인 ›
                </span>
              </span>
              <span className="mt-0.5 block text-xs break-keep text-pretty text-orange-800/90" data-pay-late-top={late[0].min}>
                {nameOf(late[0].a.user_id)} · {md(late[0].a.work_date)} 시작 {late[0].start}보다 <b className="tabular-nums">{minutesText(late[0].min)}</b> 늦게({late[0].at})
                {/* ✏️ 정기 개선 2026-12-31 18:35: '·'를 앞 글자에 붙임(줄 바뀜 없는 빈칸) — 360px에서 둘째 줄이 '· 시작 뒤만…'처럼 점으로 시작하지 않게 · 글자 그대로
                    예전: {late.length > 1 && ` (외 ${late.length - 1}건)`} · <span className="whitespace-nowrap">시작 뒤만 들어가요</span> */}
                {late.length > 1 && ` (외 ${late.length - 1}건)`}
                {'\u00a0·'} <span className="whitespace-nowrap">시작 뒤만 들어가요</span>
              </span>
              <span className="mt-1.5 flex h-1.5 justify-end overflow-hidden rounded-full bg-orange-100" aria-hidden data-pay-late-bar={late[0].pct}>
                <span className="block h-full origin-right animate-[grow_0.25s_ease-out_both] rounded-full bg-orange-400 motion-reduce:animate-none" style={{ width: `${late[0].pct}%` }} />
              </span>
            </Link>
          )}
          {/* ✏️ 정기 개선 2026-12-31 10:35: 공휴일에 일했는데 추가지급이 비어 있는 근무 → 그 사람 기록 칸으로 바로 (새로 추가 · 위 상자들과 같은 두 줄 모양 · 주황)
              5인 이상 회사만 · 윗줄: 몇 건 + 확인 · 아랫줄: 첫 사람 · 날짜 공휴일 이름 (외 n건) · ≈ 가산 어림(시급 공고만) · 앱이 더하지 않아요
              기록 칸의 '≈ n원 · 추가지급에 넣기'(출퇴근 탭)로 이어짐 · 0.25s 떠오름 · 움직임 줄이기면 멈춤 · 급여 계산 규칙은 그대로 */}
          {holi.length > 0 && holiHref && (
            <Link
              href={holiHref}
              className="block animate-rise rounded-xl bg-amber-50 px-4 py-2.5 text-sm text-amber-900 transition [animation-delay:200ms] [animation-duration:250ms] active:scale-[0.99] motion-reduce:animate-none motion-reduce:transition-none"
              data-pay-holiday={holi.length}
            >
              <span className="flex items-center gap-2">
                <span aria-hidden className="shrink-0 leading-none">🎌</span>
                <b className="min-w-0 flex-1 truncate">공휴일 근무 {holi.length}건 · 가산 안 넣음</b>
                <span className="shrink-0 font-bold whitespace-nowrap" data-pay-holiday-go>
                  확인 ›
                </span>
              </span>
              <span className="mt-0.5 block text-xs break-keep text-pretty text-amber-800/90" data-pay-holiday-top={holiWon}>
                {nameOf(holi[0].a.user_id)} · {md(holi[0].a.work_date)} {holi[0].name}
                {holi.length > 1 && ` (외 ${holi.length - 1}건)`}
                {/* ✏️ 정기 개선 2026-12-31 18:35: '·'를 앞 글자에 붙임(줄 바뀜 없는 빈칸) — 줄 앞머리가 '·'로 시작하지 않게 · 글자 그대로
                    예전: {' '}· <b …>≈ …</b> … {' '}· <span …>앱이 휴일 가산을 더하지 않아요</span> */}
                {holiWon > 0 && (
                  <>
                    {'\u00a0·'} <b className="tabular-nums whitespace-nowrap">≈ {won(holiWon)}</b>
                  </>
                )}
                {'\u00a0·'} <span className="whitespace-nowrap">앱이 휴일 가산을 더하지 않아요</span>
              </span>
            </Link>
          )}
        </SitTile>
        <SitTile name="pay-sit" id="account" i={1} icon="card" label="계좌 없음" n={noAccount.length} top={noAccount.map((r) => r.user?.name ?? '알 수 없음').join(', ')} tone={noAccUnpaid ? 'rose' : 'calm'} open={payOpen === 'account'} empty={noAccount.length ? null : '✓ 빠진 계좌 없음'} data="pay">
          {noAccount.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
              {/* 휴대폰: 이름은 한 줄 전체로 (버튼 옆에 세로로 좁게 꺾이지 않게) · 많으면 두 줄까지 */}
              <p className="line-clamp-2 min-w-0 basis-full sm:flex-1 sm:basis-auto" data-no-account>
                계좌 미등록 <b>{noAccount.length}명</b> · {noAccount.map((r) => r.user?.name ?? '알 수 없음').join(', ')}
              </p>
              {/* ✏️ 정기 개선 2026-12-31 14:35: ack 추가 — 누르면 '문자 앱을 열었어요 · 받는 사람 n명' 안내 (예전: ack 없음) */}
              <GroupContact
                ack
                copy={false}
                className="chip-primary"
                phones={noAccount.map((r) => r.user?.phone)}
                label={`${noAccount.length}명에게 계좌 등록 요청`}
                body={`${smsHead(company, job.title)} 급여를 보내 드리려면 계좌가 필요해요. 앱의 내 정보에서 급여 계좌를 등록해 주세요.\n${origin}/me/profile`}
              />
              {/* 앱 문의함 + 휴대폰 알림 (누르면 바로 등록 화면으로) · 마지막으로 보낸 때를 옆에 */}
              <form action={nudgeWorkers.bind(null, job.id, 'account', null)}>
                <ConfirmSubmit className="chip" confirmText={accountAgo ? accountAgo.confirm(noAccount.length) : `${noAccount.length}명에게 보낼까요?`}>
                  앱 알림
                </ConfirmSubmit>
              </form>
              {accountAgo && (
                <span className={`text-xs ${accountAgo.recent ? 'font-semibold text-amber-700' : 'text-rose-600/80'} ${accountAgo.when === '방금' ? 'inline-block animate-pop' : ''}`} data-last-nudge={accountAgo.recent ? 'recent' : 'old'}>
                  {accountAgo.when} 보냄
                </span>
              )}
            </div>
          )}
        </SitTile>
        <SitTile name="pay-sit" id="notice" i={2} icon="megaphone" label="예정일 알리기" top={noticeTop} tone={noticeTone} open={payOpen === 'notice'} empty={canNotice ? null : payable.length && !unpaid.length ? '✓ 모두 지급했어요' : '✓ 알릴 사람 없음'} data="pay">
          {/* 정산 예정일 알리기: 일한 근무자 모두에게 앱 알림 + 문의함, 근무자 '지난 근무'에 그 날짜가 보임 */}
          {userIds.length > 0 && unpaid.length > 0 && (
            <form action={announcePayday.bind(null, job.id)} className="card space-y-3" data-payday>
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <h3 className="font-bold">💰 정산 예정일 알리기</h3>
                  <p className="text-xs text-sub" data-payday-last>
                    {lastPayday?.label ? `${lastPayday.at}에 '${lastPayday.label}'로 알렸어요` : `일한 근무자 ${userIds.length}명에게 언제 들어오는지 알려요`}
                  </p>
                </div>
                {job.pay_day && <span className="badge shrink-0 bg-bg text-sub">지급일 {job.pay_day}</span>}
              </div>
              {/* 알린 정산일이 오늘이거나 지났는데 아직 지급 전인 사람이 있으면 (약속을 놓치지 않게 · 대시보드 할 일과 같은 말) */}
              {promised && promised <= todayKst && (
                <p className={`flex items-center gap-2 rounded-xl px-3 py-2 text-[13px] font-bold ${promised < todayKst ? 'bg-rose-50 text-rose-600' : 'bg-amber-50 text-amber-800'}`} data-payday-due={promised < todayKst ? 'over' : 'today'}>
                  <span className="relative flex size-2 shrink-0">
                    <span className="absolute inline-flex size-full animate-ping rounded-full bg-current opacity-60" />
                    <span className="relative inline-flex size-2 rounded-full bg-current" />
                  </span>
                  <span className="min-w-0 truncate">
                    {promised < todayKst ? `정산일 ${fmtDate(promised)} 지남` : '오늘이 정산일이에요'} · {unpaid.length}명 지급 전
                  </span>
                </p>
              )}
              <div className="flex gap-2">
                <input type="date" name="payday" required defaultValue={guess?.date ?? ''} min={job.end_date} className="input min-w-0 flex-1" aria-label="정산 예정일" />
                <SubmitButton className="btn-primary shrink-0" pendingText="알리는 중…" track="정산 예정일 알리기">
                  {userIds.length}명에게 알리기
                </SubmitButton>
              </div>
              <input name="memo" maxLength={80} className="input" placeholder="덧붙일 말 (선택) · 예: 오후 중 순서대로 입금돼요" aria-label="덧붙일 말" />
              {/* 날짜 뒤 조사는 요일에 따라 을/를이 달라져서 '에 맞춰'로 (정기 개선 2026-11-21 07:35) */}
              {guess && <p className="hint">지급일 ‘{job.pay_day}’ 기준으로 {fmtDate(guess.date)}에 맞춰 두었어요{guess.until ? ' (이날까지)' : ''}.</p>}
            </form>
          )}
        </SitTile>
        <SitTile name="pay-sit" id="tools" i={3} icon="file" label="지급 · 파일" n={unpaid.length} top={unpaid.length ? `남은 지급 ${won(leftWon)}` : '급여 설정 · 엑셀 · 인쇄'} open={payOpen === 'tools'} data="pay">
          <div className="flex flex-wrap gap-2">
            {unpaid.length > 0 && (
              <form action={setAllPaid.bind(null, job.id)}>
                <ConfirmSubmit
                  className="btn-soft btn-sm"
                  confirmText={
                    // 연장 확인·퇴근 기록·계좌가 덜 정리됐으면 한 번 더 알려 줌 (금액이 빠졌거나 입금을 못 했을 수 있어서)
                    // ✏️ 2026-11-27 03:36: 시작보다 한참 일찍 찍힌 출근(그대로 급여에 들어감)도 함께
                    // ✏️ 2026-12-16 10:35: 먼 곳에서 누른 출퇴근(farRecs)도 함께 (예전: … || early.length > 0 || 계좌 없음)
                    // ✏️ 정기 개선 2027-01-01 14:35: 최저임금보다 낮게 계산되는 근무가 있으면 그것도 알려 줌 (새로 추가 · 예전 두 문구는 그대로)
                    //   예전 '정리 안 된 근무·계좌' 문구가 먼저 (계좌 없으면 입금을 못 해서) · 그게 없을 때만 '최저임금 미달 n건' · 최저임금 상자는 '지급 전 확인' 맨 위에 늘 보임
                    otWaiting || incomplete || early.length > 0 || farRecs.length > 0 || unpaid.some((r) => !r.user?.bank_account_enc)
                      ? `정리 안 된 근무·계좌가 있어요 · ${unpaid.length}명 지급 완료?`
                      : w27Recs.length > 0
                      ? `최저임금 미달 ${w27Recs.length}건 · ${unpaid.length}명 지급 완료?`
                      : `${unpaid.length}명 지급 완료로 바꾸고 알릴까요?`
                  }
                >
                  미지급 {unpaid.length}명 모두 지급 완료
                </ConfirmSubmit>
              </form>
            )}
            {unpaid.length > 0 && <TransferCopy jobId={job.id} locked={!filesOpen} />}
            {/* 급여 설정 · 정산표 엑셀 · 명세서 인쇄 (같은 크기 칸 한 줄 · 안 끝난 근무가 있으면 엑셀은 한 번 멈춤) */}
            <PayTools
              settingsHref={`/admin/jobs/${job.id}/edit`}
              csvHref={`/admin/export/settlement?job=${job.id}`}
              printHref={rows.length > 0 ? `/print/payslip/${job.id}` : null}
              incomplete={incomplete}
              locked={!filesOpen}
            />
            {/* 정산표·이체 목록 잠금을 푼 동안: 남은 시간 한 줄 (정기 개선 2026-11-26 01:35) */}
            {filesOpen && filesLeft > 0 && <RosterOpenBar seconds={filesLeft} label="파일 열림" lockable={false} />}
          </div>
          {/* 대금 시트(연결된 뒤에만): 행사가 끝났거나 이미 장부와 맞춘 사람이 있을 때 한 줄 (지금 연동 버튼) */}
          {ledger?.configured && payable.length > 0 && (job.end_date < todayKst || ledger.exported.size > 0 || ledger.paid.size > 0) && (
            <LedgerPanel
              status={ledger}
              from={`/admin/jobs/${job.id}?tab=pay`}
              counts={{ total: payable.length, exported: payable.filter((r) => ledger.exported.has(r.uid)).length, paid: payable.filter((r) => ledger.paid.has(r.uid)).length }}
            />
          )}
        </SitTile>
      </div>
      {live > 0 && (
        <p className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800" data-live-note>
          오늘 근무 중 {live}명은 퇴근하면 금액에 들어가요.
        </p>
      )}
      {rows.length === 0 ? (
        <Empty icon="💰" title="아직 근무 기록이 없어요">
          <span className="block">근무를 마치면 여기서 급여를 확인해요</span>
          <Link href={`/admin/jobs/${job.id}?tab=att`} className="mt-1 inline-block font-semibold text-brand-600" data-empty-next="att">
            출퇴근 보기 →
          </Link>
        </Empty>
      ) : (
        <>
        {/* 휴대폰: 열이 많아 옆으로 밀어야 함 → 이름 칸은 고정, 밀 수 있다는 안내 (표가 넘칠 때만 · 한 번 밀면 접힘 — 정기 개선 2026-11-22 02:35) */}
        <SwipeHint className="sm:hidden">이름은 그대로 두고 옆으로 밀면 공제·계좌·지급이 보여요</SwipeHint>
        <div className="card overflow-hidden p-0">
        <div className="fade-r overflow-x-auto" data-pay-table>
          <table className="table table-pin text-[13px]">
            <thead>
              <tr>
                <th className="whitespace-nowrap">
                  {/* 미지급이 둘 이상이면 골라서 한 번에 지급 완료 (나눠서 보낼 때) */}
                  {unpaid.length > 1 && (
                    <span className="mr-1 inline-block align-middle">
                      <PickAll form={PAY_FORM} />
                    </span>
                  )}
                  이름
                </th>
                <th>일수</th>
                <th>인정시간</th>
                <th className="text-right">지급총액</th>
                <th className="text-right">소득세</th>
                <th className="text-right">지방세</th>
                <th className="text-right">고용보험</th>
                <th className="text-right">기타공제</th>
                <th className="text-right">실지급액</th>
                <th>계좌</th>
                <th>지급</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => (
                <tr key={r.uid} className="[&:has(:checked)>td]:bg-brand-50" data-pay-row>
                  <td className="font-semibold whitespace-nowrap">
                    {unpaid.length > 1 && r.done > 0 && !r.paid && (
                      <label className="mr-1 inline-grid size-8 cursor-pointer place-items-center rounded-lg align-middle active:bg-bg" aria-label={`${r.user?.name ?? ''} 고르기`}>
                        <input
                          type="checkbox"
                          name="pay"
                          value={r.uid}
                          form={PAY_FORM}
                          data-warn={r.user?.bank_account_enc ? undefined : '계좌 없음'}
                          className="size-[18px] accent-brand-600"
                        />
                      </label>
                    )}
                    <Link href={`/admin/workers/${r.uid}`}>{r.user?.name}</Link>
                    {liveIds.has(r.uid) && (
                      <span className="mt-0.5 flex w-fit animate-pop items-center gap-1 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none" data-pay-live>
                        <span aria-hidden className="size-1.5 rounded-full bg-emerald-500" /> 근무 중 · 퇴근하면 계산
                      </span>
                    )}
                    {/* ✏️ 정기 개선 2026-12-04 19:36: 지급 전인데 최근 14일 안에 계좌를 넣거나 바꿈 → '새 계좌 M/D' (누르면 계좌 칸으로 · 예전 계좌로 보내는 실수 막기) */}
                    {!r.paid && r.user?.bank_account_enc && newAccountDate(r.user.bank_changed_at) && <AccountPeek date={newAccountDate(r.user.bank_changed_at)!} auto={!!peekUser && peekUser === r.uid} />}
                    {/* 급여가 늦었다고 물어본 사람 (지급 전일 때만) → 그 대화로 · 지급 완료하면 사라짐 */}
                    {payAsked.has(r.uid) && !r.paid && (
                      <Link href={`/admin/chat/${r.uid}`} className="mt-0.5 flex w-fit animate-pop items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-[11px] font-bold text-rose-600" data-pay-asked>
                        💬 급여 문의
                      </Link>
                    )}
                    {/* ✏️ 정기 개선 2026-12-28 04:35 (새로 추가): 지급 완료 뒤 근무자가 '✓ 받았어요'를 누름 → '✓ 받았대요' (언제 알렸는지는 칩에 손을 대면) · 0.25초 톡 (움직임 줄이기면 없음) · 칸 너비는 그대로 */}
                    {r.paid && paidAcked.has(r.uid) && (
                      <span
                        className="mt-0.5 flex w-fit animate-pop items-center gap-0.5 rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold whitespace-nowrap text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none"
                        title={`근무자가 ${kstDateTime(paidAcked.get(r.uid)!)}에 '급여 잘 받았어요'라고 알렸어요`}
                        data-pay-acked
                      >
                        ✓ 받았대요
                      </span>
                    )}
                    {/* 대금 시트: 장부에 올라간 사람 · 장부에서 입금확인해 지급 완료가 된 사람 */}
                    {ledger && (ledger.exported.has(r.uid) || (r.paid && ledger.paid.has(r.uid))) && (
                      <span className="mt-0.5 flex w-fit gap-1 text-[11px] font-bold" data-ledger-row>
                        {ledger.exported.has(r.uid) && <span className="rounded-md bg-sky-50 px-1.5 py-0.5 text-sky-800" data-ledger-tag="export">🤖 장부</span>}
                        {r.paid && ledger.paid.has(r.uid) && <span className="rounded-md bg-emerald-50 px-1.5 py-0.5 text-emerald-700" data-ledger-tag="paid">📒 입금확인</span>}
                      </span>
                    )}
                    {/* 지난 정산도 출근·퇴근 시각·휴게·추가 지급·공제를 고칠 수 있게: 그날 기록 수정 칸으로 (저장하면 정산 탭으로 돌아옴) */}
                    <span className="mt-0.5 flex flex-wrap gap-x-2 text-xs font-semibold" data-pay-edit>
                      {(() => {
                        const days = [...new Set(atts.filter((a) => a.user_id === r.uid).map((a) => a.work_date))].sort()
                        return days.map((d) => (
                          <Link key={d} href={`/admin/jobs/${job.id}?tab=att&date=${d}&fix=${r.uid}&from=pay#att-${r.uid}`} className="inline-flex items-center gap-0.5 text-brand-600 transition active:scale-95">
                            <Icon name="pen" /> {days.length > 1 ? fmtDate(d) : '시간 수정'}
                          </Link>
                        ))
                      })()}
                    </span>
                  </td>
                  <td className={z(r.s.days)}>{r.s.days}</td>
                  <td className={`whitespace-nowrap ${z(r.s.paidMin)}`}>
                    {minutesText(r.s.paidMin)}
                    {r.cut > 0 && (
                      <span className="block text-[11px] font-semibold text-mute" data-round-cut title={`근무시간 ${job.round_unit}분 단위 절사`}>
                        −{minutesText(r.cut)} 절사
                      </span>
                    )}
                  </td>
                  <td className={`text-right ${z(r.s.gross)}`}>
                    {won(r.s.gross)}
                    {r.s.weeklyPay > 0 && (
                      <span className="block text-[11px] font-semibold whitespace-nowrap text-emerald-700" data-weekly-pay>
                        주휴 +{won(r.s.weeklyPay)}
                      </span>
                    )}
                  </td>
                  <td className={`text-right ${z(r.s.incomeTax)}`}>{won(r.s.incomeTax)}</td>
                  <td className={`text-right ${z(r.s.localTax)}`}>{won(r.s.localTax)}</td>
                  <td className={`text-right ${z(r.s.insurance)}`}>{won(r.s.insurance)}</td>
                  <td className={`text-right ${z(r.s.deduction)}`}>{won(r.s.deduction)}</td>
                  <td className={`text-right font-bold ${z(r.s.net)}`}>{won(r.s.net)}</td>
                  <td className="text-xs whitespace-nowrap text-sub">
                    {r.user?.bank_account_enc ? (
                      // ✏️ 정기 개선 2026-12-04 19:36: 칸 안 글자를 span으로 감쌈 ('새 계좌' 칩을 누르면 여기로 밀려 와 잠깐 노랗게 · 지급 전 새 계좌는 글자도 노란 갈색)
                      //   예전: 글자만 그대로 (`은행 ****1234`)
                      <span
                        data-pay-acc
                        className={`-mx-1 rounded-md px-1 py-0.5 ${!r.paid && newAccountDate(r.user.bank_changed_at) ? 'font-semibold text-amber-800' : ''}`}
                      >
                        {`${r.user.bank_name ?? ''} ${maskAccount(decrypt(r.user.bank_account_enc))}`}
                      </span>
                    ) : (
                      <span className="text-rose-500">미등록</span>
                    )}
                    {/* ✏️ 정기 개선 2026-12-12 01:35: 계좌번호 모양과 고른 은행이 엇갈려 보이면 계좌 아래 줄에 '⚠ 은행 확인' (보내기 전에 되묻게 · 번호는 가린 그대로 · 계좌 칸 폭은 그대로) · 예전: 없음 */}
                    {r.user?.bank_account_enc && <BankCheck account={decrypt(r.user.bank_account_enc)} bank={r.user.bank_name} className="mt-0.5 block w-fit" />}
                  </td>
                  <td>
                    <form action={setPaid.bind(null, job.id, r.uid, !r.paid)}>
                      {!r.paid && !r.user?.bank_account_enc ? (
                        // 계좌가 없는데 지급 완료로 바꾸려 하면 한 번 더 확인
                        <ConfirmSubmit className="badge bg-gray-100 text-sub" confirmText="계좌 없음 · 지급완료?">
                          미지급
                        </ConfirmSubmit>
                      ) : (
                        <SubmitButton className={r.paid ? 'badge bg-emerald-50 text-emerald-700' : 'badge bg-gray-100 text-sub'} pendingText="…">
                          {r.paid ? '지급완료' : '미지급'}
                        </SubmitButton>
                      )}
                    </form>
                    {/* ✏️ 정기 개선 2026-12-28 02:35: 출석 체크 탭 '🔒 지급 완료 · 정산 탭 ›'에서 온 사람만 —
                        지급 완료면 '↑ 눌러서 미지급으로' (그 줄·칸으로 데려감 + 버튼 테두리 한 번) / 미지급으로 바꿨으면 '기록 고치러 가기 ›' (그날 그 사람 기록 칸 · 저장하면 정산 탭으로)
                        다른 사람 줄·평소 정산 탭은 예전 그대로 */}
                    {unpay?.uid === r.uid &&
                      (r.paid ? (
                        <PayLand />
                      ) : unpayDay && !unpayDay.paid ? (
                        <Link
                          href={`/admin/jobs/${job.id}?tab=att&date=${unpay.date}&fix=${r.uid}&from=pay#att-${r.uid}`}
                          className="mt-1 flex w-fit animate-pop items-center gap-0.5 whitespace-nowrap rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none"
                          data-pay-unpaid-back
                        >
                          기록 고치러 가기 ›
                        </Link>
                      ) : null)}
                    {/* ✏️ 정기 개선 2026-12-28 03:35 (새로 추가): 문의 대화 '지급 전 n일 · 정산 ›'에서 온 사람만 (위 '미지급으로' 안내를 보는 중이면 그쪽만) —
                        미지급이면 '↑ 눌러서 지급 완료로' (그 줄·칸으로 데려감 + 버튼 테두리 한 번) / 지급 완료로 바꿨으면 '✓ 대화로 돌아가기 ›' (답장 칸에 '급여는 지급했어요' 제안이 떠 있음)
                        다른 사람 줄·평소 정산 탭은 예전 그대로 */}
                    {pay === r.uid &&
                      unpay?.uid !== r.uid &&
                      (r.paid ? (
                        <Link
                          href={`/admin/chat/${r.uid}`}
                          className="mt-1 flex w-fit animate-pop items-center gap-0.5 whitespace-nowrap rounded-md bg-emerald-50 px-1.5 py-0.5 text-[11px] font-bold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none"
                          data-pay-chat-back
                        >
                          ✓ 대화로 돌아가기 ›
                        </Link>
                      ) : (
                        <PayLand to="paid" />
                      ))}
                  </td>
                  <td className="whitespace-nowrap">
                    <Link href={`/print/payslip/${job.id}/${r.uid}`} className="text-xs font-semibold text-brand-600">
                      명세서
                    </Link>
                    <Link href={`/print/cert/${job.id}/${r.uid}`} className="ml-2 text-xs font-semibold text-sub">
                      확인서
                    </Link>
                  </td>
                </tr>
              ))}
              <tr className="bg-bg font-bold">
                <td className="whitespace-nowrap">합계 {rows.length}명</td>
                <td className={z(sum('days'))}>{sum('days')}</td>
                <td className={`whitespace-nowrap ${z(sum('paidMin'))}`}>{minutesText(sum('paidMin'))}</td>
                <td className={`text-right ${z(sum('gross'))}`}>{won(sum('gross'))}</td>
                <td className={`text-right ${z(sum('incomeTax'))}`}>{won(sum('incomeTax'))}</td>
                <td className={`text-right ${z(sum('localTax'))}`}>{won(sum('localTax'))}</td>
                <td className={`text-right ${z(sum('insurance'))}`}>{won(sum('insurance'))}</td>
                <td className={`text-right ${z(sum('deduction'))}`}>{won(sum('deduction'))}</td>
                <td className={`text-right ${z(sum('net'))}`}>{won(sum('net'))}</td>
                <td colSpan={3} />
              </tr>
            </tbody>
          </table>
        </div>
        </div>
        {/* 고른 사람만 한 번에 지급 완료 + 급여 알림 (계좌 없는 사람이 섞이면 한 번 더) */}
        {unpaid.length > 1 && (
          <PickBar formId={PAY_FORM} action={setPaidSelected.bind(null, job.id)} label="선택 {n}명 지급 완료" confirm="{n}명 지급 완료 · 알릴까요?" short="지급 완료" />
        )}
        </>
      )}
      {/* 행사 비용 합계: 알바 인건비(세전 지급총액) + 외주 대금 — 외주가 없으면 한 줄로 */}
      {(() => {
        const labor = sum('gross')
        const vendorSum = vpays.reduce((t, p) => t + p.amount, 0)
        const vendorUnpaid = vpays.filter((p) => !p.paid_at).reduce((t, p) => t + p.amount, 0)
        const today = kstDate()
        if (!vpays.length)
          return (
            <section className="card flex items-center gap-3 px-4 py-3" data-cost-compact>
              <span className="min-w-0 flex-1">
                <span className="block text-xs text-mute">행사 비용 · 외주 없음</span>
                {/* ✏️ 정기 개선 2026-11-30 17:36: 아직 0원이면 흐리게 (값은 그대로 · 예전: 0원도 진한 검정) */}
                <b className={`block truncate text-lg tabular-nums ${labor === 0 ? 'text-mute' : ''}`} data-cost-zero={labor === 0 ? '' : undefined}>
                  {won(labor)}
                </b>
              </span>
              <Link href={`/admin/vendors?tab=quotes&job=${job.id}`} className="chip h-8 shrink-0 px-3 text-xs">
                외주 추가
              </Link>
            </section>
          )
        return (
          <section className="card space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="flex items-center gap-1.5 font-bold">
                <Icon name="receipt" className="text-sub" /> 행사 비용 합계
              </h3>
              <div className="flex flex-wrap gap-1.5">
                <Link href={`/admin/vendors?tab=quotes&job=${job.id}`} className="chip h-8 px-3 text-xs">
                  외주 견적 요청
                </Link>
                <Link href={`/admin/vendors?tab=pay&job=${job.id}`} className="chip h-8 px-3 text-xs">
                  외주 대금 등록
                </Link>
              </div>
            </div>
            {/* 금액은 한 줄에 하나씩 (휴대폰 세 칸이면 큰 금액이 숫자 중간에서 꺾임) */}
            <dl className="divide-y divide-line rounded-xl bg-bg px-4 text-sm">
              {(
                [
                  ['알바 인건비', labor, 'font-semibold text-ink'],
                  ['외주 비용', vendorSum, 'font-semibold text-ink'],
                  ['합계', labor + vendorSum, 'text-base font-extrabold text-brand-700'],
                ] as const
              ).map(([k, v, tone]) => (
                <div key={k} className="flex items-center justify-between gap-3 py-2.5">
                  <dt className="text-sub">{k}</dt>
                  <dd className={`whitespace-nowrap tabular-nums ${tone}`}>{won(v)}</dd>
                </div>
              ))}
            </dl>
            <ul className="divide-y divide-line text-sm">
              {vpays.map((p) => {
                const st = payState(p, today)
                return (
                  <li key={p.id} className="flex items-center justify-between gap-2 py-2">
                    <span className="min-w-0 truncate">
                      <Link href={`/admin/vendors/${p.vendor_id}`} className="font-semibold">
                        {vnames.get(p.vendor_id) ?? '외주사'}
                      </Link>{' '}
                      <span className="text-sub">{p.title}</span>
                    </span>
                    <span className="flex shrink-0 items-center gap-1.5">
                      <b className="tabular-nums">{won(p.amount)}</b>
                      <span className={`badge ${st.cls}`}>{st.label}</span>
                    </span>
                  </li>
                )
              })}
            </ul>
            {vendorUnpaid > 0 && <p className="text-xs font-semibold text-amber-700">외주 미지급 {won(vendorUnpaid)}</p>}
          </section>
        )
      })()}
      {/* 세금·비용 설명은 접어 둠 (정보는 그대로 · 화면은 단순하게) */}
      <details className="px-1 text-xs text-mute" data-pay-help>
        <summary className="cursor-pointer font-semibold">세금 계산 방법</summary>
        <ul className="mt-2 list-disc space-y-1 pl-5">
          <li>{TAX_LABEL[job.tax_type]}{job.tax_type === 'daily' && job.employment_insurance ? ' · 고용보험 0.9%' : ''}{job.premium_enabled ? ' · 8시간 초과·야간 50% 가산' : ''}</li>
          <li>소득세는 근무자별로 이 공고의 근무일을 한 번에 지급한다고 보고 계산해요 (1천원 미만 소액부징수).</li>
          <li>원천징수한 세금은 다음 달 10일까지 신고·납부 · 월별 신고자료는 정산·신고자료 메뉴에서.</li>
          <li>인건비는 세전 지급총액, 외주 비용은 등록한 대금(부가세 포함·별도는 건마다 다름) 기준.</li>
        </ul>
      </details>
    </div>
  )
}
