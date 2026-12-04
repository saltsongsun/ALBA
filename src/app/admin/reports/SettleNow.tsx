import Link from 'next/link'
import { announcePayday, nudgeWorkers, setAllPaid } from '@/app/actions/admin' // ✏️ 2026-12-03 01:36 nudgeWorkers
import { syncLedgerNow } from '@/app/actions/ledger'
import TransferCopy from '@/components/TransferCopy'
import { ConfirmSubmit, SubmitButton } from '@/components/ui'
import { unpaidByJob, wageTotals } from '@/lib/data'
import { allByIds, db, must } from '@/lib/db'
import { won } from '@/lib/format'
import { paydayGuess } from '@/lib/payday' // ✏️ 2026-12-02 22:36
import { SIGNAL } from '@/lib/signals' // ✏️ 2026-12-02 22:36
import { ledgerStatus } from '@/lib/ledger'
import { nudgeAgo } from '@/lib/nudge' // ✏️ 2026-12-03 01:36
import { detailTokens } from '@/lib/ledger-core'
import { fmtDate, kstDateTime } from '@/lib/time'
import type { Job } from '@/lib/types'
import { newAccountDate } from '@/lib/newAccount' // ✏️ 2026-12-04 19:36

/**
 * ✏️ 사용자 요청 2026-12-02 "정산에 통합해서 지금 정산 필요한 내용을 보고 업무 처리할 수 있게 · 대금 시트와 연동해서 업데이트도":
 * 정산 화면 맨 위 '지금 정산할 일' — 끝난 행사 중 아직 지급 완료가 아닌 공고 (예전엔 공고 · 지난 공고에 들어가야 보였음)
 * · 공고마다 미지급 n명 · 남은 실수령 · 정산 예정일(지났으면 빨강) · 계좌 미등록 · 퇴근 기록 없음 · 대금 시트 장부/입금확인
 * · 바로 처리: 이체 목록 복사 · 모두 지급 완료 (정산 탭과 같은 동작 · 끝나면 이 화면으로) · 공고 이름을 누르면 그 정산 탭
 * · 대금 시트(장부 회사만): 마지막 연동 · '지금 연동' (시트 입금확인 → 앱 지급 완료 · 끝난 행사 → 장부 줄 추가)
 * 이 회사 공고·기록만 읽음 (company_id) · 금액은 정산 탭과 같은 계산 (lib/pay 그대로)
 */
