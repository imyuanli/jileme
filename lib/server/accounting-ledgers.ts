import { createHash, randomBytes } from "node:crypto"

import type { SupabaseClient } from "@supabase/supabase-js"

import type { AccountingBudgetStatus, AccountingTransaction } from "@/types/accounting"
import type {
  AccountingLedgerDetail,
  AccountingLedgerInvite,
  AccountingLedgerMember,
  AccountingLedgerMemberRole,
  AccountingLedgerOption,
  AccountingLedgerRole,
  AccountingLedgerSettingsData,
  AccountingLedgerSummary,
  CreateLedgerInviteResponse,
  UpdateLedgerBudgetRequest,
} from "@/types/accounting-ledgers"
import { AccountingLedgerError } from "@/lib/server/accounting-ledger-error"
import { getAccountingPeriodStarts } from "@/lib/server/accounting-period"

type LedgerRow = {
  id: string
  name: string
  owner_user_id: string
  owner_label: string
  accounting_ledger_members?: { user_id: string; role: AccountingLedgerMemberRole }[]
}

type LedgerMemberRow = {
  user_id: string
  role: AccountingLedgerMemberRole
  display_name: string
}

type LedgerTransactionRow = {
  ledger_id: string
  accounting_transactions:
    | {
        id: string
        user_id: string
        type: "expense" | "income"
        amount_cents: number
        category: string
        note: string
        occurred_on: string
        created_at: string
      }
    | {
        id: string
        user_id: string
        type: "expense" | "income"
        amount_cents: number
        category: string
        note: string
        occurred_on: string
        created_at: string
      }[]
    | null
}

type BudgetRow = {
  period: "day" | "week" | "month"
  amount_cents: number
}

type InviteRow = {
  id: string
  role: AccountingLedgerMemberRole
  expires_at: string
  accepted_at: string | null
  revoked_at: string | null
  created_at: string
}

const LEDGER_SELECT = "id,name,owner_user_id,owner_label,accounting_ledger_members(user_id,role)"
const LEDGER_TRANSACTION_SELECT =
  "ledger_id,accounting_transactions!inner(id,user_id,type,amount_cents,category,note,occurred_on,created_at)"

function getNextMonth(month: string) {
  const [year, monthNumber] = month.split("-").map(Number)
  const date = new Date(Date.UTC(year, monthNumber, 1))
  return `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}-01`
}

function getEmbeddedTransaction(row: LedgerTransactionRow) {
  if (Array.isArray(row.accounting_transactions)) return row.accounting_transactions[0] ?? null
  return row.accounting_transactions
}

function getRole(ledger: LedgerRow, userId: string): AccountingLedgerRole {
  if (ledger.owner_user_id === userId) return "owner"

  const member = ledger.accounting_ledger_members?.find((item) => item.user_id === userId)
  if (!member) throw new AccountingLedgerError("LEDGER_NOT_FOUND", "账本不存在或你已无法访问")
  return member.role
}

function mapInvite(row: InviteRow): AccountingLedgerInvite {
  return {
    id: row.id,
    role: row.role,
    expiresAt: row.expires_at,
    acceptedAt: row.accepted_at,
    revokedAt: row.revoked_at,
    createdAt: row.created_at,
  }
}

async function getLedgerRow(supabase: SupabaseClient, ledgerId: string) {
  const { data, error } = await supabase
    .from("accounting_ledgers")
    .select(LEDGER_SELECT)
    .eq("id", ledgerId)
    .maybeSingle()

  if (error || !data) {
    throw new AccountingLedgerError("LEDGER_NOT_FOUND", "账本不存在或你已无法访问")
  }

  return data as LedgerRow
}

async function getQuickDefaultIds(supabase: SupabaseClient, userId: string) {
  const { data, error } = await supabase
    .from("accounting_ledger_quick_defaults")
    .select("ledger_id")
    .eq("user_id", userId)

  if (error) throw new Error("读取快速记账设置失败，请稍后再试")
  return new Set((data as { ledger_id: string }[]).map((row) => row.ledger_id))
}

