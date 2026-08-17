import type { SupabaseClient } from "@supabase/supabase-js"

import type { AccountingHomeBlock, AccountingHomeTransaction } from "@/lib/api/home"

type AccountingHomeRow = {
  id: string
  type: "expense" | "income"
  amount_cents: number
  category: string
  note: string
}

const PAGE_SIZE = 1000

async function getAccountingRows(supabase: SupabaseClient, userId: string, dateKey: string) {
  const rows: AccountingHomeRow[] = []

  for (let offset = 0; ; offset += PAGE_SIZE) {
    const { data, error } = await supabase
      .from("accounting_transactions")
      .select("id,type,amount_cents,category,note,created_at")
      .eq("user_id", userId)
      .eq("occurred_on", dateKey)
      .order("created_at", { ascending: false })
      .range(offset, offset + PAGE_SIZE - 1)

    if (error) throw new Error("读取当日账单失败，请稍后再试")

    const page = data as AccountingHomeRow[]
    rows.push(...page)
    if (page.length < PAGE_SIZE) return rows
  }
}

function mapTransaction(row: AccountingHomeRow): AccountingHomeTransaction {
  return {
    id: row.id,
    type: row.type,
    amountCents: Number(row.amount_cents),
    category: row.category,
    note: row.note,
  }
}

export async function getAccountingHomeBlocks(
  supabase: SupabaseClient,
  userId: string,
  dateKey: string
): Promise<AccountingHomeBlock[]> {
  const rows = await getAccountingRows(supabase, userId, dateKey)
  if (rows.length === 0) return []

  const transactions = rows.map(mapTransaction)

  return [
    {
      id: `accounting-${dateKey}`,
      moduleId: "accounting",
      kind: "accounting-summary",
      slot: "records",
      order: 100,
      incomeCents: transactions
        .filter((transaction) => transaction.type === "income")
        .reduce((total, transaction) => total + transaction.amountCents, 0),
      expenseCents: transactions
        .filter((transaction) => transaction.type === "expense")
        .reduce((total, transaction) => total + transaction.amountCents, 0),
      transactionCount: transactions.length,
      transactions: transactions.slice(0, 3),
    },
  ]
}
