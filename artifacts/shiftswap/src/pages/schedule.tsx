import { useWorkplace } from "@/hooks/use-workplace";
import { useListShifts } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, parseISO, isSameDay } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import { useState } from "react";
import { Calendar as CalendarIcon, MapPin, User, Clock } from "lucide-react";
import { Badge } from "@/components/ui/badge";

export default function Schedule() {
  const { activeWorkplaceId } = useWorkplace();
  const [date, setDate] = useState<Date | undefined>(new Date());

  const { data: shifts, isLoading } = useListShifts(
    { workplaceId: activeWorkplaceId! }, 
    { query: { enabled: !!activeWorkplaceId } }
  );

  if (!activeWorkplaceId) {
    return <div className="p-8 text-center text-muted-foreground">Select a workplace to view schedule</div>;
  }

  const selectedDateShifts = shifts?.filter(shift => date && isSameDay(parseISO(shift.date), date)) || [];
  
  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex justify-between items-center">
        <h1 className="text-3xl font-bold tracking-tight">Schedule</h1>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1 border-none shadow-md">
          <CardContent className="p-4">
            <Calendar
              mode="single"
              selected={date}
              onSelect={setDate}
              className="rounded-md border mx-auto bg-card"
            />
          </CardContent>
        </Card>

        <Card className="col-span-1 md:col-span-2 border-none shadow-md">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarIcon className="w-5 h-5 text-primary" />
              {date ? format(date, 'EEEE, MMMM d') : 'Select a date'}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="space-y-4">
                {[1, 2, 3].map(i => <Skeleton key={i} className="h-24 w-full" />)}
              </div>
            ) : selectedDateShifts.length > 0 ? (
              <div className="space-y-4">
                {selectedDateShifts.map((shift) => (
                  <div key={shift.id} className="flex flex-col sm:flex-row justify-between p-4 border rounded-xl hover:border-primary/50 transition-colors">
                    <div className="space-y-1">
                      <div className="flex items-center gap-2">
                        <Clock className="w-4 h-4 text-muted-foreground" />
                        <span className="font-semibold text-lg">{shift.startTime} - {shift.endTime}</span>
                        {shift.status === 'open' && <Badge variant="secondary" className="bg-primary/20 text-primary hover:bg-primary/30">Open</Badge>}
                        {shift.status === 'filled' && <Badge variant="outline">Filled</Badge>}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {shift.role}
                        </span>
                        {shift.assignedUserName && (
                          <span className="flex items-center gap-1">
                            <User className="w-3.5 h-3.5" />
                            {shift.assignedUserName}
                          </span>
                        )}
                      </div>
                      {shift.notes && (
                        <p className="text-sm mt-2 text-muted-foreground italic">"{shift.notes}"</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-muted-foreground">
                <CalendarIcon className="w-12 h-12 mx-auto mb-4 opacity-20" />
                <p>No shifts scheduled for this day.</p>
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