async function getLedgerTransactions(
  supabase: SupabaseClient,
  ledgerId: string | null,
  month: string
) {
  const monthStart = `${month}-01`
  const nextMonthStart = getNextMonth(month)
  let query = supabase
    .from("accounting_transaction_ledgers")
    .select(LEDGER_TRANSACTION_SELECT)
    .gte("accounting_transactions.occurred_on", monthStart)
    .lt("accounting_transactions.occurred_on", nextMonthStart)

  if (ledgerId) query = query.eq("ledger_id", ledgerId)

  const { data, error } = await query.limit(5000)
  if (error) throw new Error("读取账本明细失败，请稍后再试")
  return data as unknown as LedgerTransactionRow[]
}

async function getLedgerBudget(
  supabase: SupabaseClient,
  ledgerId: string
): Promise<AccountingBudgetStatus | null> {
  const { data, error } = await supabase
    .from("accounting_ledger_budget_settings")
    .select("period,amount_cents")
    .eq("ledger_id", ledgerId)
    .maybeSingle()

  if (error) throw new Error("读取账本预算失败，请稍后再试")
  const budget = data as BudgetRow | null
  if (!budget) return null

  const periodStarts = getAccountingPeriodStarts()
  const { data: relations, error: spendingError } = await supabase
    .from("accounting_transaction_ledgers")
    .select("accounting_transactions!inner(amount_cents,type,occurred_on)")
    .eq("ledger_id", ledgerId)
    .eq("accounting_transactions.type", "expense")
    .gte("accounting_transactions.occurred_on", periodStarts[budget.period])
    .lte("accounting_transactions.occurred_on", periodStarts.day)
    .limit(5000)

  if (spendingError) throw new Error("读取账本预算进度失败，请稍后再试")

  const spentCents = (relations as unknown as { accounting_transactions: unknown }[]).reduce(
    (total, relation) => {
      const embedded = relation.accounting_transactions
      const transaction = Array.isArray(embedded) ? embedded[0] : embedded
      if (!transaction || typeof transaction !== "object" || !("amount_cents" in transaction)) {
        return total
      }
      return total + Number(transaction.amount_cents)
    },
    0
  )

  return {
    period: budget.period,
    amountCents: Number(budget.amount_cents),
    spentCents,
  }
}

export async function getAccountingLedgerOptions(
  supabase: SupabaseClient,
  userId: string
): Promise<AccountingLedgerOption[]> {
  const [{ data, error }, quickDefaults] = await Promise.all([
    supabase
      .from("accounting_ledgers")
      .select(LEDGER_SELECT)
      .order("updated_at", { ascending: false }),
    getQuickDefaultIds(supabase, userId),
  ])

  if (error) throw new Error("读取账本失败，请稍后再试")

  return (data as LedgerRow[]).map((ledger) => {
    const role = getRole(ledger, userId)
    return {
      id: ledger.id,
      name: ledger.name,
      role,
      writable: role !== "viewer",
      isQuickDefault: quickDefaults.has(ledger.id),
    }
  })
}

export async function getAccountingLedgers(
  supabase: SupabaseClient,
  userId: string,
  month: string
): Promise<AccountingLedgerSummary[]> {
  const [{ data, error }, quickDefaults, relationRows] = await Promise.all([
    supabase
      .from("accounting_ledgers")
      .select(LEDGER_SELECT)
      .order("updated_at", { ascending: false }),
    getQuickDefaultIds(supabase, userId),
    getLedgerTransactions(supabase, null, month),
  ])

  if (error) throw new Error("读取账本失败，请稍后再试")

  const totals = new Map<
    string,
    { incomeCents: number; expenseCents: number; transactionCount: number }
  >()

  for (const relation of relationRows) {
    const transaction = getEmbeddedTransaction(relation)
    if (!transaction) continue
    const current = totals.get(relation.ledger_id) ?? {
      incomeCents: 0,
      expenseCents: 0,
      transactionCount: 0,
    }
    current.transactionCount += 1
    if (transaction.type === "income") current.incomeCents += Number(transaction.amount_cents)
    else current.expenseCents += Number(transaction.amount_cents)
    totals.set(relation.ledger_id, current)
  }

  return (data as LedgerRow[]).map((ledger) => {
    const total = totals.get(ledger.id) ?? {
      incomeCents: 0,
      expenseCents: 0,
      transactionCount: 0,
    }
    return {
      id: ledger.id,
      name: ledger.name,
      role: getRole(ledger, userId),
      month,
      ...total,
      memberCount: 1 + (ledger.accounting_ledger_members?.length ?? 0),
      isQuickDefault: quickDefaults.has(ledger.id),
    }
  })
}

