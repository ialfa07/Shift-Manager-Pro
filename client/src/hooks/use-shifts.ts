import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl, type InsertShift } from "@shared/routes";
import { useToast } from "@/hooks/use-toast";

export function useShifts(filters?: { userId?: string; start?: string; end?: string }) {
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const queryString = filters ? "?" + new URLSearchParams(filters as Record<string, string>).toString() : "";

  const { data: shifts, isLoading } = useQuery({
    queryKey: [api.shifts.list.path, filters],
    queryFn: async () => {
      const res = await fetch(api.shifts.list.path + queryString);
      if (!res.ok) throw new Error("Failed to fetch shifts");
      // Manual parsing of dates since JSON returns strings
      const data = await res.json();
      return data.map((s: any) => ({
        ...s,
        startTime: new Date(s.startTime),
        endTime: new Date(s.endTime),
      }));
    },
  });

  const createShiftMutation = useMutation({
    mutationFn: async (data: InsertShift) => {
      const res = await fetch(api.shifts.create.path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error("Failed to create shift");
      return await res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.shifts.list.path] });
      toast({ title: "Shift Scheduled", description: "The shift has been added to the calendar." });
    },
  });

  return {
    shifts,
    isLoading,
    createShift: createShiftMutation.mutate,
    isCreating: createShiftMutation.isPending
  };
}
