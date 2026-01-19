import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  trend?: string;
  trendUp?: boolean;
  className?: string;
}

export function StatCard({ title, value, icon: Icon, trend, trendUp, className }: StatCardProps) {
  return (
    <div className={cn(
      "bg-card p-6 rounded-2xl border border-border shadow-sm hover:shadow-md transition-shadow",
      className
    )}>
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-muted-foreground">{title}</p>
          <h3 className="text-2xl font-bold mt-1 text-foreground font-display">{value}</h3>
        </div>
        <div className="p-3 bg-secondary rounded-xl text-primary">
          <Icon className="h-5 w-5" />
        </div>
      </div>
      {trend && (
        <div className={cn(
          "mt-4 text-xs font-medium flex items-center gap-1",
          trendUp ? "text-emerald-600" : "text-destructive"
        )}>
          <span>{trendUp ? "↑" : "↓"}</span>
          <span>{trend}</span>
          <span className="text-muted-foreground ml-1">vs last month</span>
        </div>
      )}
    </div>
  );
}
