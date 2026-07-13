import { useListWorkplaces, useJoinWorkplace } from "@workspace/api-client-react";
import { useWorkplace } from "@/hooks/use-workplace";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Building2, Plus, LogIn, Users } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import { Link } from "wouter";
import { useQueryClient } from "@tanstack/react-query";

export default function Workplaces() {
  const { data: workplaces, isLoading } = useListWorkplaces();
  const { setActiveWorkplaceId, activeWorkplaceId } = useWorkplace();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [inviteCode, setInviteCode] = useState("");
  
  const joinMutation = useJoinWorkplace();

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    
    joinMutation.mutate({ data: { inviteCode } }, {
      onSuccess: (newWp) => {
        toast({ title: "Joined workplace successfully" });
        setInviteCode("");
        queryClient.invalidateQueries({ queryKey: ['/api/workplaces'] });
        setActiveWorkplaceId(newWp.id);
      },
      onError: () => {
        toast({ title: "Failed to join workplace", description: "Invalid code or already joined.", variant: "destructive" });
      }
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Workplaces</h1>
        <p className="text-muted-foreground">Manage the teams and locations you work with.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <Card className="col-span-1 border-primary/20 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <LogIn className="w-5 h-5 text-primary" />
              Join a Workplace
            </CardTitle>
            <CardDescription>Enter an invite code provided by your manager.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleJoin} className="space-y-4">
              <Input 
                placeholder="e.g. ABC-123" 
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                className="font-mono text-center uppercase tracking-widest text-lg"
              />
              <Button type="submit" className="w-full" disabled={!inviteCode || joinMutation.isPending}>
                Join Team
              </Button>
            </form>
          </CardContent>
        </Card>

        <div className="col-span-1 md:col-span-2 space-y-4">
          <h2 className="text-xl font-semibold">Your Teams</h2>
          
          {isLoading ? (
            <div className="space-y-4">
              {[1, 2].map(i => <Skeleton key={i} className="h-24 w-full" />)}
            </div>
          ) : workplaces && workplaces.length > 0 ? (
            <div className="grid gap-4 sm:grid-cols-2">
              {workplaces.map((wp) => (
                <Card 
                  key={wp.id} 
                  className={`border transition-all hover:border-primary/50 ${activeWorkplaceId === wp.id ? 'ring-2 ring-primary/20 border-primary' : ''}`}
                >
                  <CardHeader className="pb-2">
                    <CardTitle className="flex items-center gap-2 text-lg">
                      <Building2 className="w-4 h-4 text-muted-foreground" />
                      {wp.name}
                    </CardTitle>
                    {wp.description && <CardDescription className="line-clamp-1">{wp.description}</CardDescription>}
                  </CardHeader>
                  <CardContent className="pb-2">
                    <div className="flex items-center gap-4 text-sm text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Users className="w-4 h-4" />
                        {wp.memberCount || 0} members
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-secondary text-xs uppercase tracking-wider font-semibold">
                        {wp.myRole}
                      </span>
                    </div>
                  </CardContent>
                  <CardFooter className="pt-2 gap-2 flex-wrap">
                    {activeWorkplaceId !== wp.id && (
                      <Button variant="outline" size="sm" onClick={() => setActiveWorkplaceId(wp.id)}>
                        Set Active
                      </Button>
                    )}
                    <Button variant="secondary" size="sm" asChild>
                      <Link href={`/workplaces/${wp.id}`}>Manage</Link>
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="border-dashed bg-transparent">
              <CardContent className="p-8 text-center text-muted-foreground">
                <Building2 className="w-8 h-8 mx-auto mb-3 opacity-20" />
                <p>You haven't joined any workplaces yet.</p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>
    </div>
  );
}
