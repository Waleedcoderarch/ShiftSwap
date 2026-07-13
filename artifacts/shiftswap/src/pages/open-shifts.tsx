import { useWorkplace } from "@/hooks/use-workplace";
import { useListOpenShifts, useClaimSwapRequest, useListSwapRequests } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format, parseISO } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Clock, PlusCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function OpenShifts() {
  const { activeWorkplaceId } = useWorkplace();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: openShifts, isLoading } = useListOpenShifts(
    { workplaceId: activeWorkplaceId! },
    { query: { enabled: !!activeWorkplaceId } }
  );

  const { data: swapRequests } = useListSwapRequests(
    { workplaceId: activeWorkplaceId!, status: "pending" },
    { query: { enabled: !!activeWorkplaceId } }
  );

  const claimMutation = useClaimSwapRequest({
    mutation: {
      onSuccess: () => {
        toast({ title: "Shift claimed successfully" });
        queryClient.invalidateQueries();
      },
      onError: () => {
        toast({ title: "Failed to claim shift", variant: "destructive" });
      }
    }
  });

  function handleClaim(shiftId: number) {
    const matchingRequest = swapRequests?.find(r => r.shiftId === shiftId);
    if (matchingRequest) {
      claimMutation.mutate({ requestId: matchingRequest.id });
    } else {
      toast({ title: "No swap request found for this shift", variant: "destructive" });
    }
  }

  if (!activeWorkplaceId) {
    return <div className="p-8 text-center text-muted-foreground">Select a workplace</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Open Shifts</h1>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : openShifts && openShifts.length > 0 ? (
        <div className="grid gap-4">
          {openShifts.map((shift) => (
            <Card key={shift.id} className="border-none shadow-sm hover:shadow-md transition-shadow">
              <CardContent className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-lg">{format(parseISO(shift.date), 'EEEE, MMM d')}</span>
                    <span className="px-2 py-0.5 rounded-full bg-primary/10 text-primary text-xs font-semibold uppercase tracking-wider">
                      {shift.role}
                    </span>
                  </div>
                  <div className="flex items-center text-muted-foreground gap-2">
                    <Clock className="w-4 h-4" />
                    <span>{shift.startTime} - {shift.endTime}</span>
                  </div>
                  {shift.notes && (
                    <p className="text-sm mt-2">{shift.notes}</p>
                  )}
                </div>
                <Button
                  onClick={() => handleClaim(shift.id)}
                  disabled={claimMutation.isPending}
                  className="w-full sm:w-auto gap-2"
                >
                  <PlusCircle className="w-4 h-4" />
                  Claim Shift
                </Button>
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed bg-transparent">
          <CardContent className="p-12 flex flex-col items-center justify-center text-muted-foreground">
            <PlusCircle className="w-12 h-12 mb-4 opacity-20" />
            <h3 className="text-lg font-medium text-foreground mb-1">No open shifts</h3>
            <p>There are no shifts available to claim right now.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
