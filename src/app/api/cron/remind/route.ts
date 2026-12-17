import { db } from '@/lib/db'
import { timingSafeEqual } from 'node:crypto'
import { cleanupRateEvents } from '@/lib/ratelimit'
import { sendDayBeforeReminders, sendForgotClockOutReminders } from '@/lib/remind'
import { sendWaitNotes } from '@/lib/waitNote'
import { issueDueDocs } from '@/lib/docIssue'
import { kstTime } from '@/lib/time'

/**
 * 근무 전날 안내 + 근무 종료를 깜빡한 근무자 안내 (Vercel Cron: 매일 18시 KST). CRON_SECRET을 정해 두면 그 값으로만 부를 수 있음.
 * 정하지 않았으면 저녁(17시~24시)에만 동작: 공고·날짜마다 한 번만 보내므로 다른 사람이 불러도 안내가 조금 일찍 갈 뿐임
 */
export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (secret) {
    // 비밀값 비교는 걸리는 시간으로 알아내지 못하게
    const got = Buffer.from(req.headers.get('authorization') ?? '')
    const want = Buffer.from(`Bearer ${secret}`)
    if (got.length !== want.length || !timingSafeEqual(got, want)) return new Response('unauthorized', { status: 401 })
  } else {
    // 비밀값을 정하지 않았으면: Vercel Cron 요청처럼 보이고 저녁(17시 이후)일 때만
    if (!(req.headers.get('user-agent') ?? '').startsWith('vercel-cron/')) return new Response('forbidden', { status: 403 })
    if (Number(kstTime(new Date()).slice(0, 2)) < 17) return Response.json({ skipped: '저녁 5시 이후에만 보냅니다.' })
  }
  // 안전장치: 아직 모집 중인데 근무가 내일 안에 시작하는 공고는 확정자에게 서명 서류를 보냄 (마감을 깜빡해도 근무 전에 서명하게)
  const docs = await issueDueDocs().catch(() => ({ jobs: -1, people: 0 }))
  const result = await sendDayBeforeReminders()
  // 지난 근무의 종료를 깜빡한 근무자에게 끝난 시각을 알려 달라고 (기록마다 한 번)
  const forgot = await sendForgotClockOutReminders()
  // 지원하고 하루가 지나도록 결과가 없는 사람에게 정중한 '조금만 기다려 주세요' 안내 (한 사람에게 한 통 · 받은 뒤 3일은 쉼)
  // ✏️ 사용자 요청 2026-12-17 "기다림안내 너무 많이 안나가게 해줘": 괄호 안 바꿈 (예전: '(공고마다 한 번)')
  const waiting = await sendWaitNotes().catch(() => -1)
  await cleanupRateEvents() // 하루 한 번: 오래된 자동화 방어 기록 지우기
  // 화면 이동 기록(자체 분석)은 180일만 보관
  await db().from('usage_events').delete().lt('at', new Date(Date.now() - 180 * 86_400_000).toISOString()).then(() => null, () => null)
  return Response.json({ ...result, forgot, waiting, docs })
}
