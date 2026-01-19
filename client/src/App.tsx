import { Switch, Route, useLocation } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { useAuth } from "@/hooks/use-auth";
import { Loader2 } from "lucide-react";
import { Sidebar } from "@/components/layout/Sidebar";

// Pages
import Login from "@/pages/auth/Login";
import AdminOverview from "@/pages/admin/Overview";
import Employees from "@/pages/admin/Employees";
import Schedule from "@/pages/admin/Schedule";
import EmployeeHome from "@/pages/dashboard/EmployeeHome";
import NotFound from "@/pages/not-found";

function PrivateRoute({ 
  component: Component, 
  adminOnly = false 
}: { 
  component: React.ComponentType, 
  adminOnly?: boolean 
}) {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    setLocation("/login");
    return null;
  }

  if (adminOnly && user.role !== "admin") {
    return <div className="p-8">Unauthorized Access</div>;
  }

  // Layout wrapper for authenticated pages
  return (
    <div className="flex h-screen bg-background">
      <Sidebar />
      <main className="flex-1 overflow-y-auto p-8">
        <Component />
      </main>
    </div>
  );
}

function Router() {
  return (
    <Switch>
      <Route path="/login" component={Login} />
      
      {/* Admin Routes */}
      <Route path="/admin">
        {() => <PrivateRoute component={AdminOverview} adminOnly />}
      </Route>
      <Route path="/admin/employees">
        {() => <PrivateRoute component={Employees} adminOnly />}
      </Route>
      <Route path="/admin/schedule">
        {() => <PrivateRoute component={Schedule} adminOnly />}
      </Route>

      {/* Employee Routes */}
      <Route path="/dashboard">
        {() => <PrivateRoute component={EmployeeHome} />}
      </Route>

      {/* Redirect root based on role is handled in Login, or manual redirect here */}
      <Route path="/">
        {() => {
          const { user, isLoading } = useAuth();
          if (isLoading) return null;
          if (!user) return <Login />;
          return user.role === "admin" ? 
            <PrivateRoute component={AdminOverview} adminOnly /> : 
            <PrivateRoute component={EmployeeHome} />;
        }}
      </Route>

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
