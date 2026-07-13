import { useParams, Link } from "wouter";
import { useGetWorkplace, useListShifts, useCreateShift } from "@workspace/api-client-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { format, parseISO, isSameDay } from "date-fns";
import { Skeleton } from "@/components/ui/skeleton";
import { Calendar } from "@/components/ui/calendar";
import { useState } from "react";
import { Calendar as CalendarIcon, MapPin, User, Clock, ArrowLeft, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export default function WorkplaceSchedule() {
  const params = useParams<{ id: string }>();
  const workplaceId = parseInt(params.id || "0", 10);
  const [date, setDate] = useState<Date | undefined>(new Date());
  const [isAddOpen, setIsAddOpen] = useState(false);
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const [newShift, setNewShift] = useState({
    role: '',
    startTime: '09:00',
    endTime: '17:00',
    notes: ''
  });

  const { data: workplace } = useGetWorkplace(workplaceId, {
    query: { enabled: !!workplaceId, queryKey: ['/api/workplaces', workplaceId] }
  });

  const { data: shifts, isLoading } = useListShifts(
    { workplaceId },
    { query: { enabled: !!workplaceId } }
  );

  const createMutation = useCreateShift();

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!date) return;

    createMutation.mutate({
      data: {
        workplaceId,
        date: format(date, 'yyyy-MM-dd'),
        startTime: newShift.startTime,
        endTime: newShift.endTime,
        role: newShift.role,
        notes: newShift.notes,
        userId: null // Create as open shift by default if no user selected
      }
    }, {
      onSuccess: () => {
        toast({ title: "Shift created successfully" });
        setIsAddOpen(false);
        queryClient.invalidateQueries({ queryKey: ['/api/shifts', { workplaceId }] });
        setNewShift({ role: '', startTime: '09:00', endTime: '17:00', notes: '' });
      }
    });
  };

  if (!workplaceId) return <div>Invalid Workplace ID</div>;

  const selectedDateShifts = shifts?.filter(shift => date && isSameDay(parseISO(shift.date), date)) || [];

  return (
    <div className="max-w-5xl mx-auto space-y-6">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-4">
          <Button variant="ghost" size="icon" asChild>
            <Link href={`/workplaces/${workplaceId}`}><ArrowLeft className="w-5 h-5" /></Link>
          </Button>
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Team Schedule</h1>
            <p className="text-muted-foreground">{workplace?.name}</p>
          </div>
        </div>
        
        {workplace?.myRole === 'manager' && (
          <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2">
                <Plus className="w-4 h-4" /> Add Shift
              </Button>
            </DialogTrigger>
            <DialogContent>
              <DialogHeader>
                <DialogTitle>Add Shift for {date ? format(date, 'MMM d, yyyy') : 'Selected Date'}</DialogTitle>
              </DialogHeader>
              <form onSubmit={handleCreate} className="space-y-4">
                <div className="space-y-2">
                  <Label>Role</Label>
                  <Input required value={newShift.role} onChange={e => setNewShift({...newShift, role: e.target.value})} placeholder="e.g. Cashier, Server" />
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Start Time</Label>
                    <Input type="time" required value={newShift.startTime} onChange={e => setNewShift({...newShift, startTime: e.target.value})} />
                  </div>
                  <div className="space-y-2">
                    <Label>End Time</Label>
                    <Input type="time" required value={newShift.endTime} onChange={e => setNewShift({...newShift, endTime: e.target.value})} />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Notes (Optional)</Label>
                  <Input value={newShift.notes} onChange={e => setNewShift({...newShift, notes: e.target.value})} placeholder="Special instructions..." />
                </div>
                <Button type="submit" className="w-full" disabled={createMutation.isPending || !date}>
                  Create Shift
                </Button>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1 border-none shadow-md h-fit">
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
                        {shift.status === 'open' && <Badge variant="secondary" className="bg-primary/20 text-primary">Open</Badge>}
                        {shift.status === 'filled' && <Badge variant="outline">Filled</Badge>}
                      </div>
                      <div className="flex items-center gap-4 text-sm text-muted-foreground">
                        <span className="flex items-center gap-1">
                          <MapPin className="w-3.5 h-3.5" />
                          {shift.role}
                        </span>
                        {shift.assignedUserName ? (
                          <span className="flex items-center gap-1 text-foreground font-medium">
                            <User className="w-3.5 h-3.5" />
                            {shift.assignedUserName}
                          </span>
                        ) : (
                          <span className="flex items-center gap-1 text-orange-500 font-medium">
                            Unassigned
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
