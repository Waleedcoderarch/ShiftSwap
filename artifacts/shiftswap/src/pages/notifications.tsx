import { useListNotifications, useMarkAllNotificationsRead } from "@workspace/api-client-react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { format, parseISO } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Bell, Check, Info } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

export default function Notifications() {
  const queryClient = useQueryClient();
  
  const { data: notifications, isLoading } = useListNotifications();
  const markAllReadMutation = useMarkAllNotificationsRead();

  const handleMarkAllRead = () => {
    markAllReadMutation.mutate(undefined, {
      onSuccess: () => {
        queryClient.invalidateQueries({ queryKey: ['/api/notifications'] });
      }
    });
  };

  const unreadCount = notifications?.filter(n => !n.isRead).length || 0;

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Notifications</h1>
          <p className="text-muted-foreground mt-1">Stay updated on your schedule and requests.</p>
        </div>
        {unreadCount > 0 && (
          <Button variant="outline" size="sm" onClick={handleMarkAllRead} disabled={markAllReadMutation.isPending}>
            <Check className="w-4 h-4 mr-2" /> Mark all read
          </Button>
        )}
      </div>

      {isLoading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-20 w-full" />)}
        </div>
      ) : notifications && notifications.length > 0 ? (
        <div className="space-y-3">
          {notifications.map((notif) => (
            <div 
              key={notif.id} 
              className={`flex items-start gap-4 p-4 rounded-xl border ${notif.isRead ? 'bg-background opacity-75' : 'bg-primary/5 border-primary/20 shadow-sm'}`}
            >
              <div className={`mt-1 p-2 rounded-full ${notif.isRead ? 'bg-secondary text-muted-foreground' : 'bg-primary text-primary-foreground'}`}>
                <Bell className="w-4 h-4" />
              </div>
              <div className="flex-1">
                <p className={`text-sm ${notif.isRead ? 'text-muted-foreground' : 'font-medium text-foreground'}`}>
                  {notif.message}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {format(parseISO(notif.createdAt), 'MMM d, h:mm a')}
                </p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <Card className="border-dashed bg-transparent">
          <CardContent className="p-12 flex flex-col items-center justify-center text-muted-foreground">
            <Info className="w-12 h-12 mb-4 opacity-20" />
            <h3 className="text-lg font-medium text-foreground mb-1">All caught up</h3>
            <p>You don't have any notifications right now.</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}
