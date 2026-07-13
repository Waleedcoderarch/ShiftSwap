import { Link, useLocation } from "wouter";
import { useAuth } from "@workspace/replit-auth-web";
import { useWorkplace } from "@/hooks/use-workplace";
import { useListWorkplaces, useGetCurrentAuthUser } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Calendar, LayoutDashboard, Shuffle, Bell, Users, PlusCircle, Building2, LogOut, Menu } from "lucide-react";
import { Sheet, SheetContent, SheetTrigger } from "@/components/ui/sheet";
import { useEffect, useState } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";

export function MainLayout({ children }: { children: React.ReactNode }) {
  const [location] = useLocation();
  const { logout } = useAuth();
  const { data: userEnv } = useGetCurrentAuthUser();
  const { activeWorkplaceId, setActiveWorkplaceId } = useWorkplace();
  const { data: workplaces } = useListWorkplaces();
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  const user = userEnv?.user;

  // Auto-select first workplace if none selected
  useEffect(() => {
    if (workplaces?.length && !activeWorkplaceId) {
      setActiveWorkplaceId(workplaces[0].id);
    }
  }, [workplaces, activeWorkplaceId, setActiveWorkplaceId]);

  const navigation = [
    { name: "Dashboard", href: "/dashboard", icon: LayoutDashboard },
    { name: "Schedule", href: "/schedule", icon: Calendar },
    { name: "Open Shifts", href: "/open-shifts", icon: PlusCircle },
    { name: "Swap Requests", href: "/swap-requests", icon: Shuffle },
    { name: "Notifications", href: "/notifications", icon: Bell },
    { name: "Workplaces", href: "/workplaces", icon: Building2 },
  ];

  const NavLinks = () => (
    <>
      <div className="px-4 py-6">
        <div className="flex items-center gap-2 mb-8 px-2">
          <div className="bg-primary text-primary-foreground p-2 rounded-lg">
            <Shuffle className="w-5 h-5" />
          </div>
          <span className="text-xl font-bold tracking-tight">ShiftSwap</span>
        </div>
        
        {workplaces && workplaces.length > 0 && (
          <div className="mb-6 px-2">
            <Select 
              value={activeWorkplaceId?.toString()} 
              onValueChange={(val) => setActiveWorkplaceId(parseInt(val))}
            >
              <SelectTrigger className="w-full bg-sidebar-accent/50 border-sidebar-border">
                <SelectValue placeholder="Select workplace" />
              </SelectTrigger>
              <SelectContent>
                {workplaces.map(wp => (
                  <SelectItem key={wp.id} value={wp.id.toString()}>
                    {wp.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        )}

        <nav className="space-y-1">
          {navigation.map((item) => {
            const isActive = location === item.href || location.startsWith(`${item.href}/`);
            return (
              <Link key={item.name} href={item.href}>
                <span
                  onClick={() => setIsMobileMenuOpen(false)}
                  className={`flex items-center gap-3 px-3 py-2 rounded-md transition-colors cursor-pointer ${
                    isActive 
                      ? "bg-primary text-primary-foreground font-medium" 
                      : "text-sidebar-foreground/80 hover:bg-sidebar-accent hover:text-sidebar-foreground"
                  }`}
                >
                  <item.icon className={`w-5 h-5 ${isActive ? "text-primary-foreground" : "text-sidebar-foreground/60"}`} />
                  {item.name}
                </span>
              </Link>
            );
          })}
        </nav>
      </div>

      <div className="mt-auto p-4 border-t border-sidebar-border">
        <div className="flex items-center gap-3 px-2 py-2">
          <Avatar className="h-9 w-9 border border-sidebar-border">
            <AvatarImage src={user?.profileImageUrl || undefined} />
            <AvatarFallback>{user?.firstName?.[0] || 'U'}</AvatarFallback>
          </Avatar>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-sidebar-foreground truncate">
              {user?.firstName} {user?.lastName}
            </p>
            <p className="text-xs text-sidebar-foreground/60 truncate">{user?.email}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={logout} className="text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent">
            <LogOut className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </>
  );

  return (
    <div className="min-h-screen bg-background flex flex-col md:flex-row">
      {/* Mobile Header */}
      <div className="md:hidden flex items-center justify-between p-4 border-b bg-card">
        <div className="flex items-center gap-2">
          <div className="bg-primary text-primary-foreground p-1.5 rounded-md">
            <Shuffle className="w-4 h-4" />
          </div>
          <span className="font-bold">ShiftSwap</span>
        </div>
        <Sheet open={isMobileMenuOpen} onOpenChange={setIsMobileMenuOpen}>
          <SheetTrigger asChild>
            <Button variant="ghost" size="icon">
              <Menu className="w-5 h-5" />
            </Button>
          </SheetTrigger>
          <SheetContent side="left" className="w-[280px] p-0 flex flex-col bg-sidebar border-r-0">
            <NavLinks />
          </SheetContent>
        </Sheet>
      </div>

      {/* Desktop Sidebar */}
      <div className="hidden md:flex w-[280px] flex-col bg-sidebar border-r min-h-screen sticky top-0">
        <NavLinks />
      </div>

      {/* Main Content */}
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <div className="flex-1 overflow-y-auto p-4 md:p-8">
          {children}
        </div>
      </main>
    </div>
  );
}
