import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";
import { Plus, TrendingUp, Clock, Award, Zap } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer,
} from "recharts";
import { toast } from "sonner";

export default function Dashboard() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const [selectedSession, setSelectedSession] = useState<string | null>(null);

  // Redirect to landing if not authenticated
  useEffect(() => {
    if (!loading && !user) {
      navigate("/");
    }
  }, [loading, user, navigate]);

  // Fetch user's debate sessions
  const { data: sessions, isLoading: sessionsLoading } = trpc.debate.getSessions.useQuery(
    { limit: 10 },
    { enabled: !!user }
  );

  // Fetch per-session progress data for chart
  const { data: progressData = [] } = trpc.debate.getProgressHistory.useQuery(
    undefined,
    { enabled: !!user }
  );

  // Fetch user statistics
  const { data: stats } = trpc.debate.getUserStats.useQuery(
    undefined,
    { enabled: !!user }
  );

  const handleStartDebate = () => {
    navigate("/debate/setup");
  };

  const handleViewSession = (sessionId: string) => {
    navigate(`/debate/${sessionId}`);
  };

  if (loading) {
    return (
      <DashboardLayout>
        <div className="flex items-center justify-center h-96">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout>
      <div className="space-y-8">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-4xl font-bold">Welcome back, {user?.name || "Debater"}!</h1>
            <p className="text-foreground/60 mt-2">Ready to sharpen your Model UN skills?</p>
          </div>
          <Button
            size="lg"
            onClick={handleStartDebate}
            className="gap-2"
          >
            <Plus className="h-5 w-5" />
            Start New Debate
          </Button>
        </div>

        {/* Statistics Cards */}
        {stats && (
          <motion.div
            className="grid grid-cols-1 md:grid-cols-4 gap-4"
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Total Debates</p>
                  <p className="text-3xl font-bold mt-2">{stats.totalSessions}</p>
                </div>
                <Zap className="h-8 w-8 text-blue-400 opacity-20" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Avg Score</p>
                  <p className="text-3xl font-bold mt-2">{parseFloat(String(stats.averageSessionScore) || "0").toFixed(1)}/10</p>
                </div>
                <Award className="h-8 w-8 text-purple-400 opacity-20" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Best Score</p>
                  <p className="text-3xl font-bold mt-2">{parseFloat(String(stats.bestSessionScore) || "0").toFixed(1)}/10</p>
                </div>
                <TrendingUp className="h-8 w-8 text-green-400 opacity-20" />
              </div>
            </Card>

            <Card className="p-6">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-sm text-foreground/60">Debates This Week</p>
                  <p className="text-3xl font-bold mt-2">{(stats as any).debatesThisWeek ?? 0}</p>
                </div>
                <Clock className="h-8 w-8 text-orange-400 opacity-20" />
              </div>
            </Card>
          </motion.div>
        )}

        {/* Progress Chart */}
        {progressData.length > 1 && (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.1 }}
          >
            <h2 className="text-2xl font-bold mb-4">Score Progress</h2>
            <Card className="p-6">
              <ResponsiveContainer width="100%" height={220}>
                <LineChart data={progressData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.08)" />
                  <XAxis dataKey="date" stroke="rgba(255,255,255,0.4)" tick={{ fontSize: 11 }} />
                  <YAxis stroke="rgba(255,255,255,0.4)" domain={[0, 10]} tick={{ fontSize: 11 }} />
                  <Tooltip
                    contentStyle={{ backgroundColor: "rgba(0,0,0,0.85)", border: "1px solid rgba(255,255,255,0.15)" }}
                    formatter={(v: any) => [Number(v).toFixed(1), "Score"]}
                  />
                  <Line type="monotone" dataKey="score" stroke="#3b82f6" strokeWidth={2} dot={{ fill: "#3b82f6", r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </Card>
          </motion.div>
        )}

        {/* Recent Sessions */}
        <div>
          <h2 className="text-2xl font-bold mb-4">Recent Debates</h2>
          {sessionsLoading ? (
            <div className="flex items-center justify-center h-48">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500"></div>
            </div>
          ) : sessions && sessions.length > 0 ? (
            <motion.div
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4"
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.5, staggerChildren: 0.1 }}
            >
              {sessions.map((session: any) => (
                <motion.div
                  key={session.id}
                  className="cursor-pointer"
                  whileHover={{ scale: 1.02 }}
                  onClick={() => handleViewSession(session.id)}
                >
                  <Card className="p-6 h-full hover:border-blue-400/50 transition-colors">
                    <div className="space-y-3">
                      <div>
                        <h3 className="font-bold text-lg">{session.committee}</h3>
                        <p className="text-sm text-foreground/60">{session.country}</p>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-2xl font-bold text-blue-400">
                          {session.finalScore?.toFixed(1) || "-"}/10
                        </span>
                        <span className="text-xs text-foreground/40">
                          {new Date(session.createdAt).toLocaleDateString()}
                        </span>
                      </div>
                      <p className="text-xs text-foreground/50 line-clamp-2">
                        {session.topic}
                      </p>
                    </div>
                  </Card>
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <Card className="p-12 text-center">
              <p className="text-foreground/60 mb-4">No debates yet. Start your first one!</p>
              <Button onClick={handleStartDebate}>
                <Plus className="mr-2 h-4 w-4" />
                Start Debate
              </Button>
            </Card>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