export default async function SettleNow({ companyId, today, ledgerOn, filesOpen }: { companyId: string; today: string; ledgerOn: boolean; filesOpen: boolean }) {
  const unpaid = await unpaidByJob(companyId, today).catch(() => ({}) as Awaited<ReturnType<typeof unpaidByJob>>)
  const ids = Object.keys(unpaid)
  const jobs = ids.length ? (must(await db().from('jobs').select('*').eq('company_id', companyId).in('id', ids)) as Job[]).filter((j) => ids.includes(j.id)) : []
  const [wages, people, ledger, ledgerLogs, told, asked] = await Promise.all([
    wageTotals(companyId, jobs).catch(() => ({}) as Awaited<ReturnType<typeof wageTotals>>),
    // 아직 지급 안 한 사람 (계좌 미등록을 세려고 · 퇴근까지 끝난 근무만 · 정산 탭 '모두 지급 완료'와 같은 기준)
    ids.length
      // ✏️ 정기 개선 2026-12-04 19:36: bank_changed_at도 읽음 ('새 계좌 n명' · 예전: user:users(bank_account_enc)만)
      ? allByIds<{ job_id: string; user_id: string; paid: boolean; clock_out: string | null; user: { bank_account_enc: string | null; bank_changed_at?: string | null } | null }>(ids, (part, a, b) =>
          db()
            .from('attendance')
            .select('job_id, user_id, paid, clock_out, user:users(bank_account_enc, bank_changed_at)')
            .eq('company_id', companyId)
            .eq('paid', false)
            .not('clock_out', 'is', null)
            .in('job_id', part)
            .order('id')
            .range(a, b),
        ).catch(() => [])
      : Promise.resolve([]),
    ledgerOn ? ledgerStatus(companyId).catch(() => null) : Promise.resolve(null),
    // 대금 시트 장부에 올린 사람 · 입금확인으로 지급 완료가 된 사람 (공고별 · 이 회사 기록만)
    ledgerOn && ids.length
      ? db()
          .from('audit_logs')
          .select('action, target_user_id, detail')
          .eq('company_id', companyId)
          .in('action', ['ledger.export', 'ledger.paid'])
          .order('created_at', { ascending: false })
          .limit(5000)
          .then(
            (r) => (r.data ?? []) as { action: string; target_user_id: string | null; detail: string | null }[],
            () => [],
          )
      : Promise.resolve([] as { action: string; target_user_id: string | null; detail: string | null }[]),
    // ✏️ 정기 개선 2026-12-02 22:36: 근무자에게 정산 예정일을 알린 공고 (담당자가 보냈거나 행사 종료 때 자동 · 이 회사 문의함에서만 · 못 읽으면 모두 알린 것으로 보고 칸을 안 띄움)
    ids.length
      ? db()
          .from('messages')
          .select('job_id, body')
          .eq('company_id', companyId)
          .eq('from_admin', true)
          .in('job_id', ids)
          .like('body', `${SIGNAL.payday}%`)
          .then(
            (r) => (r.error ? new Set(ids) : new Set(((r.data ?? []) as { job_id: string | null; body: string }[]).filter((m) => m.job_id && m.body.startsWith(SIGNAL.payday)).map((m) => m.job_id!))),
            () => new Set(ids),
          )
      : Promise.resolve(new Set<string>()),
    // ✏️ 정기 개선 2026-12-03 01:36: 공고마다 마지막으로 보낸 '💳 계좌 등록 요청' 시각 (정산 탭 '앱 알림'과 같은 글 · 이 회사 문의함에서만 · 금방 또 보내지 않게)
    ids.length
      ? db()
          .from('messages')
          .select('job_id, body, created_at')
          .eq('company_id', companyId)
          .eq('from_admin', true)
          .in('job_id', ids)
          .like('body', `${SIGNAL.account}%`)
          .then(
            (r) => {
              const out = new Map<string, string>()
              for (const m of (r.data ?? []) as { job_id: string | null; body: string; created_at: string }[]) {
                if (!m.job_id || !m.body.startsWith(SIGNAL.account)) continue
                if (!out.has(m.job_id) || m.created_at > out.get(m.job_id)!) out.set(m.job_id, m.created_at)
              }
              return out
            },
            () => new Map<string, string>(),
          )
      : Promise.resolve(new Map<string, string>()),
  ])
  const unpaidRows = people.filter((r) => !r.paid && r.clock_out && ids.includes(r.job_id))
  const noAccount = (id: string) => new Set(unpaidRows.filter((r) => r.job_id === id && !r.user?.bank_account_enc).map((r) => r.user_id)).size
  // ✏️ 정기 개선 2026-12-04 19:36: 지급 전인데 최근 14일 안에 계좌를 넣거나 바꾼 사람 (예전 계좌로 보내는 실수 막기 · 정산 탭 '새 계좌' 칩과 같은 기준)
  const newAccount = (id: string) =>
    new Set(unpaidRows.filter((r) => r.job_id === id && r.user?.bank_account_enc && newAccountDate(r.user.bank_changed_at)).map((r) => r.user_id)).size
  const ledgerOf = (id: string) => {
    const exported = new Set<string>()
    const paid = new Set<string>()
    for (const l of ledgerLogs) {
      const t = detailTokens(l.detail)
      if (t.job !== id || !t.user) continue
      if (l.action === 'ledger.export') exported.add(t.user)
      if (l.action === 'ledger.paid') paid.add(t.user)
    }
    return { exported: exported.size, paid: paid.size }
  }
  const days = (d: string) => Math.round((Date.parse(`${d}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / 86_400_000)
  // 정산 예정일이 지난 것부터 · 가까운 것 · 예정일이 없으면 끝난 날이 오래된 것부터
  const rows = jobs
    .map((j) => ({ j, u: unpaid[j.id], w: wages[j.id], left: Math.max(0, (wages[j.id]?.net ?? 0) - (wages[j.id]?.paidNet ?? 0)) }))
    .sort((a, b) => (a.u.payday ?? '9999').localeCompare(b.u.payday ?? '9999') || a.j.end_date.localeCompare(b.j.end_date))
  const totalPeople = rows.reduce((t, r) => t + r.u.n, 0)
  const totalLeft = rows.reduce((t, r) => t + r.left, 0)
  const lastLedger = ledger?.last

  return (
    <section id="settle" className="card scroll-mt-24 space-y-3" data-settle-now>
      <div className="flex items-center gap-2">
        <h2 className="font-bold">💰 지금 정산할 일</h2>
        {rows.length > 0 && (
          <span key={rows.length} className="badge animate-pop bg-rose-50 text-rose-600 [animation-duration:250ms] motion-reduce:animate-none" data-settle-count>
            {rows.length}건
          </span>
        )}
        {rows.length > 0 && (
          <span className="ml-auto min-w-0 truncate text-right text-xs text-sub tabular-nums" data-settle-total>
            미지급 <b className="text-ink">{totalPeople}</b>명{totalLeft > 0 ? ` · ${won(totalLeft)}` : ''}
          </span>
        )}
      </div>

      {/* 대금 시트(장부 회사만): 마지막 연동 + 지금 연동 (시트 입금확인 → 앱 지급 완료 · 끝난 행사 → 장부 줄) */}
      {ledger && (
        <div className="flex min-w-0 items-center gap-2 rounded-xl bg-sky-50 px-3 py-2 text-[13px] text-sky-900" data-settle-ledger={ledger.configured ? 'on' : 'off'}>
          <span aria-hidden>📒</span>
          <p className="min-w-0 flex-1 truncate">
            <b className="font-bold">대금 시트</b>
            <span className={lastLedger && !lastLedger.ok ? 'font-semibold text-rose-600' : 'text-sky-800/80'}>
              {!ledger.configured ? ' · 연결 전' : lastLedger ? ` · ${kstDateTime(lastLedger.at)} ${lastLedger.ok ? '맞춤' : '실패'}` : ' · 아직 맞춘 적 없어요'}
            </span>
          </p>
          {ledger.configured ? (
            <form action={syncLedgerNow} className="shrink-0">
              <input type="hidden" name="from" value="/admin/reports" />
              <SubmitButton className="chip-primary" pendingText="맞추는 중…" track="대금 시트 연동(정산 화면)">
                지금 연동
              </SubmitButton>
            </form>
          ) : (
            <Link href="/admin/ledger" className="tap shrink-0 font-bold text-sky-700" data-settle-ledger-setup>
              연결하기 →
            </Link>
          )}
        </div>
      )}

      {rows.length === 0 ? (
        // ✏️ 정기 개선 2026-12-02 19:36: 다 지급하면 체크가 그려지며 톡 (정산 탭 '모두 지급했어요'와 같은 모양 · 마지막 공고를 여기서 끝냈을 때 완료가 바로 보이게 · 움직임 줄이기면 바로)
        <p className="flex animate-pop items-center gap-2 text-sm font-semibold text-emerald-700 [animation-duration:250ms] motion-reduce:animate-none" data-settle-none>
          <svg viewBox="0 0 24 24" className="size-5 shrink-0" fill="none" stroke="currentColor" strokeWidth={3} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
            <path d="M5 12.5l4.5 4.5L19 7.5" pathLength={1} className="check-draw" />
          </svg>
          끝난 행사는 모두 지급했어요
        </p>
      ) : (
        <ul className="divide-y divide-line" data-settle-list>
          {rows.map(({ j, u, w, left }, i) => {
            const d = u.payday ? days(u.payday) : null
            const dueText = !u.payday ? '정산 예정일 없음' : d! < 0 ? `정산 예정 ${fmtDate(u.payday)} · ${-d!}일 지남` : d === 0 ? '오늘 정산' : `정산 예정 ${fmtDate(u.payday)} · D-${d}`
            const nAcc = noAccount(j.id)
            const nNew = newAccount(j.id) // ✏️ 2026-12-04 19:36
            const accAgo = nAcc > 0 ? nudgeAgo(asked.get(j.id)) : null
            const lg = ledger ? ledgerOf(j.id) : null
            return (
              // 위에서부터 차례로 살짝 올라옴 (0.25초 · 움직임 줄이기면 바로)
              <li
                key={j.id}
                className="animate-[rise_0.25s_var(--ease-spring)_both] space-y-2 py-3 motion-reduce:animate-none"
                style={{ animationDelay: `${Math.min(i, 6) * 30}ms` }}
                data-settle-row={j.id}
              >
                <Link href={`/admin/jobs/${j.id}?tab=pay`} className="block min-w-0 space-y-0.5 active:opacity-70" data-settle-open>
                  <span className="flex min-w-0 items-baseline gap-2">
                    <b className="min-w-0 flex-1 truncate">{j.title}</b>
                    <b className="shrink-0 text-rose-600 tabular-nums">미지급 {u.n}명</b>
                  </span>
                  {/* 끝난 날 · 정산 예정(지났으면 빨강) — 좁으면 덩어리째 다음 줄로 ('n일 지남'이 잘리지 않게) · 실수령은 아래 한 줄 */}
                  <span className="flex flex-wrap gap-x-1.5 text-xs text-sub tabular-nums">
                    <span className="whitespace-nowrap">{fmtDate(j.end_date)} 끝 ·</span>
                    <span className={`whitespace-nowrap ${d !== null && d < 0 ? 'font-semibold text-rose-600' : d === 0 ? 'font-semibold text-amber-700' : ''}`} data-settle-due>
                      {dueText}
                    </span>
                  </span>
                  {left > 0 && (
                    <span className="block text-xs text-sub tabular-nums" data-settle-left>
                      실수령 <b className="font-semibold text-ink">{won(left)}</b>
                    </span>
                  )}
                </Link>
                {/* ✏️ 2026-12-04 19:36: nNew > 0 일 때도 칩 줄을 띄움 (예전: 계좌 미등록·퇴근 기록 없음·장부만) */}
                {(nAcc > 0 || nNew > 0 || (w?.incomplete ?? 0) > 0 || (lg && lg.exported + lg.paid > 0)) && (
                  <div className="flex flex-wrap gap-1.5 text-xs">
                    {/* ✏️ 정기 개선 2026-12-03 01:36: '계좌 미등록 n명'을 누르면 그 사람들에게 계좌 등록 요청 (정산 탭 '앱 알림'과 같은 동작 · 문의함 + 휴대폰 알림 → 계좌 칸으로)
                        두 번 눌러야 보냄 · 끝나면 이 화면으로 · 보낸 적 있으면 옆에 'n분 전 요청' (방금이면 톡) */}
                    {nAcc > 0 && (
                      <form action={nudgeWorkers.bind(null, j.id, 'account', null)} className="contents" data-settle-noacc-form>
                        <input type="hidden" name="from" value="reports" />
                        <ConfirmSubmit
                          className="badge bg-rose-50 text-rose-600 transition-transform duration-150 active:scale-95 motion-reduce:transition-none"
                          confirmText={accAgo ? accAgo.confirm(nAcc) : `${nAcc}명에게 계좌 등록 요청?`}
                          track="계좌 등록 요청(정산 화면)"
                        >
                          <span data-settle-noacc>계좌 미등록 {nAcc}명</span>
                          {/* 칩(가로 줄)이 앞 칸 띄어쓰기를 지우지 않게 붙는 띄어쓰기 */}
                          {'\u00a0· 요청'}
                        </ConfirmSubmit>
                      </form>
                    )}
                    {accAgo && (
                      <span
                        className={`self-center ${accAgo.recent ? 'font-semibold text-amber-700' : 'text-mute'} ${accAgo.when === '방금' ? 'inline-block animate-pop [animation-duration:250ms] motion-reduce:animate-none' : ''}`}
                        data-settle-noacc-sent={accAgo.recent ? 'recent' : 'old'}
                      >
                        {accAgo.when} 요청
                      </span>
                    )}
                    {/* ✏️ 정기 개선 2026-12-04 19:36: '새 계좌 n명' → 그 정산 탭 (이름 아래 '새 계좌' 칩을 누르면 계좌 칸으로) */}
                    {nNew > 0 && (
                      <Link href={`/admin/jobs/${j.id}?tab=pay`} className="badge animate-pop bg-amber-50 text-amber-800 [animation-duration:250ms] motion-reduce:animate-none" data-settle-newacc>
                        새 계좌 {nNew}명 →
                      </Link>
                    )}
                    {(w?.incomplete ?? 0) > 0 && (
                      <Link href={`/admin/jobs/${j.id}?tab=att`} className="badge bg-amber-50 text-amber-700" data-settle-incomplete>
                        퇴근 기록 없음 {w!.incomplete}건 →
                      </Link>
                    )}
                    {lg && lg.exported + lg.paid > 0 && (
                      <span className="badge bg-sky-50 text-sky-800" data-settle-ledger-counts>
                        장부 {lg.exported}/{w?.people ?? u.n}명{lg.paid > 0 ? ` · 입금확인 ${lg.paid}명` : ''}
                      </span>
                    )}
                  </div>
                )}
                {/* ✏️ 정기 개선 2026-12-02 22:36: 근무자에게 정산 예정일을 아직 안 알린 공고 — '예정일 안 알림'을 누르면 날짜 + '근무자에게 알리기' (정산 탭 알림과 같은 동작 · '언제 들어와요?' 문의 줄이기)
                    날짜는 지급일 글자로 짐작해 미리 넣음 · 펼치면 0.25초 올라옴 · 움직임 줄이기면 바로 */}
                {!told.has(j.id) && (
                  <details className="group" data-settle-payday>
                    <summary className="badge inline-flex cursor-pointer bg-amber-50 text-amber-800 select-none before:hidden" data-settle-payday-toggle>
                      예정일 안 알림 · 알리기
                    </summary>
                    <form action={announcePayday.bind(null, j.id)} className="mt-2 flex animate-[rise_0.25s_var(--ease-spring)_both] gap-2 motion-reduce:animate-none" data-settle-payday-form>
                      <input type="hidden" name="from" value="reports" />
                      <input type="date" name="payday" required defaultValue={paydayGuess(j.pay_day, j.end_date)?.date ?? ''} min={j.end_date} className="input min-w-0 flex-1 py-2" aria-label="정산 예정일" />
                      <SubmitButton className="btn-primary btn-sm shrink-0" pendingText="알리는 중…" track="정산 예정일 알리기(정산 화면)">
                        근무자에게 알리기
                      </SubmitButton>
                    </form>
                  </details>
                )}
                <div className="flex flex-wrap items-center gap-2">
                  <TransferCopy jobId={j.id} locked={!filesOpen} />
                  <form action={setAllPaid.bind(null, j.id)} data-settle-paid>
                    <input type="hidden" name="from" value="reports" />
                    <ConfirmSubmit
                      className="btn-soft btn-sm"
                      confirmText={nAcc > 0 || (w?.incomplete ?? 0) > 0 ? `정리 안 된 근무·계좌가 있어요 · ${u.n}명 지급 완료?` : `${u.n}명 지급 완료로 바꾸고 알릴까요?`}
                      track="모두 지급 완료(정산 화면)"
                    >
                      {u.n}명 모두 지급 완료
                    </ConfirmSubmit>
                  </form>
                </div>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
