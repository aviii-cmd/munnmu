import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { motion } from "framer-motion";
import { Users, BarChart2, MessageSquare, ShieldCheck, ArrowLeft } from "lucide-react";

type Tab = "overview" | "users" | "sessions";

export default function Admin() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const [tab, setTab] = useState<Tab>("overview");

  useEffect(() => {
    if (!loading && (!user || (user as any).role !== "admin")) {
      navigate("/dashboard");
    }
  }, [loading, user, navigate]);

  const { data: platformStats } = trpc.admin.getPlatformStats.useQuery(undefined, { enabled: !!user });
  const { data: allUsers = [], isLoading: usersLoading } = trpc.admin.getAllUsers.useQuery(undefined, {
    enabled: !!user && tab === "users",
  });
  const { data: allSessions = [], isLoading: sessionsLoading } = trpc.admin.getAllSessions.useQuery(undefined, {
    enabled: !!user && tab === "sessions",
  });

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500" />
      </div>
    );
  }

  const overviewStats = [
    { label: "Total Users", value: platformStats?.totalUsers ?? "—", icon: Users, color: "text-blue-400" },
    { label: "Total Sessions", value: platformStats?.totalSessions ?? "—", icon: BarChart2, color: "text-purple-400" },
    { label: "Speech Analyses", value: platformStats?.totalFeedback ?? "—", icon: MessageSquare, color: "text-green-400" },
  ];

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="container max-w-6xl space-y-8">
        {/* Header */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="flex items-center gap-4">
          <Button variant="ghost" size="sm" onClick={() => navigate("/dashboard")} className="gap-2 text-foreground/50">
            <ArrowLeft className="h-4 w-4" /> Back
          </Button>
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-7 w-7 text-blue-400" />
            <div>
              <h1 className="text-3xl font-bold">Admin Panel</h1>
              <p className="text-foreground/50 text-sm">Platform management</p>
            </div>
          </div>
        </motion.div>

        {/* Tabs */}
        <div className="flex gap-2 border-b border-white/10 pb-0">
          {(["overview", "users", "sessions"] as Tab[]).map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2.5 text-sm font-medium capitalize transition-colors border-b-2 -mb-px ${
                tab === t
                  ? "border-blue-400 text-blue-400"
                  : "border-transparent text-foreground/50 hover:text-foreground"
              }`}
            >
              {t}
            </button>
          ))}
        </div>

        {/* Overview */}
        {tab === "overview" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {overviewStats.map((s, i) => (
                <Card key={i} className="p-6 flex items-center gap-4">
                  <s.icon className={`h-8 w-8 ${s.color} opacity-70`} />
                  <div>
                    <p className="text-3xl font-bold">{s.value}</p>
                    <p className="text-sm text-foreground/50 mt-0.5">{s.label}</p>
                  </div>
                </Card>
              ))}
            </div>
            <Card className="p-6">
              <p className="text-foreground/50 text-sm">
                Switch to the <span className="text-blue-400 font-medium">Users</span> or{" "}
                <span className="text-purple-400 font-medium">Sessions</span> tabs to view detailed records.
              </p>
            </Card>
          </motion.div>
        )}

        {/* Users */}
        {tab === "users" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {usersLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/5">
                      <th className="text-left px-4 py-3 text-foreground/50 font-medium">ID</th>
                      <th className="text-left px-4 py-3 text-foreground/50 font-medium">Name</th>
                      <th className="text-left px-4 py-3 text-foreground/50 font-medium">Email</th>
                      <th className="text-left px-4 py-3 text-foreground/50 font-medium">Role</th>
                      <th className="text-left px-4 py-3 text-foreground/50 font-medium">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(allUsers as any[]).map((u, i) => (
                      <tr key={u.id} className={`border-b border-white/5 ${i % 2 === 0 ? "" : "bg-white/[0.02]"}`}>
                        <td className="px-4 py-3 text-foreground/40">{u.id}</td>
                        <td className="px-4 py-3 font-medium">{u.name ?? "—"}</td>
                        <td className="px-4 py-3 text-foreground/60">{u.email ?? "—"}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${u.role === "admin" ? "bg-blue-500/20 text-blue-300" : "bg-white/10 text-foreground/50"}`}>
                            {u.role ?? "user"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-foreground/40">
                          {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))}
                    {allUsers.length === 0 && (
                      <tr><td colSpan={5} className="px-4 py-8 text-center text-foreground/40">No users found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}

        {/* Sessions */}
        {tab === "sessions" && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
            {sessionsLoading ? (
              <div className="flex justify-center py-12">
                <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500" />
              </div>
            ) : (
              <div className="overflow-x-auto rounded-lg border border-white/10">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-white/10 bg-white/5">
                      <th className="text-left px-4 py-3 text-foreground/50 font-medium">ID</th>
                      <th className="text-left px-4 py-3 text-foreground/50 font-medium">Committee</th>
                      <th className="text-left px-4 py-3 text-foreground/50 font-medium">Topic</th>
                      <th className="text-left px-4 py-3 text-foreground/50 font-medium">Country</th>
                      <th className="text-left px-4 py-3 text-foreground/50 font-medium">Status</th>
                      <th className="text-left px-4 py-3 text-foreground/50 font-medium">Date</th>
                    </tr>
                  </thead>
                  <tbody>
                    {(allSessions as any[]).map((s, i) => (
                      <tr key={s.id} className={`border-b border-white/5 ${i % 2 === 0 ? "" : "bg-white/[0.02]"}`}>
                        <td className="px-4 py-3 text-foreground/40">{s.id}</td>
                        <td className="px-4 py-3 font-medium">{s.committee}</td>
                        <td className="px-4 py-3 text-foreground/60 max-w-[200px] truncate">{s.topic}</td>
                        <td className="px-4 py-3">{s.country}</td>
                        <td className="px-4 py-3">
                          <span className={`text-xs px-2 py-0.5 rounded-full ${
                            s.status === "completed"
                              ? "bg-green-500/20 text-green-300"
                              : "bg-yellow-500/20 text-yellow-300"
                          }`}>
                            {s.status ?? "active"}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-foreground/40">
                          {s.createdAt ? new Date(s.createdAt).toLocaleDateString() : "—"}
                        </td>
                      </tr>
                    ))}
                    {allSessions.length === 0 && (
                      <tr><td colSpan={6} className="px-4 py-8 text-center text-foreground/40">No sessions found</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}
      </div>
    </div>
  );
}
