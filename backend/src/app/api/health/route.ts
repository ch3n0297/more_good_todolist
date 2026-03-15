import { okJson } from '@/lib/http'

export async function GET() {
  return okJson({ ok: true })
}

