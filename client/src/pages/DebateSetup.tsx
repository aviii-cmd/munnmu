import { useEffect, useState } from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { motion } from "framer-motion";
import { ArrowRight, Plus, X } from "lucide-react";
import { toast } from "sonner";

const committees = [
  { id: "UNSC", name: "UN Security Council", description: "International peace and security" },
  { id: "WHO", name: "World Health Organization", description: "Global health issues" },
  { id: "Climate Summit", name: "Climate Summit", description: "Environmental concerns" },
  { id: "Human Rights Council", name: "Human Rights Council", description: "Human rights advocacy" },
  { id: "UNGA", name: "UN General Assembly", description: "Global policy debates" },
  { id: "WTO", name: "World Trade Organization", description: "International trade rules" },
];

const countries = [
  "United States", "China", "Russia", "United Kingdom", "France",
  "Germany", "Japan", "India", "Brazil", "Canada",
  "Australia", "Mexico", "South Korea", "Italy", "Spain",
  "Saudi Arabia", "Turkey", "South Africa", "Argentina", "Nigeria",
];

const aiDelegateOptions = [
  "United States", "China", "Russia", "United Kingdom", "France",
  "Germany", "Japan", "India", "Brazil", "Canada",
  "Australia", "Mexico", "South Korea", "Iran", "North Korea",
  "Israel", "Ukraine", "Pakistan", "Saudi Arabia", "Nigeria",
];

const presetTopics = [
  "Nuclear Disarmament",
  "Climate Change Mitigation",
  "Pandemic Preparedness",
  "Cybersecurity Threats",
  "Refugee Crisis",
  "Trade Agreements",
  "Space Exploration",
  "Artificial Intelligence Regulation",
  "Global Food Security",
  "Maritime Territorial Disputes",
];

