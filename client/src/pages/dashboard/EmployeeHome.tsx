import { useAuth } from "@/hooks/use-auth";
import { useShifts } from "@/hooks/use-shifts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, isSameDay } from "date-fns";
import { Calendar, Clock, MapPin } from "lucide-react";

export default function EmployeeHome() {
  const { user } = useAuth();
  const { shifts } = useShifts({ userId: String(user?.id) });

  const upcomingShifts = shifts?.filter(s => new Date(s.startTime) >= new Date())
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());

  const nextShift = upcomingShifts?.[0];

  return (
    <div className="space-y-8 animate-in max-w-5xl mx-auto">
      <div>
        <h2 className="text-3xl font-bold font-display tracking-tight text-foreground">
          Hello, {user?.name.split(' ')[0]}
        </h2>
        <p className="text-muted-foreground mt-2">Here is your upcoming schedule.</p>
      </div>

      {nextShift && (
        <Card className="bg-primary text-primary-foreground border-none shadow-xl shadow-primary/20">
          <CardContent className="p-8">
            <h3 className="text-lg font-medium opacity-90 mb-4">Up Next</h3>
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
              <div>
                <p className="text-5xl font-bold font-display mb-2">
                  {format(new Date(nextShift.startTime), "EEEE")}
                </p>
                <p className="text-2xl opacity-90">
                  {format(new Date(nextShift.startTime), "MMMM do")}
                </p>
              </div>
              <div className="bg-white/10 backdrop-blur-sm rounded-xl p-4 min-w-[200px]">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="h-5 w-5" />
                  <span className="font-semibold text-lg">
                    {format(new Date(nextShift.startTime), "h:mm a")} - {format(new Date(nextShift.endTime), "h:mm a")}
                  </span>
                </div>
                <div className="flex items-center gap-2 opacity-80 text-sm">
                  <MapPin className="h-4 w-4" />
                  <span>Main Office</span>
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      <h3 className="text-xl font-semibold mt-8 mb-4 flex items-center gap-2">
        <Calendar className="h-5 w-5 text-primary" />
        Upcoming Shifts
      </h3>
      
      <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
        {upcomingShifts?.slice(1).map((shift) => (
          <Card key={shift.id} className="hover:shadow-md transition-shadow border-border">
            <CardContent className="p-6">
              <div className="flex justify-between items-start mb-4">
                <div className="font-bold text-lg text-foreground">
                  {format(new Date(shift.startTime), "MMM d")}
                </div>
                <div className="text-xs font-medium px-2 py-1 bg-secondary rounded text-secondary-foreground">
                  {format(new Date(shift.startTime), "EEE")}
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-muted-foreground">
                  <Clock className="h-4 w-4" />
                  <span className="text-sm">
                    {format(new Date(shift.startTime), "h:mm a")} - {format(new Date(shift.endTime), "h:mm a")}
                  </span>
                </div>
                <div className="text-sm font-medium text-primary">
                  {((new Date(shift.endTime).getTime() - new Date(shift.startTime).getTime()) / (1000 * 60 * 60)).toFixed(1)} hrs
                </div>
              </div>
            </CardContent>
          </Card>
        ))}
        
        {(!upcomingShifts || upcomingShifts.length <= 1) && (
          <div className="col-span-full py-12 text-center border-2 border-dashed rounded-xl text-muted-foreground">
            No other upcoming shifts scheduled.
          </div>
        )}
      </div>
    </div>
  );
}
