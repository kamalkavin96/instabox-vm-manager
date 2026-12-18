import { BadgeCheck, ShieldCheck, ShieldAlert, Crown, Circle, CreditCard, KeyRound } from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import type { HuggingFaceAccount } from '../types/account.types';

export function PlanBadge({ account }: { account: HuggingFaceAccount }) {
  return <Badge variant="outline" className={`whitespace-nowrap gap-1 ${account.isPro === true ? 'border-amber-500/30 bg-amber-500/10 text-amber-600 dark:text-amber-400' : 'bg-muted/50 text-muted-foreground'}`}>
    {account.isPro === true ? <Crown className="size-3.5"/> : <Circle className="size-3"/>}
    {account.isPro === true ? 'PRO' : account.isPro === false ? 'Free' : 'Unknown'}
  </Badge>;
}
export function VerificationBadge({ account }: { account: HuggingFaceAccount }) {
  return <Badge variant="outline" className={`gap-1 whitespace-nowrap ${account.emailVerified === true ? 'border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400' : account.emailVerified === false ? 'border-amber-500/25 text-amber-600 dark:text-amber-400' : 'text-muted-foreground'}`}>
    {account.emailVerified === true ? <BadgeCheck className="size-3.5"/> : <ShieldAlert className="size-3.5"/>}
    {account.emailVerified === true ? 'Verified' : account.emailVerified === false ? 'Unverified' : 'Unknown'}
  </Badge>;
}
export function AccessBadge({ account }: { account: HuggingFaceAccount }) {
  const role = account.tokenRole?.toLowerCase();
  return <Badge variant="outline" className={`whitespace-nowrap gap-1 ${role === 'write' ? 'border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400' : 'bg-muted/50'}`}>
    {role === 'write' ? <ShieldCheck className="size-3.5"/> : <KeyRound className="size-3.5"/>}
    {account.tokenRole || 'Unknown'}
  </Badge>;
}
export function BillingBadge({ account }: { account: HuggingFaceAccount }) {
  return <Badge variant="outline" className="gap-1 whitespace-nowrap"><CreditCard className="size-3.5"/>{account.billingMode || (account.canPay === false ? 'Not enabled' : account.canPay === true ? 'Enabled' : 'Unknown')}</Badge>;
}
