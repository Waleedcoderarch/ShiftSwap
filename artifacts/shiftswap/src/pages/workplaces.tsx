import { useListWorkplaces, useJoinWorkplace, useCreateWorkplace } from "@workspace/api-client-react";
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
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");

  const joinMutation = useJoinWorkplace();
  const createMutation = useCreateWorkplace();

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteCode.trim()) return;
    joinMutation.mutate({ data: { inviteCode } }, {
      onSuccess: (newWp) => {
        toast({ title: "Joined workplace successfully" });
        setInviteCode("");
        queryClient.invalidateQueries();
        setActiveWorkplaceId(newWp.id);
      },
      onError: () => {
        toast({ title: "Failed to join", description: "Invalid code or already joined.", variant: "destructive" });
      }
    });
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newName.trim()) return;
    createMutation.mutate({ data: { name: newName, description: newDesc || undefined } }, {
      onSuccess: (wp) => {
        toast({ title: `"${wp.name}" created — you're the manager` });
        setNewName("");
        setNewDesc("");
        queryClient.invalidateQueries();
        setActiveWorkplaceId(wp.id);
      },
      onError: () => {
        toast({ title: "Failed to create workplace", variant: "destructive" });
      }
    });
  };

  return (
    <div className="max-w-5xl mx-auto space-y-8">
      <div>
        <h1 className="text-3xl font-bold tracking-tight mb-2">Workplaces</h1>
        <p className="text-muted-foreground">Create a team as a manager, or join one with an invite code.</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Create — becomes manager */}
        <Card className="border-primary/30 bg-primary/5">
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Plus className="w-5 h-5 text-primary" />
              Create a Workplace
            </CardTitle>
            <CardDescription>Start a new team. You'll be the manager.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreate} className="space-y-3">
              <Input
                placeholder="Workplace name (e.g. Joe's Diner)"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
              <Input
                placeholder="Description (optional)"
                value={newDesc}
                onChange={(e) => setNewDesc(e.target.value)}
              />
              <Button type="submit" className="w-full" disabled={!newName.trim() || createMutation.isPending}>
                {createMutation.isPending ? "Creating…" : "Create & Become Manager"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Join — becomes worker */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <LogIn className="w-5 h-5 text-muted-foreground" />
              Join a Workplace
            </CardTitle>
            <CardDescription>Enter an invite code from your manager.</CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleJoin} className="space-y-3">
              <Input
                placeholder="Invite code (e.g. AB12CD)"
                value={inviteCode}
                onChange={(e) => setInviteCode(e.target.value.toUpperCase())}
                className="font-mono text-center uppercase tracking-widest text-lg"
              />
              <Button type="submit" variant="outline" className="w-full" disabled={!inviteCode.trim() || joinMutation.isPending}>
                {joinMutation.isPending ? "Joining…" : "Join Team"}
              </Button>
            </form>
          </CardContent>
        </Card>
      </div>

      {/* Existing workplaces */}
      <div className="space-y-4">
        <h2 className="text-xl font-semibold">Your Teams</h2>

        {isLoading ? (
          <div className="space-y-4">
            {[1, 2].map(i => <Skeleton key={i} className="h-24 w-full" />)}
          </div>
        ) : workplaces && workplaces.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {workplaces.map((wp) => (
              <Card
                key={wp.id}
                className={`border transition-all hover:border-primary/50 ${activeWorkplaceId === wp.id ? 'ring-2 ring-primary/20 border-primary' : ''}`}
              >
                <CardHeader className="pb-2">
                  <CardTitle className="flex items-center gap-2 text-base">
                    <Building2 className="w-4 h-4 text-muted-foreground shrink-0" />
                    {wp.name}
                  </CardTitle>
                  {wp.description && <CardDescription className="line-clamp-1">{wp.description}</CardDescription>}
                </CardHeader>
                <CardContent className="pb-2">
                  <div className="flex items-center gap-3 text-sm text-muted-foreground">
                    <span className="flex items-center gap-1">
                      <Users className="w-3.5 h-3.5" />
                      {wp.memberCount ?? 0} members
                    </span>
                    <span className={`px-2 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider ${
                      wp.myRole === 'manager'
                        ? 'bg-primary/15 text-primary'
                        : 'bg-secondary text-secondary-foreground'
                    }`}>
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
              <p>No teams yet. Create one above to get started as a manager, or enter an invite code to join as a worker.</p>
            </CardContent>
          </Card>
        )}
      </div>
    </div>
  );
}
