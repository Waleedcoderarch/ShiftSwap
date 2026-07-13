import { useGetWorkplace, useListWorkplaceMembers } from "@workspace/api-client-react";
import { useParams, Link } from "wouter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { ArrowLeft, Users, Copy, Building2, Calendar as CalendarIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";

export default function WorkplaceDetail() {
  const params = useParams<{ id: string }>();
  const workplaceId = parseInt(params.id || "0", 10);
  const { toast } = useToast();

  const { data: workplace, isLoading: isWpLoading } = useGetWorkplace(workplaceId, {
    query: { enabled: !!workplaceId, queryKey: ['/api/workplaces', workplaceId] }
  });

  const { data: members, isLoading: isMembersLoading } = useListWorkplaceMembers(workplaceId, {
    query: { enabled: !!workplaceId, queryKey: ['/api/workplaces', workplaceId, 'members'] }
  });

  const copyInvite = () => {
    if (workplace?.inviteCode) {
      navigator.clipboard.writeText(workplace.inviteCode);
      toast({ title: "Copied to clipboard", description: workplace.inviteCode });
    }
  };

  if (!workplaceId) return <div>Invalid Workplace ID</div>;

  return (
    <div className="max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-4 mb-8">
        <Button variant="ghost" size="icon" asChild>
          <Link href="/workplaces"><ArrowLeft className="w-5 h-5" /></Link>
        </Button>
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{workplace?.name || <Skeleton className="h-8 w-48" />}</h1>
          <p className="text-muted-foreground">{workplace?.description}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="space-y-6 md:col-span-1">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Details</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-sm font-medium text-muted-foreground mb-1">Invite Code</p>
                <div className="flex gap-2">
                  <div className="bg-muted px-3 py-2 rounded-md font-mono tracking-widest text-lg flex-1 text-center">
                    {workplace?.inviteCode || "..."}
                  </div>
                  <Button variant="outline" size="icon" onClick={copyInvite}>
                    <Copy className="w-4 h-4" />
                  </Button>
                </div>
              </div>
              <div className="pt-4 border-t">
                <p className="text-sm font-medium text-muted-foreground mb-2">My Role</p>
                <Badge variant="secondary" className="uppercase tracking-widest">{workplace?.myRole}</Badge>
              </div>
              
              {workplace?.myRole === 'manager' && (
                <div className="pt-4 border-t">
                   <Button variant="default" className="w-full gap-2" asChild>
                     <Link href={`/workplaces/${workplaceId}/schedule`}>
                        <CalendarIcon className="w-4 h-4" /> Manage Schedule
                     </Link>
                   </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        <div className="md:col-span-2">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle className="text-lg flex items-center gap-2">
                <Users className="w-5 h-5" /> Team Members
              </CardTitle>
              <Badge variant="outline">{members?.length || 0}</Badge>
            </CardHeader>
            <CardContent>
              {isMembersLoading ? (
                <div className="space-y-4">
                  {[1, 2, 3].map(i => <Skeleton key={i} className="h-12 w-full" />)}
                </div>
              ) : (
                <div className="space-y-4">
                  {members?.map(member => (
                    <div key={member.id} className="flex items-center justify-between p-3 rounded-lg border bg-card">
                      <div className="flex items-center gap-3">
                        <Avatar>
                          <AvatarImage src={member.profileImageUrl || undefined} />
                          <AvatarFallback>{member.firstName?.[0] || member.email?.[0] || 'U'}</AvatarFallback>
                        </Avatar>
                        <div>
                          <p className="font-medium">
                            {member.firstName} {member.lastName}
                          </p>
                          <p className="text-xs text-muted-foreground">{member.email}</p>
                        </div>
                      </div>
                      <Badge variant={member.role === 'manager' ? 'default' : 'secondary'} className="uppercase text-[10px]">
                        {member.role}
                      </Badge>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