export default function DebateSetup() {
  const { user, loading } = useAuth();
  const [, navigate] = useLocation();
  const [selectedCommittee, setSelectedCommittee] = useState<string | null>(null);
  const [selectedCountry, setSelectedCountry] = useState<string | null>(null);
  const [selectedTopic, setSelectedTopic] = useState<string | null>(null);
  const [customTopic, setCustomTopic] = useState("");
  const [useCustomTopic, setUseCustomTopic] = useState(false);
  const [aiDelegates, setAiDelegates] = useState<string[]>([]);
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!loading && !user) {
      navigate("/");
    }
  }, [loading, user, navigate]);

  const createSessionMutation = trpc.debate.createSession.useMutation();

  const toggleAiDelegate = (delegate: string) => {
    if (delegate === selectedCountry) return; // can't pick own country
    setAiDelegates((prev) =>
      prev.includes(delegate) ? prev.filter((d) => d !== delegate) : [...prev, delegate]
    );
  };

  const finalTopic = useCustomTopic ? customTopic.trim() : selectedTopic;
  const canStart =
    selectedCommittee &&
    selectedCountry &&
    finalTopic &&
    aiDelegates.length > 0 &&
    !isSubmitting;

  const handleStartDebate = async () => {
    if (!selectedCommittee || !selectedCountry || !finalTopic) {
      toast.error("Please select committee, country, and topic");
      return;
    }
    if (aiDelegates.length === 0) {
      toast.error("Select at least one AI delegate to debate against");
      return;
    }

    setIsSubmitting(true);
    try {
      // Create one session per AI delegate; navigate to the first
      const delegateLabel =
        aiDelegates.length === 1 ? aiDelegates[0] : aiDelegates.join(", ");
      const session = await createSessionMutation.mutateAsync({
        committee: selectedCommittee,
        country: selectedCountry,
        topic: finalTopic,
        aiDelegate: delegateLabel,
      });

      toast.success("Debate session started!");
      navigate(`/debate/${session.id}`);
    } catch (error) {
      toast.error("Failed to start debate session");
      console.error(error);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-500"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background py-12 px-4">
      <div className="container max-w-4xl">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5 }}
          className="mb-12"
        >
          <h1 className="text-4xl font-bold mb-4">Set Up Your Debate</h1>
          <p className="text-foreground/60">Choose your committee, country, topic, and AI opponents</p>
        </motion.div>

        <div className="space-y-10">
          {/* 1. Committee */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.05 }}>
            <h2 className="text-2xl font-bold mb-4">1. Select Committee</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {committees.map((c) => (
                <Card
                  key={c.id}
                  className={`p-6 cursor-pointer transition-all ${
                    selectedCommittee === c.id
                      ? "border-blue-500 bg-blue-500/10"
                      : "hover:border-blue-400/50"
                  }`}
                  onClick={() => setSelectedCommittee(c.id)}
                >
                  <h3 className="font-bold text-lg mb-2">{c.name}</h3>
                  <p className="text-sm text-foreground/60">{c.description}</p>
                </Card>
              ))}
            </div>
          </motion.div>

          {/* 2. Your Country */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.1 }}>
            <h2 className="text-2xl font-bold mb-4">2. Select Your Country</h2>
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {countries.map((country) => (
                <Button
                  key={country}
                  variant={selectedCountry === country ? "default" : "outline"}
                  className="h-12 text-xs"
                  onClick={() => {
                    setSelectedCountry(country);
                    setAiDelegates((prev) => prev.filter((d) => d !== country));
                  }}
                >
                  {country}
                </Button>
              ))}
            </div>
          </motion.div>

          {/* 3. AI Delegates */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.15 }}>
            <h2 className="text-2xl font-bold mb-2">3. Select AI Delegates</h2>
            <p className="text-foreground/50 text-sm mb-4">
              Choose one or more countries the AI will represent. Multiple delegates means more diverse opposition.
            </p>
            {aiDelegates.length > 0 && (
              <div className="flex flex-wrap gap-2 mb-4">
                {aiDelegates.map((d) => (
                  <span
                    key={d}
                    className="flex items-center gap-1 bg-purple-500/20 border border-purple-400/50 text-purple-300 text-xs px-3 py-1 rounded-full"
                  >
                    {d}
                    <button onClick={() => toggleAiDelegate(d)}>
                      <X className="h-3 w-3" />
                    </button>
                  </span>
                ))}
              </div>
            )}
            <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
              {aiDelegateOptions
                .filter((d) => d !== selectedCountry)
                .map((delegate) => (
                  <Button
                    key={delegate}
                    variant={aiDelegates.includes(delegate) ? "default" : "outline"}
                    className={`h-12 text-xs ${aiDelegates.includes(delegate) ? "bg-purple-600 hover:bg-purple-700 border-purple-500" : ""}`}
                    onClick={() => toggleAiDelegate(delegate)}
                  >
                    {delegate}
                  </Button>
                ))}
            </div>
          </motion.div>

          {/* 4. Topic */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.2 }}>
            <h2 className="text-2xl font-bold mb-4">4. Select Topic</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-4">
              {presetTopics.map((topic) => (
                <Button
                  key={topic}
                  variant={selectedTopic === topic && !useCustomTopic ? "default" : "outline"}
                  className="h-12 justify-start text-sm"
                  onClick={() => {
                    setSelectedTopic(topic);
                    setUseCustomTopic(false);
                  }}
                >
                  {topic}
                </Button>
              ))}
            </div>
            <div
              className={`border rounded-lg p-4 cursor-pointer transition-all ${
                useCustomTopic ? "border-blue-500 bg-blue-500/10" : "border-white/10 hover:border-blue-400/50"
              }`}
              onClick={() => setUseCustomTopic(true)}
            >
              <div className="flex items-center gap-2 mb-2">
                <Plus className="h-4 w-4 text-blue-400" />
                <span className="font-semibold text-sm">Custom Topic</span>
              </div>
              <input
                type="text"
                value={customTopic}
                onChange={(e) => {
                  setCustomTopic(e.target.value);
                  setUseCustomTopic(true);
                }}
                onClick={(e) => e.stopPropagation()}
                placeholder="Enter any debate topic..."
                className="w-full bg-transparent text-sm text-foreground placeholder:text-foreground/40 focus:outline-none"
              />
            </div>
          </motion.div>

          {/* Actions */}
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, delay: 0.25 }} className="flex gap-4 pb-8">
            <Button variant="outline" onClick={() => navigate("/dashboard")}>
              Cancel
            </Button>
            <Button
              size="lg"
              onClick={handleStartDebate}
              disabled={!canStart}
              className="gap-2"
            >
              {isSubmitting ? "Starting..." : "Start Debate"}
              <ArrowRight className="h-5 w-5" />
            </Button>
          </motion.div>
        </div>
      </div>
    </div>
  );
}
