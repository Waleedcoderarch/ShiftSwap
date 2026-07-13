import { useAuth } from "@workspace/replit-auth-web";
import { Button } from "@/components/ui/button";
import { Shuffle, Clock, Users, CalendarSync } from "lucide-react";

export default function Login() {
  const { login } = useAuth();

  return (
    <div className="min-h-screen bg-background flex">
      {/* Left side - Content */}
      <div className="flex-1 flex flex-col justify-center px-8 sm:px-16 md:px-24 lg:px-32">
        <div className="max-w-md w-full mx-auto">
          <div className="flex items-center gap-3 mb-12">
            <div className="bg-primary text-primary-foreground p-3 rounded-xl shadow-lg shadow-primary/20">
              <Shuffle className="w-8 h-8" />
            </div>
            <span className="text-3xl font-extrabold tracking-tight">ShiftSwap</span>
          </div>

          <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight mb-6">
            Your schedule,<br/>
            <span className="text-primary">simplified.</span>
          </h1>
          
          <p className="text-lg text-muted-foreground mb-10 leading-relaxed">
            The no-nonsense operational tool for teams who live by the schedule. Swap shifts, pick up hours, and manage your team without the chaos.
          </p>

          <Button 
            size="lg" 
            className="w-full text-lg h-14 rounded-xl shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all font-semibold"
            onClick={login}
          >
            Sign in to continue
          </Button>
          
          <div className="mt-16 grid grid-cols-1 sm:grid-cols-2 gap-6">
            <div className="flex items-start gap-3">
              <div className="bg-secondary/50 p-2 rounded-lg text-primary">
                <Clock className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Real-time updates</h3>
                <p className="text-sm text-muted-foreground mt-1">Know your schedule the second it changes.</p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="bg-secondary/50 p-2 rounded-lg text-primary">
                <CalendarSync className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-semibold text-sm">Easy swapping</h3>
                <p className="text-sm text-muted-foreground mt-1">Drop or swap shifts with just a few taps.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Right side - Visual (Hidden on mobile) */}
      <div className="hidden lg:block lg:w-5/12 xl:w-1/2 bg-sidebar relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-primary/10 to-transparent z-0" />
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_right,_var(--tw-gradient-stops))] from-primary/20 via-transparent to-transparent" />
        
        {/* Abstract decorative elements */}
        <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-primary/20 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-blue-500/20 rounded-full blur-3xl" />
        
        <div className="absolute inset-0 flex items-center justify-center p-12 z-10">
          <div className="w-full max-w-lg space-y-6">
            {/* Mock UI Cards floating */}
            <div className="bg-card p-6 rounded-2xl shadow-2xl border border-white/10 dark:border-white/5 transform -rotate-2 hover:rotate-0 transition-transform duration-500">
              <div className="flex justify-between items-center mb-4">
                <div className="h-4 w-24 bg-muted rounded-full" />
                <div className="h-6 w-16 bg-primary/20 text-primary rounded-full flex items-center justify-center text-xs font-bold">Open</div>
              </div>
              <div className="h-8 w-48 bg-foreground/10 rounded-md mb-2" />
              <div className="h-4 w-32 bg-muted rounded-full mb-6" />
              <div className="flex gap-2">
                <div className="h-10 flex-1 bg-primary text-primary-foreground rounded-lg flex items-center justify-center font-medium text-sm">Claim Shift</div>
              </div>
            </div>
            
            <div className="bg-card p-6 rounded-2xl shadow-2xl border border-white/10 dark:border-white/5 transform translate-x-12 rotate-3 hover:rotate-0 transition-transform duration-500">
              <div className="flex items-center gap-4 mb-4">
                <div className="w-12 h-12 bg-muted rounded-full" />
                <div>
                  <div className="h-4 w-32 bg-foreground/10 rounded-full mb-2" />
                  <div className="h-3 w-24 bg-muted rounded-full" />
                </div>
              </div>
              <div className="h-4 w-full bg-muted rounded-full mb-2" />
              <div className="h-4 w-2/3 bg-muted rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
