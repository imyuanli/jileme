export type AccountingLedgerErrorCode = "LEDGER_NOT_FOUND" | "LEDGER_FORBIDDEN" | "INVITE_INVALID"

export class AccountingLedgerError extends Error {
  code: AccountingLedgerErrorCode

  constructor(code: AccountingLedgerErrorCode, message: string) {
    super(message)
    this.name = "AccountingLedgerError"
    this.code = code
  }
}
