import type {
  AccountingBudgetStatus,
  AccountingPeriod,
  AccountingTransaction,
} from "@/types/accounting"

export type AccountingLedgerRole = "owner" | "editor" | "viewer"
export type AccountingLedgerMemberRole = Exclude<AccountingLedgerRole, "owner">

export type AccountingLedgerSummary = {
  id: string
  name: string
  role: AccountingLedgerRole
  month: string
  incomeCents: number
  expenseCents: number
  transactionCount: number
  memberCount: number
  isQuickDefault: boolean
}

export type AccountingLedgerOption = {
  id: string
  name: string
  role: AccountingLedgerRole
  writable: boolean
  isQuickDefault: boolean
}

export type AccountingLedgerTransaction = AccountingTransaction & {
  createdByCurrentUser: boolean
  canRemoveFromLedger: boolean
}

export type AccountingLedgerDetail = {
  id: string
  name: string
  role: AccountingLedgerRole
  month: string
  incomeCents: number
  expenseCents: number
  memberCount: number
  isQuickDefault: boolean
  transactions: AccountingLedgerTransaction[]
  budget: AccountingBudgetStatus | null
}

export type AccountingLedgerMember = {
  userId: string
  displayName: string
  role: AccountingLedgerRole
  isCurrentUser: boolean
}

export type AccountingLedgerInvite = {
  id: string
  role: AccountingLedgerMemberRole
  expiresAt: string
  acceptedAt: string | null
  revokedAt: string | null
  createdAt: string
}

export type AccountingLedgerSettingsData = {
  ledger: Pick<AccountingLedgerDetail, "id" | "name" | "role" | "isQuickDefault">
  budget: AccountingBudgetStatus | null
  members: AccountingLedgerMember[]
  invites: AccountingLedgerInvite[]
}

export type CreateLedgerRequest = {
  name: string
}

export type CreateLedgerResponse = {
  ledgerId: string
  name: string
}

export type UpdateLedgerRequest = {
  ledgerId: string
  name: string
}

export type UpdateLedgerResponse = CreateLedgerResponse

export type DeleteLedgerRequest = {
  ledgerId: string
}

export type DeleteLedgerResponse = DeleteLedgerRequest

export type UpdateQuickLedgerDefaultsRequest = {
  ledgerIds: string[]
}

export type UpdateQuickLedgerDefaultsResponse = UpdateQuickLedgerDefaultsRequest

export type UpdateTransactionLedgersRequest = {
  transactionId: string
  ledgerIds: string[]
}

export type UpdateTransactionLedgersResponse = AccountingTransaction

export type RemoveLedgerTransactionRequest = {
  ledgerId: string
  transactionId: string
}

export type RemoveLedgerTransactionResponse = RemoveLedgerTransactionRequest

export type UpdateLedgerBudgetRequest = {
  ledgerId: string
  period: AccountingPeriod
  amountCents: number
}

export type UpdateLedgerBudgetResponse = UpdateLedgerBudgetRequest

export type DeleteLedgerBudgetRequest = {
  ledgerId: string
}

export type DeleteLedgerBudgetResponse = DeleteLedgerBudgetRequest

export type UpdateLedgerMemberRequest = {
  ledgerId: string
  userId: string
  role: AccountingLedgerMemberRole
}

export type UpdateLedgerMemberResponse = AccountingLedgerMember

export type RemoveLedgerMemberRequest = {
  ledgerId: string
  userId: string
}

export type RemoveLedgerMemberResponse = RemoveLedgerMemberRequest

export type CreateLedgerInviteRequest = {
  ledgerId: string
  role: AccountingLedgerMemberRole
}

export type CreateLedgerInviteResponse = {
  invite: AccountingLedgerInvite
  invitePath: string
}

export type RevokeLedgerInviteRequest = {
  ledgerId: string
  inviteId: string
}

export type RevokeLedgerInviteResponse = RevokeLedgerInviteRequest

export type AcceptLedgerInviteRequest = {
  token: string
}

export type AcceptLedgerInviteResponse = {
  ledgerId: string
}
