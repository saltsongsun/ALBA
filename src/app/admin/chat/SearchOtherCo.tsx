// ✏️ 정기 개선 2026-12-28 11:35 — 새 파일: 문의 찾기 '내 다른 회사 대화에서도 찾았어요'
//   여러 회사를 맡은 관리자가 문의함에서 사람을 찾을 때 — 그 사람이 내가 맡은 다른 회사로 문의했으면
//   회사를 하나씩 바꿔 가며 다시 찾지 않아도 되게 한 장에 모아 보여 줌
//   · 내가 대표·관리자로 있는 다른 회사만 (지금 보는 회사 · 최고 관리자 권한으로만 보이는 회사는 뺌 — 공고 찾기 카드와 같은 기준)
//   · 이름 · 전화번호(번호처럼 생긴 말 · 숫자 3자리 이상)로만 찾음 — 메시지 내용은 읽지도 보내지도 않음 (내용 찾기는 그 회사 문의함에서)
//   · 화면에는 이름 · 회사 이름 · 마지막 대화 시각 · 안 읽은 수만 (전화번호·사진·글 내용 없음)
//   · 안 읽은 대화 먼저 → 최근 대화 순, 3명까지 + '외 n명'
//   · 줄을 누르면 그 회사로 바꾸고 그 대화를 바로 엶 (switchCompany가 내 회사인지 · 그 회사와 주고받은 대화인지 다시 확인)
//   · 못 읽거나 없으면 칸을 안 띄움 · 읽기만 (읽음 처리·답장 규칙은 그대로)
//   · 카드 0.25초 올라옴 · 안 읽음 칩 0.2초 톡 · 움직임 줄이기면 모두 없음
import { switchCompany } from '@/app/actions/company'
import CompanyMark, { companyParts } from '@/components/CompanyMark'
import Icon from '@/components/Icon'
import { SubmitButton } from '@/components/ui'
import { db } from '@/lib/db'
import type { AdminUser } from '@/lib/session'
import { fmtDate, kstDate, kstTime } from '@/lib/time'

const SHOW = 3

type Msg = {
  thread_user_id: string
  company_id: string
  from_admin: boolean
  read_at: string | null
  created_at: string
  user: { id: string; name: string; phone: string | null } | null
}

export type OtherCoThread = { companyId: string; userId: string; name: string; co: string; unread: number; lastAt: string }

/** 내 다른 회사 문의 대화 중 이름·번호가 맞는 사람 (안 읽음 먼저 → 최근 순) · 다른 회사가 없거나 못 읽거나 없으면 null */
export async function otherCoThreads(admin: AdminUser, term: string): Promise<{ rows: OtherCoThread[]; cos: number } | null> {
  const mine = admin.companies.filter((c) => c.id !== admin.companyId && c.role !== 'super').slice(0, 8)
  if (!term || !mine.length) return null
  const ids = mine.map((c) => c.id)
  const low = term.toLowerCase()
  // 번호로 찾기는 찾는 말이 번호처럼 생겼을 때만 ('주차장664' 같은 말의 숫자가 남의 번호에 맞아 엉뚱한 사람이 나오지 않게)
  const digits = /^[\d\s-]+$/.test(term) ? term.replace(/\D/g, '') : ''
  try {
    const r = await db()
      .from('messages')
      .select('thread_user_id, company_id, from_admin, read_at, created_at, user:users!messages_thread_user_id_fkey(id, name, phone)')
      .in('company_id', ids)
      .order('created_at', { ascending: false })
      .limit(3000)
    if (r.error) return null
    const by = new Map<string, OtherCoThread>()
    for (const m of (r.data ?? []) as unknown as Msg[]) {
      // 한 번 더 확인 (내 다른 회사 대화만 · 지금 보는 회사 빼고)
      if (!ids.includes(m.company_id) || m.company_id === admin.companyId || !m.user) continue
      const name = m.user.name ?? ''
      const hit = name.toLowerCase().includes(low) || (digits.length >= 3 && (m.user.phone ?? '').replace(/\D/g, '').includes(digits))
      if (!hit) continue
      const key = `${m.company_id}:${m.thread_user_id}`
      const t =
        by.get(key) ??
        by
          .set(key, { companyId: m.company_id, userId: m.thread_user_id, name, co: mine.find((c) => c.id === m.company_id)?.name ?? '', unread: 0, lastAt: m.created_at })
          .get(key)!
      if (!m.from_admin && !m.read_at) t.unread++
      if (m.created_at > t.lastAt) t.lastAt = m.created_at
    }
    const rows = [...by.values()].sort((a, b) => Number(b.unread > 0) - Number(a.unread > 0) || b.lastAt.localeCompare(a.lastAt))
    if (!rows.length) return null
    return { rows, cos: new Set(rows.map((x) => x.companyId)).size }
  } catch {
    return null
  }
}

