import { useWorkplace } from "@/hooks/use-workplace";
import { useGetDashboard } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format } from "date-fns";
import { Link } from "wouter";
import { Clock, Users, CalendarSync, PlusCircle, AlertCircle, Building2 } from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { activeWorkplaceId } = useWorkplace();

  const { data: dashboard, isLoading } = useGetDashboard(
    { workplaceId: activeWorkplaceId! },
    { query: { enabled: !!activeWorkplaceId } }
  );

  if (!activeWorkplaceId) {
    return (
      <div className="flex flex-col items-center justify-center h-[60vh]">
        <Building2 className="w-12 h-12 text-muted-foreground mb-4" />
        <h2 className="text-xl font-semibold mb-2">No Workplace Selected</h2>
        <p className="text-muted-foreground mb-4">Select or join a workplace to view your dashboard.</p>
        <Link href="/workplaces" className="inline-flex items-center justify-center whitespace-nowrap rounded-md text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring disabled:pointer-events-none disabled:opacity-50 bg-primary text-primary-foreground shadow hover:bg-primary/90 h-9 px-4 py-2">
          Manage Workplaces
        </Link>
      </div>
    );
  }

  if (isLoading) {
    return (
      <div className="space-y-6">
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-32 w-full" />)}
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Overview</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">My Shifts This Week</CardTitle>
            <Clock className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard?.myShiftsThisWeek ?? 0}</div>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Open Shifts</CardTitle>
            <PlusCircle className="w-4 h-4 text-primary" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard?.openShiftsCount ?? 0}</div>
            <Link href="/open-shifts" className="text-xs text-primary hover:underline mt-1 block">View open shifts</Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Pending Swaps</CardTitle>
            <CalendarSync className="w-4 h-4 text-orange-500" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard?.pendingApprovalsCount ?? 0}</div>
            <Link href="/swap-requests" className="text-xs text-orange-500 hover:underline mt-1 block">View requests</Link>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">Team Size</CardTitle>
            <Users className="w-4 h-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{dashboard?.teamSize ?? 0}</div>
            <Link href="/workplaces" className="text-xs text-muted-foreground hover:underline mt-1 block">View team</Link>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Upcoming Shifts</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard?.upcomingShifts && dashboard.upcomingShifts.length > 0 ? (
              <div className="space-y-4">
                {dashboard.upcomingShifts.slice(0, 5).map(shift => (
                  <div key={shift.id} className="flex justify-between items-center border-b pb-4 last:border-0 last:pb-0">
                    <div>
                      <p className="font-medium">{format(new Date(shift.date), 'EEEE, MMM d')}</p>
                      <p className="text-sm text-muted-foreground">{shift.startTime} - {shift.endTime}</p>
                    </div>
                    <div className="text-sm px-2 py-1 bg-secondary rounded-md">
                      {shift.role}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <Clock className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No upcoming shifts</p>
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="col-span-1">
          <CardHeader>
            <CardTitle>Swap Requests Needing Action</CardTitle>
          </CardHeader>
          <CardContent>
            {dashboard?.pendingSwapRequests && dashboard.pendingSwapRequests.length > 0 ? (
              <div className="space-y-4">
                {dashboard.pendingSwapRequests.slice(0, 5).map(req => (
                  <div key={req.id} className="flex justify-between items-center border-b pb-4 last:border-0 last:pb-0">
                    <div>
                      <p className="font-medium">
                        {req.type === 'drop' ? 'Shift Drop' : 'Shift Swap'}
                      </p>
                      <p className="text-sm text-muted-foreground">Requested by {req.requesterName ?? 'Someone'}</p>
                    </div>
                    <Link href="/swap-requests" className="text-sm text-primary hover:underline">
                      Review
                    </Link>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-8 text-muted-foreground">
                <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-50" />
                <p>No pending swap requests</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
