import { useUsers } from "@/hooks/use-users";
import { useShifts } from "@/hooks/use-shifts";
import { StatCard } from "@/components/ui/StatCard";
import { Users, Calendar, DollarSign, Clock, ArrowRight } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";

export default function AdminOverview() {
  const { users } = useUsers();
  const { shifts } = useShifts();

  const activeEmployees = users?.filter(u => u.isActive).length || 0;
  
  // Calculate total scheduled hours
  const totalHours = shifts?.reduce((acc, shift) => {
    const start = new Date(shift.startTime).getTime();
    const end = new Date(shift.endTime).getTime();
    return acc + (end - start) / (1000 * 60 * 60);
  }, 0) || 0;

  // Estimate cost (simplified)
  const estimatedCost = shifts?.reduce((acc, shift) => {
    const user = users?.find(u => u.id === shift.userId);
    const rate = Number(user?.hourlyRate || 0);
    const hours = (new Date(shift.endTime).getTime() - new Date(shift.startTime).getTime()) / (1000 * 60 * 60);
    return acc + (rate * hours);
  }, 0) || 0;

  return (
    <div className="space-y-8 animate-in">
      <div>
        <h2 className="text-3xl font-bold font-display tracking-tight text-foreground">Dashboard</h2>
        <p className="text-muted-foreground mt-2">Welcome back to your command center.</p>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
        <StatCard
          title="Active Staff"
          value={activeEmployees}
          icon={Users}
          trend="+2"
          trendUp={true}
        />
        <StatCard
          title="Scheduled Hours"
          value={Math.round(totalHours)}
          icon={Clock}
          trend="+12%"
          trendUp={true}
        />
        <StatCard
          title="Projected Cost"
          value={`$${Math.round(estimatedCost).toLocaleString()}`}
          icon={DollarSign}
          trend="-5%"
          trendUp={true}
        />
        <StatCard
          title="Upcoming Shifts"
          value={shifts?.filter(s => new Date(s.startTime) > new Date()).length || 0}
          icon={Calendar}
        />
      </div>

      <div className="grid gap-8 md:grid-cols-2">
        <Card className="col-span-1 shadow-sm border-border">
          <CardHeader className="flex flex-row items-center justify-between">
            <CardTitle>Recent Activity</CardTitle>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/admin/schedule">View Schedule <ArrowRight className="ml-2 h-4 w-4" /></Link>
            </Button>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {shifts?.slice(0, 5).map((shift) => {
                const user = users?.find(u => u.id === shift.userId);
                return (
                  <div key={shift.id} className="flex items-center justify-between p-3 bg-secondary/30 rounded-lg border border-border/50">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center text-primary text-xs font-bold">
                        {user?.name.substring(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-sm font-medium">{user?.name}</p>
                        <p className="text-xs text-muted-foreground">{new Date(shift.startTime).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="text-sm font-medium">
                      {new Date(shift.startTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})} - {new Date(shift.endTime).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'})}
                    </div>
                  </div>
                );
              })}
              {(!shifts || shifts.length === 0) && (
                <div className="text-center py-8 text-muted-foreground">No recent activity</div>
              )}
            </div>
          </CardContent>
        </Card>

        <Card className="col-span-1 shadow-sm border-border">
          <CardHeader>
            <CardTitle>Quick Actions</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-2 gap-4">
            <Button className="h-24 flex flex-col items-center justify-center gap-2 bg-blue-50 text-blue-700 hover:bg-blue-100 border-blue-200" variant="outline" asChild>
              <Link href="/admin/employees">
                <Users className="h-6 w-6" />
                Add Employee
              </Link>
            </Button>
            <Button className="h-24 flex flex-col items-center justify-center gap-2 bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border-emerald-200" variant="outline" asChild>
              <Link href="/admin/schedule">
                <Calendar className="h-6 w-6" />
                Create Shift
              </Link>
            </Button>
            <Button className="h-24 flex flex-col items-center justify-center gap-2 bg-purple-50 text-purple-700 hover:bg-purple-100 border-purple-200" variant="outline" asChild>
              <Link href="/admin/payroll">
                <DollarSign className="h-6 w-6" />
                Run Payroll
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
