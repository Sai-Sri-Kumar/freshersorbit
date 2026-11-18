import React from "react";
import { CheckCircle2, Clock, CalendarX, CalendarOff } from "lucide-react";

export type ExpiryFilterOption =
  | "All Jobs"
  | "Expiring Soon"
  | "Expired"
  | "Active"
  | "No Expiry Set";

interface MetricCardProps {
  title: string;
  value: number;
  supporting: string;
  Icon: React.ComponentType<{ className?: string }>;
  bgClass: string;
  textClass: string;
  badgeClass?: string;
  filterKey?: ExpiryFilterOption;
  isSelected?: boolean;
  onSelect?: (filter: ExpiryFilterOption) => void;
}

const MetricCard: React.FC<MetricCardProps> = ({
  title,
  value,
  supporting,
  Icon,
  bgClass,
  textClass,
  filterKey,
  isSelected,
  onSelect,
}) => {
  const isClickable = Boolean(filterKey && onSelect);

  return (
    <button
      type="button"
      onClick={() => filterKey && onSelect?.(filterKey)}
      disabled={!isClickable}
      className={`relative ${bgClass} ${textClass} rounded-lg p-4 sm:p-5 flex flex-col text-left transition-all duration-150 border ${
        isSelected
          ? "ring-2 ring-forest shadow-md border-forest"
          : "border-sand/70 hover:border-charcoal-muted/40 shadow-sm"
      } ${isClickable ? "cursor-pointer hover:-translate-y-0.5" : ""}`}
    >
      <div className="flex justify-between items-start mb-3">
        <span className="text-xs sm:text-sm font-semibold tracking-wide uppercase opacity-85">
          {title}
        </span>
        <div className="p-1.5 rounded-full bg-black/5">
          <Icon className="h-4 w-4 sm:h-5 sm:w-5 opacity-90" />
        </div>
      </div>
      <span className="text-3xl sm:text-4xl font-serif font-bold leading-none mb-1.5">
        {value}
      </span>
      <span className="text-xs opacity-80 leading-relaxed font-sans">
        {supporting}
      </span>
      {isSelected && (
        <span className="mt-2 text-[11px] font-medium tracking-wide uppercase text-forest font-sans">
          Active filter &bull; Click to reset
        </span>
      )}
    </button>
  );
};

interface ExpiryManagementMetricsProps {
  activeCount: number;
  expiringSoonCount: number;
  expiredCount: number;
  noExpiryCount: number;
  selectedFilter: ExpiryFilterOption;
  onSelectFilter: (filter: ExpiryFilterOption) => void;
}

export const ExpiryManagementMetrics: React.FC<ExpiryManagementMetricsProps> = ({
  activeCount,
  expiringSoonCount,
  expiredCount,
  noExpiryCount,
  selectedFilter,
  onSelectFilter,
}) => {
  const handleToggle = (filter: ExpiryFilterOption) => {
    if (selectedFilter === filter) {
      onSelectFilter("All Jobs");
    } else {
      onSelectFilter(filter);
    }
  };

  return (
    <div className="grid gap-3 sm:gap-4 grid-cols-2 lg:grid-cols-4 mt-6">
      <MetricCard
        title="Active Jobs"
        value={activeCount}
        supporting="Published & valid deadline/expiry"
        Icon={CheckCircle2}
        bgClass="bg-[#DCE6DA]"
        textClass="text-[#1A382B]"
        filterKey="Active"
        isSelected={selectedFilter === "Active"}
        onSelect={handleToggle}
      />
      <MetricCard
        title="Expiring Soon"
        value={expiringSoonCount}
        supporting="Deadline or listing expiry within 7 days"
        Icon={Clock}
        bgClass="bg-[#F8EDE7]"
        textClass="text-[#B66A45]"
        filterKey="Expiring Soon"
        isSelected={selectedFilter === "Expiring Soon"}
        onSelect={handleToggle}
      />
      <MetricCard
        title="Expired Jobs"
        value={expiredCount}
        supporting="Application deadline or listing expiry has passed"
        Icon={CalendarX}
        bgClass="bg-[#F5E0DC]"
        textClass="text-[#733514]"
        filterKey="Expired"
        isSelected={selectedFilter === "Expired"}
        onSelect={handleToggle}
      />
      <MetricCard
        title="No Expiry Set"
        value={noExpiryCount}
        supporting="No employer deadline or listing expiry"
        Icon={CalendarOff}
        bgClass="bg-[#E9E4D9]"
        textClass="text-[#343A35]"
        filterKey="No Expiry Set"
        isSelected={selectedFilter === "No Expiry Set"}
        onSelect={handleToggle}
      />
    </div>
  );
};

export default ExpiryManagementMetrics;

