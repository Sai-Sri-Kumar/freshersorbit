import React from "react";
import { AlertCircle, ShieldCheck, Clock, CalendarX } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string;
  supporting: string;
  Icon: React.ComponentType<{ className?: string }>;
  bgClass: string;
  textClass: string;
}

const MetricCard: React.FC<MetricCardProps> = ({ title, value, supporting, Icon, bgClass, textClass }) => (
  <div className={`relative ${bgClass} ${textClass} rounded-md p-3 flex flex-col` }>
    <div className="flex justify-between items-start mb-2">
      <span className="text-sm font-medium">{title}</span>
      <Icon className="h-5 w-5 opacity-70" />
    </div>
    <span className="text-4xl font-bold leading-none mb-1">{value}</span>
    <span className="text-xs opacity-75">{supporting}</span>
  </div>
);

interface VerificationQueueMetricsProps {
  attentionCount: number;
  verificationCount: number;
  deadlineCount: number;
  expiredCount: number;
}

export const VerificationQueueMetrics: React.FC<VerificationQueueMetricsProps> = ({
  attentionCount,
  verificationCount,
  deadlineCount,
  expiredCount,
}) => (
  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-6">
    <MetricCard
      title="Jobs needing attention"
      value={attentionCount.toString()}
      supporting="Requires action"
      Icon={AlertCircle}
      bgClass="bg-forest"
      textClass="text-white"
    />
    <MetricCard
      title="Needs verification"
      value={verificationCount.toString()}
      supporting="Awaiting review"
      Icon={ShieldCheck}
      bgClass="bg-[#DCE6DA]"
      textClass="text-forest"
    />
    <MetricCard
      title="Deadline approaching"
      value={deadlineCount.toString()}
      supporting="Today and next 2 days"
      Icon={Clock}
      bgClass="bg-ivory"
      textClass="text-charcoal"
    />
    <MetricCard
      title="Expired jobs"
      value={expiredCount.toString()}
      supporting="Past deadline or expiry"
      Icon={CalendarX}
      bgClass="bg-[#F5E0DC]"
      textClass="text-charcoal"
    />
  </div>
);

export default VerificationQueueMetrics;
