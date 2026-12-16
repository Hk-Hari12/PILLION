import { Ban, CheckCircle2, Clock, Flag, XCircle } from 'lucide-react';
import type { BookingStatus, RideStatus } from '../../shared/types';

type AnyStatus = RideStatus | BookingStatus | 'SUSPENDED' | 'VERIFIED';

const CONFIG: Record<AnyStatus, { label: string; colorClass: string; Icon: typeof CheckCircle2 }> = {
  ACTIVE: {
    label: 'Active',
    colorClass: 'text-[#12897C] dark:text-[#4AD7C8]',
    Icon: CheckCircle2,
  },
  FULL: {
    label: 'Full',
    colorClass: 'text-amber-700 dark:text-[#F4B942]',
    Icon: Clock,
  },
  COMPLETED: {
    label: 'Completed',
    colorClass: 'text-[#102B3F] dark:text-slate-200',
    Icon: Flag,
  },
  CANCELLED: {
    label: 'Cancelled',
    colorClass: 'text-slate-500 dark:text-slate-400',
    Icon: XCircle,
  },
  PENDING: {
    label: 'Pending approval',
    colorClass: 'text-amber-700 dark:text-[#F4B942]',
    Icon: Clock,
  },
  ACCEPTED: {
    label: 'Confirmed',
    colorClass: 'text-[#12897C] dark:text-[#4AD7C8]',
    Icon: CheckCircle2,
  },
  REJECTED: {
    label: 'Declined',
    colorClass: 'text-red-600 dark:text-red-400',
    Icon: Ban,
  },
  SUSPENDED: {
    label: 'Suspended',
    colorClass: 'text-red-600 dark:text-red-400',
    Icon: Ban,
  },
  VERIFIED: {
    label: 'Active',
    colorClass: 'text-[#12897C] dark:text-[#4AD7C8]',
    Icon: CheckCircle2,
  },
};

export function StatusText({ status }: { status: AnyStatus }) {
  const { label, colorClass, Icon } = CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 text-xs font-semibold whitespace-nowrap ${colorClass}`}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{label}</span>
    </span>
  );
}