export async function getAccountingLedgerDetail(
  supabase: SupabaseClient,
  userId: string,
  ledgerId: string,
  month: string
): Promise<AccountingLedgerDetail> {
  const [ledger, quickDefaults, relationRows, budget] = await Promise.all([
    getLedgerRow(supabase, ledgerId),
    getQuickDefaultIds(supabase, userId),
    getLedgerTransactions(supabase, ledgerId, month),
    getLedgerBudget(supabase, ledgerId),
  ])
  const role = getRole(ledger, userId)
  const transactions = relationRows.flatMap((relation) => {
    const row = getEmbeddedTransaction(relation)
    if (!row) return []

    const transaction: AccountingTransaction = {
      id: row.id,
      type: row.type,
      amountCents: Number(row.amount_cents),
      category: row.category,
      note: row.note,
      occurredOn: row.occurred_on,
      createdAt: row.created_at,
      ledgerAssignments: [{ id: ledger.id, name: ledger.name }],
    }

    return [
      {
        ...transaction,
        createdByCurrentUser: row.user_id === userId,
        canRemoveFromLedger: role === "owner" || row.user_id === userId,
      },
    ]
  })
  transactions.sort((first, second) => second.createdAt.localeCompare(first.createdAt))

  const incomeCents = transactions
    .filter((transaction) => transaction.type === "income")
    .reduce((total, transaction) => total + transaction.amountCents, 0)
  const expenseCents = transactions
    .filter((transaction) => transaction.type === "expense")
    .reduce((total, transaction) => total + transaction.amountCents, 0)

  return {
    id: ledger.id,
    name: ledger.name,
    role,
    month,
    incomeCents,
    expenseCents,
    memberCount: 1 + (ledger.accounting_ledger_members?.length ?? 0),
    isQuickDefault: quickDefaults.has(ledger.id),
    transactions,
    budget,
  }
}

export async function createAccountingLedger(
  supabase: SupabaseClient,
  userId: string,
  ownerLabel: string,
  name: string
) {
  const { data, error } = await supabase
    .from("accounting_ledgers")
    .insert({ owner_user_id: userId, owner_label: ownerLabel, name })
    .select("id")
    .single()

  if (error) {
    const diagnostic = JSON.stringify({
      code: error.code ?? null,
      message: error.message ?? String(error),
      details: error.details ?? null,
      hint: error.hint ?? null,
    })
    console.error(`[accounting-ledgers] create ledger failed ${diagnostic}`)
    throw new Error("创建账本失败，请稍后再试")
  }
  return {
    ledgerId: (data as { id: string }).id,
    name,
  }
}

export async function updateAccountingLedger(
  supabase: SupabaseClient,
  userId: string,
  ledgerId: string,
  name: string
) {
  const ledger = await getLedgerRow(supabase, ledgerId)
  if (getRole(ledger, userId) !== "owner") {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "只有账本所有者可以修改名称")
  }

  const { data, error } = await supabase
    .from("accounting_ledgers")
    .update({ name })
    .eq("id", ledgerId)
    .select("id,name")
    .single()
  if (error) throw new Error("保存账本名称失败，请稍后再试")
  const updatedLedger = data as { id: string; name: string }
  return { ledgerId: updatedLedger.id, name: updatedLedger.name }
}

export async function deleteAccountingLedger(
  supabase: SupabaseClient,
  userId: string,
  ledgerId: string
) {
  const ledger = await getLedgerRow(supabase, ledgerId)
  if (getRole(ledger, userId) !== "owner") {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "只有账本所有者可以删除账本")
  }
  const { error } = await supabase.from("accounting_ledgers").delete().eq("id", ledgerId)
  if (error) throw new Error("删除账本失败，请稍后再试")
}

