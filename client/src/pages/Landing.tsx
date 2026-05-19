import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Button } from "@/components/ui/button";
import { getLoginUrl } from "@/const";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { ArrowRight, Zap, Brain, Users, TrendingUp, Shield, Sparkles } from "lucide-react";

const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
      delayChildren: 0.2,
    },
  },
};

const itemVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
    },
  },
};

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const [, navigate] = useLocation();
  const [scrollY, setScrollY] = useState(0);

  useEffect(() => {
    if (isAuthenticated) {
      navigate("/dashboard");
    }
  }, [isAuthenticated, navigate]);

  useEffect(() => {
    const handleScroll = () => setScrollY(window.scrollY);
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  const features = [
    {
      icon: Brain,
      title: "AI Delegates",
      description: "Debate against realistic AI opponents trained on international relations",
    },
    {
      icon: Zap,
      title: "Real-time Feedback",
      description: "Get instant analysis on diplomacy, logic, persuasion, and more",
    },
    {
      icon: Users,
      title: "Multiple Committees",
      description: "Practice with UNSC, WHO, Climate Summit, and other committees",
    },
    {
      icon: TrendingUp,
      title: "Track Progress",
      description: "Monitor your improvement across multiple debate sessions",
    },
    {
      icon: Shield,
      title: "POI System",
      description: "Experience realistic Points of Information interruptions",
    },
    {
      icon: Sparkles,
      title: "Premium UX",
      description: "Futuristic interface with smooth animations and glassmorphism",
    },
  ];

  const testimonials = [
    {
      name: "Alex Chen",
      role: "Model UN Competitor",
      text: "MUNMind transformed my debate skills. The AI feedback is incredibly detailed and helps me improve rapidly.",
      avatar: "AC",
    },
    {
      name: "Sarah Johnson",
      role: "High School Debater",
      text: "Finally, a platform where I can practice anytime. The POI interruptions feel so realistic!",
      avatar: "SJ",
    },
    {
      name: "Marcus Williams",
      role: "Debate Coach",
      text: "I recommend MUNMind to all my students. It's an amazing supplement to in-person training.",
      avatar: "MW",
    },
  ];

  return (
    <div className="min-h-screen bg-background text-foreground overflow-hidden">
      {/* Navigation */}
      <nav className="fixed top-0 z-50 w-full border-b border-white/10 bg-background/80 backdrop-blur-md">
        <div className="container flex items-center justify-between py-4">
          <motion.div
            className="flex items-center gap-2"
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 } as any}
          >
            <div className="h-8 w-8 rounded-lg bg-gradient-to-br from-blue-400 to-purple-600" />
            <span className="font-bold text-lg">MUNMind</span>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 } as any}
          >
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
            >
              Get Started
            </Button>
          </motion.div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative min-h-screen flex items-center justify-center pt-20 overflow-hidden">
        {/* Animated background gradient */}
        <div className="animated-gradient absolute inset-0 -z-10" />

        {/* Floating elements */}
        <motion.div
          className="absolute top-20 left-10 w-72 h-72 bg-blue-500/20 rounded-full blur-3xl"
          animate={{ y: [0, 50, 0] }}
          transition={{ duration: 8, repeat: Infinity as any }}
        />
        <motion.div
          className="absolute bottom-20 right-10 w-72 h-72 bg-purple-500/20 rounded-full blur-3xl"
          animate={{ y: [0, -50, 0] }}
          transition={{ duration: 8, repeat: Infinity as any, delay: 1 }}
        />

        <motion.div
          className="container relative z-10 text-center"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <motion.h1
            className="text-5xl md:text-7xl font-bold mb-6 gradient-text"
            variants={itemVariants}
          >
            Master Model UN Debates
          </motion.h1>

          <motion.p
            className="text-xl md:text-2xl text-foreground/80 mb-8 max-w-2xl mx-auto"
            variants={itemVariants}
          >
            Practice against realistic AI delegates, receive detailed feedback, and become an elite debater
          </motion.p>

          <motion.div
            className="flex flex-col sm:flex-row gap-4 justify-center mb-12"
            variants={itemVariants}
          >
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              size="lg"
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700 text-white"
            >
              Start Debating Now
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="border-white/20 hover:bg-white/10"
            >
              Watch Demo
            </Button>
          </motion.div>

          {/* Stats */}
          <motion.div
            className="grid grid-cols-3 gap-4 max-w-md mx-auto"
            variants={itemVariants}
          >
            {[
              { label: "Debates", value: "10K+" },
              { label: "Users", value: "5K+" },
              { label: "Avg Score", value: "8.2/10" },
            ].map((stat, i) => (
              <div key={i} className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-md p-4">
                <div className="text-2xl font-bold text-blue-400">{stat.value}</div>
                <div className="text-sm text-foreground/60">{stat.label}</div>
              </div>
            ))}
          </motion.div>
        </motion.div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4 relative">
        <div className="container">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">
              Powerful Features
            </h2>
            <p className="text-foreground/60 text-lg max-w-2xl mx-auto">
              Everything you need to become an exceptional Model UN debater
            </p>
          </motion.div>

          <motion.div
            className="grid md:grid-cols-2 lg:grid-cols-3 gap-6"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {features.map((feature, i) => {
              const Icon = feature.icon;
              return (
            <motion.div
              key={i}
              className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-md p-6 group cursor-pointer transition-all duration-300 hover:border-white/20 hover:bg-white/10 hover:shadow-lg"
              variants={itemVariants}
            >
                  <div className="mb-4 inline-block p-3 rounded-lg bg-gradient-to-br from-blue-500/20 to-purple-600/20 group-hover:from-blue-500/30 group-hover:to-purple-600/30 transition-all">
                    <Icon className="h-6 w-6 text-blue-400" />
                  </div>
                  <h3 className="text-xl font-bold mb-2">{feature.title}</h3>
                  <p className="text-foreground/60">{feature.description}</p>
                </motion.div>
              );
            })}
          </motion.div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 relative">
        <div className="container">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">
              How It Works
            </h2>
          </motion.div>

          <motion.div
            className="grid md:grid-cols-4 gap-6"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {[
              { step: "1", title: "Choose Committee", desc: "Select from UNSC, WHO, Climate Summit, and more" },
              { step: "2", title: "Pick Your Country", desc: "Represent any nation and debate their positions" },
              { step: "3", title: "Debate AI", desc: "Engage in realistic debate with intelligent opponents" },
              { step: "4", title: "Get Feedback", desc: "Receive detailed analysis and improvement suggestions" },
            ].map((item, i) => (
              <motion.div
                key={i}
                className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-md p-6 text-center"
                variants={itemVariants}
              >
                <div className="text-4xl font-bold text-blue-400 mb-4">{item.step}</div>
                <h3 className="text-lg font-bold mb-2">{item.title}</h3>
                <p className="text-foreground/60 text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="py-20 px-4 relative">
        <div className="container">
          <motion.div
            className="text-center mb-16"
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <h2 className="text-4xl md:text-5xl font-bold mb-4 gradient-text">
              What Users Say
            </h2>
          </motion.div>

          <motion.div
            className="grid md:grid-cols-3 gap-6"
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true }}
          >
            {testimonials.map((testimonial, i) => (
              <motion.div
                key={i}
                className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-md p-6"
                variants={itemVariants}
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="h-12 w-12 rounded-full bg-gradient-to-br from-blue-400 to-purple-600 flex items-center justify-center font-bold">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <div className="font-bold">{testimonial.name}</div>
                    <div className="text-sm text-foreground/60">{testimonial.role}</div>
                  </div>
                </div>
                <p className="text-foreground/80 italic">"{testimonial.text}"</p>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4 relative">
        <div className="container">
          <motion.div
            className="rounded-xl border border-white/10 bg-white/5 backdrop-blur-md p-12 text-center max-w-2xl mx-auto"
            initial={{ opacity: 0, scale: 0.95 }}
            whileInView={{ opacity: 1, scale: 1 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 } as any}
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Ready to Become an Elite Debater?
            </h2>
            <p className="text-foreground/60 mb-8">
              Join thousands of Model UN competitors who are improving their skills with MUNMind
            </p>
            <Button
              onClick={() => (window.location.href = getLoginUrl())}
              size="lg"
              className="bg-gradient-to-r from-blue-500 to-purple-600 hover:from-blue-600 hover:to-purple-700"
            >
              Start Your First Debate
              <ArrowRight className="ml-2 h-5 w-5" />
            </Button>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-white/10 py-8 px-4">
        <div className="container text-center text-foreground/60">
          <p>&copy; 2026 MUNMind. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
