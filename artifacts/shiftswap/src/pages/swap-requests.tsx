import { useWorkplace } from "@/hooks/use-workplace";
import { useListSwapRequests, useApproveSwapRequest, useDenySwapRequest } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format, parseISO } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Shuffle, CheckCircle, XCircle } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";

export default function SwapRequests() {
  const { activeWorkplaceId } = useWorkplace();
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const { data: requests, isLoading } = useListSwapRequests(
    { workplaceId: activeWorkplaceId! },
    { query: { enabled: !!activeWorkplaceId } }
  );

  const approveMutation = useApproveSwapRequest();
  const denyMutation = useDenySwapRequest();

  const handleApprove = (id: number) => {
    approveMutation.mutate({ requestId: id }, {
      onSuccess: () => {
        toast({ title: "Request approved" });
        queryClient.invalidateQueries({ queryKey: ['/api/swap-requests', { workplaceId: activeWorkplaceId }] });
      }
    });
  };

  const handleDeny = (id: number) => {
    denyMutation.mutate({ requestId: id }, {
      onSuccess: () => {
        toast({ title: "Request denied" });
        queryClient.invalidateQueries({ queryKey: ['/api/swap-requests', { workplaceId: activeWorkplaceId }] });
      }
    });
  };

  if (!activeWorkplaceId) {
    return <div className="p-8 text-center text-muted-foreground">Select a workplace</div>;
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Swap Requests</h1>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full" />)}
        </div>
      ) : requests && requests.length > 0 ? (
        <div className="grid gap-4">
          {requests.map((req) => (
            <Card key={req.id} className="border-none shadow-sm">
              <CardContent className="p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <Badge variant={req.type === 'swap' ? 'default' : 'secondary'} className="uppercase">
                      {req.type}
                    </Badge>
                    <span className="font-semibold">{req.requesterName}</span>
                    <span className="text-muted-foreground">wants to {req.type === 'drop' ? 'drop' : 'swap'}</span>
                  </div>
                  
                  {req.shift && (
                    <div className="bg-muted/50 p-3 rounded-md text-sm">
                      <span className="font-medium">{format(parseISO(req.shift.date), 'MMM d, yyyy')}</span>
                      <span className="mx-2 text-muted-foreground">•</span>
                      <span>{req.shift.startTime} - {req.shift.endTime}</span>
                      <span className="mx-2 text-muted-foreground">•</span>
                      <span className="text-muted-foreground">{req.shift.role}</span>
                    </div>
                  )}

                  {req.reason && <p className="text-sm text-muted-foreground">Reason: {req.reason}</p>}
                  
                  <div className="text-xs text-muted-foreground uppercase tracking-wider font-semibold">
                    Status: <span className={
                      req.status === 'pending' ? 'text-orange-500' :
                      req.status === 'approved' ? 'text-green-500' :
                      req.status === 'denied' ? 'text-red-500' : ''
                    }>{req.status}</span>
                  </div>
                </div>

                {req.status === 'pending' && (
                  <div className="flex gap-2 w-full md:w-auto">
                    <Button 
                      variant="outline" 
                      className="flex-1 md:flex-none border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700 dark:border-red-900/50 dark:hover:bg-red-900/20"
                      onClick={() => handleDeny(req.id)}
                      disabled={denyMutation.isPending}
                    >
                      <XCircle className="w-4 h-4 mr-2" /> Deny
                    </Button>
                    <Button 
                      className="flex-1 md:flex-none bg-green-600 hover:bg-green-700 text-white"
                      onClick={() => handleApprove(req.id)}
                      disabled={approveMutation.isPending}
                    >
                      <CheckCircle className="w-4 h-4 mr-2" /> Approve
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </div>
      ) : (
        <Card className="border-dashed bg-transparent">
          <CardContent className="p-12 flex flex-col items-center justify-center text-muted-foreground">
            <Shuffle className="w-12 h-12 mb-4 opacity-20" />
            <h3 className="text-lg font-medium text-foreground mb-1">No active requests</h3>
            <p>All shift swaps and drops are resolved.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