export async function replaceQuickLedgerDefaults(
  supabase: SupabaseClient,
  userId: string,
  ledgerIds: string[]
) {
  const options = await getAccountingLedgerOptions(supabase, userId)
  const writableIds = new Set(
    options.filter((option) => option.writable).map((option) => option.id)
  )
  if (ledgerIds.some((ledgerId) => !writableIds.has(ledgerId))) {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "只能选择你有记账权限的账本")
  }

  const { error } = await supabase.rpc("replace_accounting_ledger_quick_defaults", {
    p_ledger_ids: ledgerIds,
  })
  if (error) throw new Error("保存快速记账设置失败，请稍后再试")
}

export async function setTransactionLedgers(
  supabase: SupabaseClient,
  transactionId: string,
  ledgerIds: string[]
) {
  const { error } = await supabase.rpc("set_accounting_transaction_ledgers", {
    p_transaction_id: transactionId,
    p_ledger_ids: ledgerIds,
  })
  if (error) throw new Error("调整账本归属失败，请稍后再试")
}

export async function removeLedgerTransaction(
  supabase: SupabaseClient,
  ledgerId: string,
  transactionId: string
) {
  const { data, error } = await supabase
    .from("accounting_transaction_ledgers")
    .delete()
    .eq("ledger_id", ledgerId)
    .eq("transaction_id", transactionId)
    .select("transaction_id")
    .maybeSingle()
  if (error) throw new Error("从账本移除失败，请稍后再试")
  if (!data) {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "这笔账无法从当前账本移除")
  }
}

export async function setAccountingLedgerBudget(
  supabase: SupabaseClient,
  userId: string,
  ledgerId: string,
  input: Pick<UpdateLedgerBudgetRequest, "period" | "amountCents">
) {
  const ledger = await getLedgerRow(supabase, ledgerId)
  if (getRole(ledger, userId) !== "owner") {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "只有账本所有者可以设置预算")
  }
  const { error } = await supabase.from("accounting_ledger_budget_settings").upsert({
    ledger_id: ledgerId,
    period: input.period,
    amount_cents: input.amountCents,
    updated_by: userId,
  })
  if (error) throw new Error("保存账本预算失败，请稍后再试")
}

export async function removeAccountingLedgerBudget(
  supabase: SupabaseClient,
  userId: string,
  ledgerId: string
) {
  const ledger = await getLedgerRow(supabase, ledgerId)
  if (getRole(ledger, userId) !== "owner") {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "只有账本所有者可以关闭预算")
  }
  const { error } = await supabase
    .from("accounting_ledger_budget_settings")
    .delete()
    .eq("ledger_id", ledgerId)
  if (error) throw new Error("关闭账本预算失败，请稍后再试")
}

export async function getAccountingLedgerSettings(
  supabase: SupabaseClient,
  userId: string,
  ledgerId: string
): Promise<AccountingLedgerSettingsData> {
  const [ledger, quickDefaults, budget, membersResult, invitesResult] = await Promise.all([
    getLedgerRow(supabase, ledgerId),
    getQuickDefaultIds(supabase, userId),
    getLedgerBudget(supabase, ledgerId),
    supabase
      .from("accounting_ledger_members")
      .select("user_id,role,display_name")
      .eq("ledger_id", ledgerId)
      .order("joined_at"),
    supabase
      .from("accounting_ledger_invites")
      .select("id,role,expires_at,accepted_at,revoked_at,created_at")
      .eq("ledger_id", ledgerId)
      .order("created_at", { ascending: false }),
  ])
  if (membersResult.error) throw new Error("读取账本成员失败，请稍后再试")
  const role = getRole(ledger, userId)
  if (role === "owner" && invitesResult.error) throw new Error("读取邀请记录失败，请稍后再试")

  const members: AccountingLedgerMember[] = [
    {
      userId: ledger.owner_user_id,
      displayName: ledger.owner_label,
      role: "owner",
      isCurrentUser: ledger.owner_user_id === userId,
    },
    ...(membersResult.data as LedgerMemberRow[]).map((member) => ({
      userId: member.user_id,
      displayName: member.display_name,
      role: member.role,
      isCurrentUser: member.user_id === userId,
    })),
  ]

  return {
    ledger: {
      id: ledger.id,
      name: ledger.name,
      role,
      isQuickDefault: quickDefaults.has(ledger.id),
    },
    budget,
    members,
    invites:
      role === "owner" && !invitesResult.error
        ? (invitesResult.data as InviteRow[]).map(mapInvite)
        : [],
  }
}

