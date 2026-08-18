import type { AccountingLedgerMemberRole } from "@/types/accounting-ledgers"
import { badRequest, fail, forbidden, notFound } from "@/lib/response"
import { AccountingLedgerError } from "@/lib/server/accounting-ledger-error"

export const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

export function isValidMonth(month: string) {
  if (!/^\d{4}-\d{2}$/.test(month)) return false
  const [year, monthNumber] = month.split("-").map(Number)
  return year >= 2000 && year <= 2100 && monthNumber >= 1 && monthNumber <= 12
}

export function readName(value: unknown) {
  if (typeof value !== "string") return null
  const name = value.trim()
  return name.length >= 1 && name.length <= 40 ? name : null
}

export function readLedgerIds(value: unknown) {
  if (!Array.isArray(value)) return null
  const ledgerIds = [...new Set(value)]
  if (
    ledgerIds.length > 20 ||
    ledgerIds.some((ledgerId) => typeof ledgerId !== "string" || !UUID_PATTERN.test(ledgerId))
  ) {
    return null
  }
  return ledgerIds as string[]
}

export function readMemberRole(value: unknown): AccountingLedgerMemberRole | null {
  return value === "editor" || value === "viewer" ? value : null
}

export function accountingLedgerRouteError(error: unknown): Response {
  if (error instanceof SyntaxError) return badRequest("请求内容不正确")
  if (error instanceof AccountingLedgerError) {
    if (error.code === "LEDGER_NOT_FOUND") return notFound(error.message, error.code)
    if (error.code === "LEDGER_FORBIDDEN") return forbidden(error.message, error.code)
    return badRequest(error.message, error.code)
  }
  return fail(error)
}
