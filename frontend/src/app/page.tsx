import Link from "next/link";

export default function HomePage() {
  return (
    <div className="max-w-6xl mx-auto px-4 py-16">
      {/* Hero */}
      <section className="text-center mb-20">
        <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-brand-500/10 border border-brand-500/20 text-brand-400 text-sm mb-6">
          <span className="w-2 h-2 rounded-full bg-brand-500 animate-pulse"></span>
          AI-Powered Real Estate Analysis
        </div>
        
        <h1 className="text-4xl md:text-6xl font-bold mb-6 leading-tight">
          Analyze any property deal
          <br />
          <span className="text-brand-500">in seconds with AI</span>
        </h1>
        
        <p className="text-xl text-slate-400 max-w-2xl mx-auto mb-8">
          Paste a property URL or enter key numbers. Get instant ROI analysis, 
          risk assessment, and investor-grade recommendations.
        </p>
        
        <div className="flex flex-wrap justify-center gap-4">
          <Link href="/register" className="btn-primary text-lg px-8 py-3">
            Get 3 Free Analyses
          </Link>
          <Link href="/pricing" className="btn-secondary text-lg px-8 py-3">
            View Pricing
          </Link>
        </div>
      </section>

      {/* Features */}
      <section className="grid md:grid-cols-3 gap-6 mb-20">
        {[
          {
            icon: "🎯",
            title: "AI Deal Scoring",
            desc: "Proprietary algorithm analyzes 50+ data points to score each property objectively"
          },
          {
            icon: "📊",
            title: "Market Comparison",
            desc: "Compare any property against local market averages and trends"
          },
          {
            icon: "⚠️",
            title: "Risk Analysis",
            desc: "Identify potential red flags and market volatility factors"
          }
        ].map((feature, i) => (
          <div key={i} className="card text-center">
            <div className="text-4xl mb-4">{feature.icon}</div>
            <h3 className="text-lg font-semibold mb-2">{feature.title}</h3>
            <p className="text-slate-400">{feature.desc}</p>
          </div>
        ))}
      </section>

      {/* How it works */}
      <section className="mb-20">
        <h2 className="text-2xl font-bold text-center mb-10">How It Works</h2>
        <div className="grid md:grid-cols-3 gap-8">
          {[
            { step: "01", title: "Enter Property", desc: "Paste any property URL or enter details manually" },
            { step: "02", title: "AI Analysis", desc: "Our AI processes market data instantly" },
            { step: "03", title: "Get Insights", desc: "Receive ROI, risk score, and recommendations" }
          ].map((item, i) => (
            <div key={i} className="text-center">
              <div className="text-5xl font-bold text-brand-500/20 mb-2">{item.step}</div>
              <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
              <p className="text-slate-400">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="text-center card bg-gradient-to-br from-brand-500/10 to-slate-900 border-brand-500/20">
        <h2 className="text-2xl font-bold mb-4">Ready to find better deals?</h2>
        <p className="text-slate-400 mb-6">Start analyzing properties today with 3 free analyses.</p>
        <Link href="/register" className="btn-primary inline-block">
          Create Free Account
        </Link>
      </section>
    </div>
  );
}
