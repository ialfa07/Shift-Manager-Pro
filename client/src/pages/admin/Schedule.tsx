import { useState } from "react";
import { useShifts } from "@/hooks/use-shifts";
import { useUsers } from "@/hooks/use-users";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Calendar } from "@/components/ui/calendar";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Plus, Clock, User } from "lucide-react";
import { format } from "date-fns";

export default function Schedule() {
  const [selectedDate, setSelectedDate] = useState<Date | undefined>(new Date());
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const { shifts, createShift, isCreating } = useShifts();
  const { users } = useUsers();

  const [formData, setFormData] = useState({
    userId: "",
    startTime: "09:00",
    endTime: "17:00",
  });

  const selectedShifts = shifts?.filter(shift => 
    selectedDate && 
    new Date(shift.startTime).toDateString() === selectedDate.toDateString()
  );

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedDate || !formData.userId) return;

    // Construct Date objects
    const [startH, startM] = formData.startTime.split(":");
    const [endH, endM] = formData.endTime.split(":");

    const startDate = new Date(selectedDate);
    startDate.setHours(parseInt(startH), parseInt(startM));

    const endDate = new Date(selectedDate);
    endDate.setHours(parseInt(endH), parseInt(endM));

    createShift({
      userId: parseInt(formData.userId),
      startTime: startDate,
      endTime: endDate,
      status: "scheduled"
    }, {
      onSuccess: () => {
        setIsDialogOpen(false);
        setFormData({ ...formData, userId: "" });
      }
    });
  };

  return (
    <div className="space-y-8 animate-in h-[calc(100vh-4rem)]">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-3xl font-bold font-display tracking-tight text-foreground">Schedule</h2>
          <p className="text-muted-foreground mt-2">Manage shifts and coverage.</p>
        </div>
        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-primary shadow-lg shadow-primary/25">
              <Plus className="mr-2 h-4 w-4" /> Add Shift
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Schedule Shift for {selectedDate ? format(selectedDate, 'MMM d, yyyy') : ''}</DialogTitle>
            </DialogHeader>
            <form onSubmit={handleSubmit} className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Employee</Label>
                <Select
                  value={formData.userId}
                  onValueChange={(val) => setFormData({ ...formData, userId: val })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select employee" />
                  </SelectTrigger>
                  <SelectContent>
                    {users?.filter(u => u.isActive && u.role === 'employee').map(user => (
                      <SelectItem key={user.id} value={String(user.id)}>{user.name}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Start Time</Label>
                  <Input 
                    type="time" 
                    value={formData.startTime}
                    onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                  />
                </div>
                <div className="space-y-2">
                  <Label>End Time</Label>
                  <Input 
                    type="time" 
                    value={formData.endTime}
                    onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                  />
                </div>
              </div>
              <Button type="submit" className="w-full" disabled={isCreating}>
                {isCreating ? "Scheduling..." : "Create Shift"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 h-full">
        <Card className="col-span-1 shadow-sm border-border">
          <CardHeader>
            <CardTitle>Select Date</CardTitle>
          </CardHeader>
          <CardContent className="flex justify-center">
            <Calendar
              mode="single"
              selected={selectedDate}
              onSelect={setSelectedDate}
              className="rounded-md border shadow-sm"
            />
          </CardContent>
        </Card>

        <Card className="col-span-1 lg:col-span-2 shadow-sm border-border flex flex-col">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-primary" />
              Shifts for {selectedDate ? format(selectedDate, "EEEE, MMMM do") : "Selected Date"}
            </CardTitle>
          </CardHeader>
          <CardContent className="flex-1 overflow-auto">
            {!selectedShifts || selectedShifts.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-muted-foreground border-2 border-dashed border-border rounded-xl p-8">
                <Calendar className="h-12 w-12 mb-4 opacity-20" />
                <p>No shifts scheduled for this day.</p>
                <Button 
                  variant="link" 
                  onClick={() => setIsDialogOpen(true)}
                  className="mt-2 text-primary"
                >
                  Schedule one now
                </Button>
              </div>
            ) : (
              <div className="space-y-4">
                {selectedShifts.map((shift) => {
                  const user = users?.find(u => u.id === shift.userId);
                  const startTime = new Date(shift.startTime);
                  const endTime = new Date(shift.endTime);
                  const duration = (endTime.getTime() - startTime.getTime()) / (1000 * 60 * 60);

                  return (
                    <div 
                      key={shift.id} 
                      className="group flex items-center justify-between p-4 rounded-xl border border-border bg-card hover:border-primary/50 hover:shadow-md transition-all duration-200"
                    >
                      <div className="flex items-center gap-4">
                        <div className="h-10 w-10 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                          {user?.name?.[0]}
                        </div>
                        <div>
                          <h4 className="font-semibold text-foreground">{user?.name}</h4>
                          <div className="flex items-center gap-2 text-sm text-muted-foreground">
                            <span>{user?.title || "Employee"}</span>
                            <span>•</span>
                            <span>{duration} hrs</span>
                          </div>
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="font-mono font-medium text-foreground bg-secondary px-3 py-1 rounded-md">
                          {format(startTime, "h:mm a")} - {format(endTime, "h:mm a")}
                        </div>
                        <p className="text-xs text-muted-foreground mt-1 capitalize">{shift.status}</p>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
