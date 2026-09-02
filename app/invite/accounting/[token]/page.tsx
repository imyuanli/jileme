import type { Metadata } from "next"

import { AccountingInviteAccept } from "@/components/accounting/accounting-invite-accept"
import { getCurrentUser } from "@/lib/server/auth"

export const metadata: Metadata = {
  robots: {
    index: false,
    follow: false,
  },
}

export default async function AccountingInvitePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const [{ token }, user] = await Promise.all([params, getCurrentUser()])

  return (
    <main className="mx-auto flex min-h-svh w-full max-w-7xl items-center justify-center p-6">
      <AccountingInviteAccept token={token} signedIn={Boolean(user)} />
    </main>
  )
}