/** 찾은 글자를 옅은 노란 바탕으로 (문의 목록 줄과 같은 모양) */
function Mark({ text, term }: { text: string; term: string }) {
  const i = term ? text.toLowerCase().indexOf(term.toLowerCase()) : -1
  if (i < 0) return <>{text}</>
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-[3px] bg-amber-100 px-px text-inherit" data-hit>
        {text.slice(i, i + term.length)}
      </mark>
      {text.slice(i + term.length)}
    </>
  )
}

/** 문의 찾기 아래 '내 다른 회사 대화에서도 찾았어요' 카드 */
export default function SearchOtherCo({ data, term }: { data: { rows: OtherCoThread[]; cos: number }; term: string }) {
  const shown = data.rows.slice(0, SHOW)
  const more = data.rows.length - shown.length
  const today = kstDate()
  const legal = 'inline-block size-px -mr-px overflow-hidden whitespace-pre'
  return (
    <section
      id="chat-search-other-co"
      className="card animate-[rise_0.25s_var(--ease-spring)_both] scroll-mt-20 space-y-1 motion-reduce:animate-none"
      aria-labelledby="chat-search-other-co-h"
      data-chat-other-co
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="chat-search-other-co-h" className="min-w-0 truncate font-bold">
          <Icon name="building" /> 내 다른 회사 대화에서도 찾았어요
        </h2>
        <span className="shrink-0 text-xs text-sub tabular-nums" data-chat-other-co-sum>
          <b className="text-ink">{data.rows.length}</b>명{data.cos > 1 && ` · 회사 ${data.cos}곳`}
        </span>
      </div>
      <ul className="-mx-2 divide-y divide-line">
        {shown.map((x, i) => {
          const p = companyParts(x.co)
          return (
            <li key={`${x.companyId}:${x.userId}`} data-chat-other-co-row={x.unread > 0 ? 'unread' : 'read'}>
              <form action={switchCompany}>
                <input type="hidden" name="company" value={x.companyId} />
                <input type="hidden" name="open" value={`/admin/chat/${x.userId}`} />
                <input type="hidden" name="back" value="/admin/chat" />
                <SubmitButton
                  className="flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left transition-colors duration-150 active:bg-bg"
                  pendingText="그 회사 대화로 바꾸는 중…"
                  track="문의 찾기 · 다른 회사 대화 열기"
                >
                  <CompanyMark name={x.co} className="size-8 rounded-lg text-sm" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate font-bold" data-chat-other-co-name>
                      <Mark text={x.name} term={term} />
                    </span>
                    <span className="flex min-w-0 items-baseline gap-1 text-xs text-sub" data-chat-other-co-sub>
                      <span className="min-w-0 truncate font-semibold text-ink" title={x.co}>
                        {p.pre && <span className={legal}>{p.pre}</span>}
                        {p.core}
                        {p.post && <span className={legal}>{p.post}</span>}
                      </span>
                      <span className="shrink-0">·</span>
                      <span className="shrink-0 whitespace-nowrap tabular-nums">{kstDate(x.lastAt) === today ? kstTime(x.lastAt) : fmtDate(kstDate(x.lastAt))}</span>
                    </span>
                  </span>
                  {x.unread > 0 && (
                    <span
                      className="shrink-0 animate-[pop_0.2s_ease-out_both] rounded-full bg-rose-50 px-2 py-0.5 text-[11px] font-semibold whitespace-nowrap text-rose-600 tabular-nums motion-reduce:animate-none"
                      style={{ animationDelay: `${i * 50}ms` }}
                      data-chat-other-co-unread
                    >
                      안 읽음 {x.unread}
                    </span>
                  )}
                </SubmitButton>
              </form>
            </li>
          )
        })}
      </ul>
      {more > 0 && (
        <p className="text-center text-xs text-mute" data-chat-other-co-more>
          외 {more}명 · 더 좁게 찾으면 맞는 사람만 보여요
        </p>
      )}
    </section>
  )
}
