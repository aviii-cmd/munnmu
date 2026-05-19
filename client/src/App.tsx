import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import CustomLanding from "./pages/CustomLanding";
import Dashboard from "./pages/Dashboard";
import DebateSetup from "./pages/DebateSetup";
import DebateChat from "./pages/DebateChat";
import SpeechAnalysis from "./pages/SpeechAnalysis";
import Profile from "./pages/Profile";
import Admin from "./pages/Admin";

function Router() {
  return (
    <Switch>
      <Route path={"/"} component={CustomLanding} />
      <Route path={"/dashboard"} component={Dashboard} />
      <Route path={"/debate/setup"} component={DebateSetup} />
      <Route path={"/debate/:id"} component={DebateChat} />
      <Route path={"/analysis/:id"} component={SpeechAnalysis} />
      <Route path={"/profile"} component={Profile} />
      <Route path={"/admin"} component={Admin} />
      <Route path={"/404"} component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
