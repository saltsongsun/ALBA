// ✏️ 정기 개선 2026-12-18 06:35 (새 파일): 담당자가 보낸 대화 버튼 중 근무자가 '이미 한 일' 찾기
//   계좌 등록 · 얼굴 사진 · 서류 서명 · 근무시간 변경 답 — 대화 버튼에 '✓ 했어요'로 보여 줌 (표시만 · 버튼은 그대로 누를 수 있음)
//   서류·근무시간 변경은 이 회사(companyId) 것만 셈 — 다른 회사 일로 이 회사 대화가 '끝남'이 되지 않게
//   계좌·사진은 사람마다 하나라 회사와 상관없음 (암호화된 계좌는 있는지만 봄 · 풀지 않음)
import 'server-only'
import { db } from './db'

/** 확인하는 버튼 (그 밖의 버튼은 '했어요' 표시 없음) */
export const DONE_KEYS = ['account', 'photo', 'sign', 'shift'] as const
export type DoneKey = (typeof DONE_KEYS)[number]

/** 버튼 자리에 보이는 말 (근무자: 한 일 + 다시 누르면 할 수 있는 것 / 담당자: 짧은 꼬리표) */
export const DONE_TEXT: Record<DoneKey, { worker: string; again: string; admin: string }> = {
  account: { worker: '계좌 등록했어요', again: '바꾸기', admin: '등록함' },
  photo: { worker: '사진 올렸어요', again: '바꾸기', admin: '올림' },
  sign: { worker: '서명 다 했어요', again: '보기', admin: '서명 끝' },
  shift: { worker: '변경에 답했어요', again: '보기', admin: '답함' },
}

/**
 * keys 중에서 근무자(userId)가 이미 끝낸 것만 돌려줌. 읽기 실패는 '안 함'으로 (버튼을 예전대로 둠).
 * - account: 급여 계좌가 등록돼 있음
 * - photo: 얼굴 사진이 있음
 * - sign: 이 회사 서류가 1건 이상 있고 서명 안 한 서류가 없음
 * - shift: 이 회사 근무시간 변경 요청이 1건 이상 있고 답을 기다리는 게 없음
 */
export async function chatDoneKeys(userId: string, companyId: string | null | undefined, keys: Iterable<string>): Promise<Set<DoneKey>> {
  const want = new Set([...keys].filter((k): k is DoneKey => (DONE_KEYS as readonly string[]).includes(k)))
  const done = new Set<DoneKey>()
  if (!want.size || !userId) return done
  const tasks: Promise<void>[] = []
  if (want.has('account') || want.has('photo')) {
    tasks.push(
      Promise.resolve(
        db().from('users').select('photo_at, bank_account_enc').eq('id', userId).maybeSingle(),
      ).then((r) => {
        const u = r.data as { photo_at: string | null; bank_account_enc: string | null } | null
        if (!u) return
        if (want.has('account') && u.bank_account_enc) done.add('account')
        if (want.has('photo') && u.photo_at) done.add('photo')
      }),
    )
  }
  if (want.has('sign') && companyId) {
    tasks.push(
      Promise.resolve(
        db().from('signed_docs').select('status').eq('user_id', userId).eq('company_id', companyId).neq('status', 'void').limit(200),
      ).then((r) => {
        if (r.error) return
        const rows = (r.data ?? []) as { status: string }[]
        if (rows.length > 0 && !rows.some((d) => d.status === 'pending')) done.add('sign')
      }),
    )
  }
  if (want.has('shift') && companyId) {
    tasks.push(
      Promise.resolve(
        db().from('shift_changes').select('status').eq('user_id', userId).eq('company_id', companyId).limit(200),
      ).then((r) => {
        if (r.error) return
        const rows = (r.data ?? []) as { status: string }[]
        if (rows.length > 0 && !rows.some((c) => c.status === 'pending')) done.add('shift')
      }),
    )
  }
  await Promise.all(tasks.map((t) => t.catch(() => undefined)))
  return done
}
