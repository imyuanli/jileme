import { DiceBearAvatar } from "@/components/dice-bear-avatar"
import { AvatarGroup, AvatarGroupCount } from "@/components/ui/avatar"
import { Skeleton } from "@/components/ui/skeleton"
import type { AccountingLedgerMemberPreview } from "@/types/accounting-ledgers"

type AccountingLedgerMemberAvatarsProps = {
  members: AccountingLedgerMemberPreview[]
  loading?: boolean
}

const visibleMemberCount = 3

export function AccountingLedgerMemberAvatars({
  members,
  loading = false,
}: AccountingLedgerMemberAvatarsProps) {
  if (loading) {
    return (
      <div className="flex -space-x-2" aria-label="正在加载账本成员">
        {Array.from({ length: visibleMemberCount }, (_, index) => (
          <Skeleton key={index} className="size-8 rounded-full ring-2 ring-background" />
        ))}
      </div>
    )
  }

  if (members.length === 0) return null

  const visibleMembers = members.slice(0, visibleMemberCount)
  const remainingCount = members.length - visibleMembers.length

  return (
    <AvatarGroup aria-label={`共 ${members.length} 位成员`}>
      {visibleMembers.map((member) => (
        <DiceBearAvatar key={member.userId} seed={member.displayName} />
      ))}
      {remainingCount > 0 ? (
        <AvatarGroupCount aria-label={`另有 ${remainingCount} 位成员`}>
          +{remainingCount}
        </AvatarGroupCount>
      ) : null}
    </AvatarGroup>
  )
}
