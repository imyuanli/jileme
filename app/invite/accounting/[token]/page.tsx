import { AccountingInviteAccept } from "@/components/accounting/accounting-invite-accept"
import { getCurrentUser } from "@/lib/server/auth"

export default async function AccountingInvitePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const [{ token }, user] = await Promise.all([params, getCurrentUser()])

  return (
    <main className="relative flex min-h-svh items-center justify-center overflow-hidden bg-background px-5 py-10">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_20%_10%,color-mix(in_oklab,var(--primary)_16%,transparent),transparent_36%),radial-gradient(circle_at_80%_80%,color-mix(in_oklab,var(--muted-foreground)_10%,transparent),transparent_34%)]" />
      <div className="relative">
        <AccountingInviteAccept token={token} signedIn={Boolean(user)} />
      </div>
    </main>
  )
}