export async function updateAccountingLedgerMember(
  supabase: SupabaseClient,
  userId: string,
  ledgerId: string,
  memberUserId: string,
  role: AccountingLedgerMemberRole
) {
  const ledger = await getLedgerRow(supabase, ledgerId)
  if (getRole(ledger, userId) !== "owner") {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "只有账本所有者可以调整成员权限")
  }
  const { data, error } = await supabase
    .from("accounting_ledger_members")
    .update({ role })
    .eq("ledger_id", ledgerId)
    .eq("user_id", memberUserId)
    .select("user_id,role,display_name")
    .single()
  if (error) throw new Error("调整成员权限失败，请稍后再试")
  const member = data as LedgerMemberRow
  return {
    userId: member.user_id,
    displayName: member.display_name,
    role: member.role,
    isCurrentUser: member.user_id === userId,
  } satisfies AccountingLedgerMember
}

export async function removeAccountingLedgerMember(
  supabase: SupabaseClient,
  userId: string,
  ledgerId: string,
  memberUserId: string
) {
  const ledger = await getLedgerRow(supabase, ledgerId)
  const role = getRole(ledger, userId)
  if (role !== "owner" && memberUserId !== userId) {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "你无权移除该成员")
  }
  if (ledger.owner_user_id === memberUserId) {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "账本所有者不能退出账本")
  }
  const { error } = await supabase
    .from("accounting_ledger_members")
    .delete()
    .eq("ledger_id", ledgerId)
    .eq("user_id", memberUserId)
  if (error) throw new Error("移除账本成员失败，请稍后再试")
}

export async function createAccountingLedgerInvite(
  supabase: SupabaseClient,
  userId: string,
  ledgerId: string,
  role: AccountingLedgerMemberRole
): Promise<CreateLedgerInviteResponse> {
  const ledger = await getLedgerRow(supabase, ledgerId)
  if (getRole(ledger, userId) !== "owner") {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "只有账本所有者可以创建邀请")
  }

  const token = randomBytes(32).toString("base64url")
  const tokenHash = createHash("sha256").update(token).digest()
  const expiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
  const { data, error } = await supabase
    .from("accounting_ledger_invites")
    .insert({
      ledger_id: ledgerId,
      token_hash: `\\x${tokenHash.toString("hex")}`,
      role,
      created_by: userId,
      expires_at: expiresAt,
    })
    .select("id,role,expires_at,accepted_at,revoked_at,created_at")
    .single()
  if (error) throw new Error("创建邀请失败，请稍后再试")

  return {
    invite: mapInvite(data as InviteRow),
    invitePath: `/invite/accounting/${token}`,
  }
}

export async function revokeAccountingLedgerInvite(
  supabase: SupabaseClient,
  userId: string,
  ledgerId: string,
  inviteId: string
) {
  const ledger = await getLedgerRow(supabase, ledgerId)
  if (getRole(ledger, userId) !== "owner") {
    throw new AccountingLedgerError("LEDGER_FORBIDDEN", "只有账本所有者可以撤销邀请")
  }
  const { error } = await supabase
    .from("accounting_ledger_invites")
    .update({ revoked_at: new Date().toISOString() })
    .eq("ledger_id", ledgerId)
    .eq("id", inviteId)
    .is("accepted_at", null)
  if (error) throw new Error("撤销邀请失败，请稍后再试")
}

export async function acceptAccountingLedgerInvite(
  supabase: SupabaseClient,
  token: string,
  displayName: string
) {
  const { data, error } = await supabase.rpc("accept_accounting_ledger_invite", {
    p_token: token,
    p_display_name: displayName,
  })
  if (!error) return String(data)

  const code = ["INVITE_INVALID", "INVITE_REVOKED", "INVITE_USED", "INVITE_EXPIRED"].find(
    (candidate) => error.message.includes(candidate)
  )
  if (code === "INVITE_REVOKED") {
    throw new AccountingLedgerError(code, "这个邀请已被撤销")
  }
  if (code === "INVITE_USED") {
    throw new AccountingLedgerError(code, "这个邀请已经使用过了")
  }
  if (code === "INVITE_EXPIRED") {
    throw new AccountingLedgerError(code, "这个邀请已经过期")
  }
  throw new AccountingLedgerError("INVITE_INVALID", "邀请链接无效")
}
