import { Switch, Route, Router as WouterRouter, Redirect } from "wouter";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@workspace/replit-auth-web";
import { WorkplaceProvider } from "@/hooks/use-workplace";
import NotFound from "@/pages/not-found";

import Login from "@/pages/login";
import Dashboard from "@/pages/dashboard";
import Schedule from "@/pages/schedule";
import OpenShifts from "@/pages/open-shifts";
import SwapRequests from "@/pages/swap-requests";
import Notifications from "@/pages/notifications";
import Workplaces from "@/pages/workplaces";
import WorkplaceDetail from "@/pages/workplace-detail";
import WorkplaceSchedule from "@/pages/workplace-schedule";
import { MainLayout } from "@/components/layout/main-layout";

const queryClient = new QueryClient();

function ProtectedRoute({ component: Component }: { component: any }) {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  if (!isAuthenticated) {
    return <Redirect to="/login" />;
  }

  return (
    <MainLayout>
      <Component />
    </MainLayout>
  );
}

function Router() {
  const { isAuthenticated, isLoading } = useAuth();

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center">Loading...</div>;
  }

  return (
    <Switch>
      <Route path="/">
        {isAuthenticated ? <Redirect to="/dashboard" /> : <Redirect to="/login" />}
      </Route>
      <Route path="/login">
        {isAuthenticated ? <Redirect to="/dashboard" /> : <Login />}
      </Route>
      
      <Route path="/dashboard"><ProtectedRoute component={Dashboard} /></Route>
      <Route path="/schedule"><ProtectedRoute component={Schedule} /></Route>
      <Route path="/open-shifts"><ProtectedRoute component={OpenShifts} /></Route>
      <Route path="/swap-requests"><ProtectedRoute component={SwapRequests} /></Route>
      <Route path="/notifications"><ProtectedRoute component={Notifications} /></Route>
      <Route path="/workplaces"><ProtectedRoute component={Workplaces} /></Route>
      <Route path="/workplaces/:id"><ProtectedRoute component={WorkplaceDetail} /></Route>
      <Route path="/workplaces/:id/schedule"><ProtectedRoute component={WorkplaceSchedule} /></Route>
      
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <WorkplaceProvider>
          <WouterRouter base={import.meta.env.BASE_URL.replace(/\/$/, "")}>
            <Router />
          </WouterRouter>
          <Toaster />
        </WorkplaceProvider>
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
