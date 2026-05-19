import React from "react";
import { useAuth } from "@/_core/hooks/useAuth";
import { useLocation } from "wouter";
import { getLoginUrl } from "@/const";
import "../styles/landing.css";

export default function CustomLanding() {
  const { user } = useAuth();
  const [, navigate] = useLocation();

  const handleStartDebate = () => {
    if (user) {
      navigate("/dashboard");
    } else {
      window.location.href = getLoginUrl();
    }
  };

  const handleLogin = () => {
    window.location.href = getLoginUrl();
  };

  return (
    <div className="landing-page">
      {/* Navigation */}
      <nav className="landing-nav">
        <a href="/" className="landing-logo">
          MUN<span>Mind</span>
        </a>
        <ul className="landing-nav-links">
          <li>
            <a href="#features">Features</a>
          </li>
          <li>
            <a href="#testimonials">Testimonials</a>
          </li>
          <li>
            <a href="#cta">Get Started</a>
          </li>
        </ul>
        <button className="landing-nav-btn" onClick={handleLogin}>
          {user ? "Dashboard" : "Login"}
        </button>
      </nav>

      {/* Hero Section */}
      <section className="landing-hero">
        <div className="landing-hero-bg" />
        <div className="landing-hero-content">
          <div className="landing-hero-tag">
            <span>🚀 AI-Powered MUN Training</span>
          </div>
          <h1 className="landing-h1">
            Master Model UN with <em>Intelligent AI Opponents</em>
          </h1>
          <p className="landing-hero-sub">
            Practice realistic debates against AI delegates. Get instant feedback, improve your diplomacy skills, and dominate your MUN conferences.
          </p>
          <div className="landing-hero-actions">
            <button className="landing-btn-primary" onClick={handleStartDebate}>
              Start Debate Now
            </button>
            <button className="landing-btn-outline" onClick={() => document.getElementById("features")?.scrollIntoView({ behavior: "smooth" })}>
              Learn More
            </button>
          </div>
          <div className="landing-hero-stats">
            <div className="landing-hero-stat">
              <div className="landing-stat-num">10K+</div>
              <div className="landing-stat-lbl">Debates Completed</div>
            </div>
            <div className="landing-hero-stat">
              <div className="landing-stat-num">4.8★</div>
              <div className="landing-stat-lbl">User Rating</div>
            </div>
            <div className="landing-hero-stat">
              <div className="landing-stat-num">50+</div>
              <div className="landing-stat-lbl">Committees</div>
            </div>
          </div>
        </div>
      </section>

      {/* Marquee */}
      <div className="landing-marquee-wrap">
        <div className="landing-marquee-track">
          {Array(3)
            .fill(0)
            .map((_, i) => (
              <div key={i} className="landing-marquee-item">
                <span className="pip" />
                <span>Real-time AI Debates</span>
                <span className="pip" />
                <span>Instant Feedback</span>
                <span className="pip" />
                <span>Voice & Text Modes</span>
                <span className="pip" />
                <span>Performance Analytics</span>
              </div>
            ))}
        </div>
      </div>

      {/* Features Section */}
      <section className="landing-features-section" id="features">
        <div className="landing-section-eyebrow">Features</div>
        <h2 className="landing-h2">
          Everything You Need to <em>Excel in MUN</em>
        </h2>
        <p className="landing-body-text">
          MUNMind combines cutting-edge AI technology with proven debate training methodologies to help you become a confident, articulate delegate.
        </p>

        <div className="landing-features-grid">
          <div className="landing-feat-card">
            <div className="landing-feat-icon">🤖</div>
            <h3>AI Opponents</h3>
            <p>Debate against realistic AI delegates trained on real MUN procedures and diplomatic language.</p>
          </div>
          <div className="landing-feat-card">
            <div className="landing-feat-icon">🎤</div>
            <h3>Voice Mode</h3>
            <p>Practice speaking naturally with real-time voice recording and transcription using Whisper AI.</p>
          </div>
          <div className="landing-feat-card">
            <div className="landing-feat-icon">📊</div>
            <h3>Performance Analytics</h3>
            <p>Get detailed feedback on diplomacy, logic, persuasion, structure, and evidence quality.</p>
          </div>
          <div className="landing-feat-card">
            <div className="landing-feat-icon">⚡</div>
            <h3>POI System</h3>
            <p>Experience realistic Points of Information interruptions during your speeches.</p>
          </div>
          <div className="landing-feat-card">
            <div className="landing-feat-icon">🌍</div>
            <h3>50+ Committees</h3>
            <p>Practice in any committee from GA to specialized bodies with authentic topics.</p>
          </div>
          <div className="landing-feat-card">
            <div className="landing-feat-icon">📈</div>
            <h3>Progress Tracking</h3>
            <p>Monitor your improvement over time with detailed session history and statistics.</p>
          </div>
        </div>
      </section>

      {/* Testimonials Section */}
      <section className="landing-testimonials-section" id="testimonials">
        <div className="landing-section-eyebrow">Success Stories</div>
        <h2 className="landing-h2">
          Delegates Love <em>MUNMind</em>
        </h2>

        <div className="landing-testi-grid">
          <div className="landing-testi-card">
            <p className="landing-testi-text">
              "MUNMind helped me win Best Delegate at my first conference. The AI feedback was incredibly helpful!"
            </p>
            <div className="landing-testi-author">
              <div className="landing-testi-avatar">SA</div>
              <div className="landing-testi-info">
                <h4>Sarah Ahmed</h4>
                <p>Best Delegate, THIMUN 2024</p>
              </div>
            </div>
          </div>
          <div className="landing-testi-card">
            <p className="landing-testi-text">
              "The voice mode is a game-changer. I can practice speaking naturally without worrying about typing."
            </p>
            <div className="landing-testi-author">
              <div className="landing-testi-avatar">JK</div>
              <div className="landing-testi-info">
                <h4>James Kim</h4>
                <p>Outstanding Delegate, MUNUC 2024</p>
              </div>
            </div>
          </div>
          <div className="landing-testi-card">
            <p className="landing-testi-text">
              "The POI system is so realistic. I felt like I was in an actual debate chamber!"
            </p>
            <div className="landing-testi-author">
              <div className="landing-testi-avatar">EM</div>
              <div className="landing-testi-info">
                <h4>Emma Martinez</h4>
                <p>Honorable Mention, NMUN 2024</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="landing-cta-section" id="cta">
        <h2 className="landing-h2">
          Ready to <em>Master MUN</em>?
        </h2>
        <p>Join thousands of delegates improving their skills with MUNMind.</p>
        <button className="landing-btn-primary" onClick={handleStartDebate}>
          Start Your First Debate
        </button>
      </section>

      {/* Footer */}
      <footer className="landing-footer">
        <p className="landing-footer-left">&copy; 2024 MUNMind. All rights reserved.</p>
        <ul className="landing-footer-right">
          <li>
            <a href="#privacy">Privacy</a>
          </li>
          <li>
            <a href="#terms">Terms</a>
          </li>
          <li>
            <a href="#contact">Contact</a>
          </li>
        </ul>
      </footer>
    </div>
  );
}
