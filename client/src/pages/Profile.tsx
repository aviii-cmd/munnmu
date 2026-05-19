import { useEffect } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Award, BarChart2, MessageSquare, Zap, LogOut, Calendar } from "lucide-react";
import {
  LineChart, Line, XAxis, YAxis, CartesianGrid,
  Tooltip, ResponsiveContainer,
} from "recharts";

export default function Profile() {
  const { user, loading, logout } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    if (!loading && !user) navigate("/");
  }, [loading, user, navigate]);

  const { data: stats } = trpc.debate.getUserStats.useQuery(
    undefined,
    { enabled: !!user }
  );

  const { data: progressData = [] } = trpc.debate.getProgressHistory.useQuery(
    undefined,
    { enabled: !!user }
  );

  const { data: sessions = [] } = trpc.debate.getSessions.useQuery(
    { limit: 5 },
    { enabled: !!user }
  );

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
      </div>
    );
  }

  const statCards = [
    { label: "Total Debates", value: stats?.totalSessions ?? 0, icon: BarChart2, color: "text-blue-400" },
    { label: "Total Speeches", value: stats?.totalSpeeches ?? 0, icon: MessageSquare, color: "text-purple-400" },
    { label: "Best Score", value: stats?.bestSessionScore ? Number(stats.bestSessionScore).toFixed(1) : "—", icon: Award, color: "text-yellow-400" },
    { label: "Avg Score", value: stats?.averageSessionScore ? Number(stats.averageSessionScore).toFixed(1) : "—", icon: Zap, color: "text-green-400" },
  ];

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="container max-w-4xl space-y-8">
        {/* Profile card */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
          <Card className="p-8 flex items-center gap-6">
            <Avatar className="h-20 w-20 text-2xl border-2 border-blue-400/40">
              <AvatarFallback className="text-2xl font-bold bg-blue-500/20">
                {user?.name?.charAt(0)?.toUpperCase() ?? "?"}
              </AvatarFallback>
            </Avatar>
            <div className="flex-1">
              <h1 className="text-3xl font-bold">{user?.name ?? "Delegate"}</h1>
              <p className="text-foreground/50 mt-1">{user?.email ?? ""}</p>
              <div className="flex items-center gap-2 mt-2 text-xs text-foreground/40">
                <Calendar className="h-3.5 w-3.5" />
                Member since {user?.createdAt ? new Date(user.createdAt).toLocaleDateString("en-US", { month: "long", year: "numeric" }) : "—"}
              </div>
            </div>
            <Button
              variant="ghost"
              size="sm"
              onClick={logout}
              className="gap-2 text-foreground/50 hover:text-red-400"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </Button>
          </Card>
        </motion.div>

        {/* Stats */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }}>
          <h2 className="text-xl font-bold mb-4">Performance Stats</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
            {statCards.map((s, i) => (
              <Card key={i} className="p-5 flex flex-col gap-3">
                <s.icon className={`h-5 w-5 ${s.color}`} />
                <div>
                  <p className="text-2xl font-bold">{s.value}</p>
                  <p className="text-xs text-foreground/50 mt-0.5">{s.label}</p>
                </div>
              </Card>
            ))}
          </div>
        </motion.div>

        {/* Progress chart */}
        {progressData.length > 1 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }}>
            <h2 className="text-xl font-bold mb-4">Score Over Time</h2>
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

        {/* Recent debates */}
        {sessions.length > 0 && (
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}>
            <h2 className="text-xl font-bold mb-4">Recent Debates</h2>
            <div className="space-y-3">
              {sessions.map((s: any) => (
                <Card key={s.id} className="p-4 flex items-center justify-between">
                  <div>
                    <p className="font-semibold">{s.committee}</p>
                    <p className="text-sm text-foreground/50">{s.topic} · {s.country} vs {s.aiDelegate}</p>
                  </div>
                  <div className="text-right text-sm text-foreground/40">
                    {new Date(s.createdAt).toLocaleDateString()}
                  </div>
                </Card>
              ))}
            </div>
          </motion.div>
        )}

        <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 0.4 }} className="flex gap-3 pb-8">
          <Button variant="outline" onClick={() => navigate("/dashboard")}>Dashboard</Button>
          <Button onClick={() => navigate("/debate/setup")}>New Debate</Button>
        </motion.div>
      </div>
    </div>
  );
}
