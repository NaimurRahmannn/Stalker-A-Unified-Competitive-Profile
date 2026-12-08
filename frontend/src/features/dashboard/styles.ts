import type { MetricAccent, WidgetAccent } from "./types";

type MetricAccentStyle = {
  icon: string;
  iconBg: string;
  barBg: string;
};

type AchievementAccentStyle = {
  icon: string;
  iconBg: string;
  badge: string;
  border: string;
};

type WidgetAccentStyle = {
  icon: string;
  iconBg: string;
};

export const metricAccentStyles: Record<MetricAccent, MetricAccentStyle> = {
  green: {
    icon: "text-emerald-600",
    iconBg: "bg-emerald-50",
    barBg: "bg-emerald-50",
  },
  blue: {
    icon: "text-blue-600",
    iconBg: "bg-blue-50",
    barBg: "bg-blue-50",
  },
  purple: {
    icon: "text-violet-600",
    iconBg: "bg-violet-50",
    barBg: "bg-violet-50",
  },
  orange: {
    icon: "text-orange-600",
    iconBg: "bg-orange-50",
    barBg: "bg-orange-50",
  },
  cyan: {
    icon: "text-[#087EA4]",
    iconBg: "bg-[#E8F8FE]",
    barBg: "bg-[#E8F8FE]",
  },
};

export const dashboardCardSurface =
  "ui-card";

export const achievementAccentStyles: Record<
  MetricAccent,
  AchievementAccentStyle
> = {
  green: {
    icon: "text-emerald-600",
    iconBg: "bg-emerald-50",
    badge: "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200",
    border: "hover:border-emerald-100",
  },
  blue: {
    icon: "text-blue-600",
    iconBg: "bg-blue-50",
    badge: "bg-blue-50 text-blue-700 ring-1 ring-blue-200",
    border: "hover:border-blue-100",
  },
  purple: {
    icon: "text-violet-600",
    iconBg: "bg-violet-50",
    badge: "bg-violet-50 text-violet-700 ring-1 ring-violet-200",
    border: "hover:border-violet-100",
  },
  orange: {
    icon: "text-orange-600",
    iconBg: "bg-orange-50",
    badge: "bg-orange-50 text-orange-700 ring-1 ring-orange-200",
    border: "hover:border-orange-100",
  },
  cyan: {
    icon: "text-[#087EA4]",
    iconBg: "bg-[#E8F8FE]",
    badge: "bg-[#E8F8FE] text-[#087EA4] ring-1 ring-sky-200",
    border: "hover:border-sky-100",
  },
};

export const widgetAccentStyles: Record<WidgetAccent, WidgetAccentStyle> = {
  green: {
    icon: "text-emerald-600",
    iconBg: "bg-emerald-50",
  },
  blue: {
    icon: "text-blue-600",
    iconBg: "bg-blue-50",
  },
  purple: {
    icon: "text-violet-600",
    iconBg: "bg-violet-50",
  },
  orange: {
    icon: "text-orange-600",
    iconBg: "bg-orange-50",
  },
  cyan: {
    icon: "text-cyan-600",
    iconBg: "bg-cyan-50",
  },
  slate: {
    icon: "text-slate-600",
    iconBg: "bg-slate-50",
  },
};
