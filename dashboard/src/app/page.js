'use client';

import { motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { Card, CardHeader, CardTitle, CardContent, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import ChartsSection from '@/components/ChartsSection';

//  Animation Variants 
const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.1 } },
};

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

//  Status Color Map (Light Theme Optimized) 
const STATUS_COLORS = {
  completed: '#2563eb', // blue-600
  recruiting: '#0ea5e9', // sky-500
  active_not_recruiting: '#8b5cf6', // violet-500
  terminated: '#ef4444', // red-500
  not_yet_recruiting: '#10b981', // emerald-500
  unknown: '#94a3b8', // slate-400
  withdrawn: '#f97316', // orange-500
  enrolling_by_invitation: '#eab308', // yellow-500
  suspended: '#ec4899', // pink-500
};

//  Stat "Feature" Card Component 
function FeatureStatCard({ title, value, description, icon }) {
  return (
    <motion.div variants={fadeUp}>
      <Card className="relative flex flex-col h-full group transition-shadow hover:shadow-md overflow-hidden">
        <div className="absolute inset-x-0 -top-px h-px w-full bg-gradient-to-r from-transparent via-primary to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        <CardHeader className="pb-2">
          <div className="mb-4 flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
            {icon}
          </div>
          <CardTitle className="text-2xl sm:text-3xl">{value}</CardTitle>
        </CardHeader>
        <CardContent>
          <p className="font-semibold text-foreground">{title}</p>
          <CardDescription className="mt-2">{description}</CardDescription>
        </CardContent>
      </Card>
    </motion.div>
  );
}

export default function SalientMarketingPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/stats')
      .then((r) => r.json())
      .then((json) => setData(json))
      .catch((err) => setData({ success: false, error: err.message }))
      .finally(() => setLoading(false));
  }, []);

  //  Loading Skeleton 
  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-6 lg:px-8 py-20 animate-pulse">
        <div className="mx-auto max-w-2xl text-center mb-16">
          <div className="h-6 w-48 bg-muted rounded-full mx-auto mb-6" />
          <div className="h-12 w-full max-w-lg bg-muted rounded-lg mx-auto" />
        </div>
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-3 mb-20">
          {[1, 2, 3].map((i) => (
            <div key={i} className="h-56 rounded-2xl bg-muted/80 shadow-sm ring-1 ring-border" />
          ))}
        </div>
      </div>
    );
  }

  //  Error State 
  if (!data?.success) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-24 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-destructive/10 mb-6">
          <svg className="h-8 w-8 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="9" cy="12" r="1" />
            <circle cx="15" cy="12" r="1" />
            <path d="M8 20v2h8v-2" />
            <path d="m12.5 17-.5-1-.5 1h1z" />
            <path d="M16 20a2 2 0 0 0 1.56-3.25 8 8 0 1 0-11.12 0A2 2 0 0 0 8 20" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold tracking-tight text-foreground">Platform Unavailable</h2>
        <p className="mt-4 text-base leading-7 text-muted-foreground">
          We couldn&apos;t connect to the analytical backend. Please make sure <code className="text-foreground bg-muted px-1 py-0.5 rounded">data/biopulse.db</code> exists and the pipeline has run.
        </p>
        {data?.error && (
          <div className="mt-8 overflow-hidden rounded-lg bg-card border border-border shadow">
            <pre className="p-4 text-left text-sm text-destructive overflow-x-auto whitespace-pre-wrap font-mono">
              Error details: {data.error}
            </pre>
          </div>
        )}
      </div>
    );
  }

  const { totalStudies, totalInterventions, statusDistribution } = data.stats;
  const maxCount = statusDistribution.length > 0 ? Math.max(...statusDistribution.map((s) => s.count)) : 1;

  return (
    <motion.div variants={container} initial="hidden" animate="show">

      {/*  Hero Section  */}
      <div className="relative isolate px-6 lg:px-8">
        {/* Glow backdrop behind hero */}
        <div className="absolute inset-x-0 -top-40 -z-10 transform-gpu overflow-hidden blur-3xl sm:-top-80" aria-hidden="true">
          <div className="relative left-[calc(50%-11rem)] aspect-[1155/678] w-[36.125rem] -translate-x-1/2 rotate-[30deg] bg-gradient-to-tr from-[#3b82f6] to-[#06b6d4] opacity-20 sm:left-[calc(50%-30rem)] sm:w-[72.1875rem]" style={{ clipPath: 'polygon(74.1% 44.1%, 100% 61.6%, 97.5% 26.9%, 85.5% 0.1%, 80.7% 2%, 72.5% 32.5%, 60.2% 62.4%, 52.4% 68.1%, 47.5% 58.3%, 45.2% 34.5%, 27.5% 76.7%, 0.1% 64.9%, 17.9% 100%, 27.6% 76.8%, 76.1% 97.7%, 74.1% 44.1%)' }}></div>
        </div>

        <motion.div variants={fadeUp} className="mx-auto max-w-3xl py-12 sm:py-16 text-center">
          <div className="hidden sm:mb-8 sm:flex sm:justify-center">
            <div className="relative rounded-full px-3 py-1 text-sm leading-6 text-muted-foreground ring-1 ring-border shadow-sm bg-background/50 backdrop-blur-sm transition">
              Announcing our new robust clinical data lake. <a href="#" className="font-semibold text-primary"><span className="absolute inset-0" aria-hidden="true" />Read more <span aria-hidden="true">&rarr;</span></a>
            </div>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-5xl lg:text-6xl text-balance">
            Real-time Clinical Analytics Engine
          </h1>
          <p className="mt-6 text-lg leading-8 text-muted-foreground text-pretty">
            Transform fragmented clinical trial data into actionable insights instantly. Bio-Pulse continually aggregates, structures, and visualizes trial metadata to power your research.
          </p>
        </motion.div>
      </div>

      {/*  Primary Stat Highlights (Features mapping)  */}
      <div className="mx-auto max-w-7xl px-6 lg:px-8 mt-4 mb-24">
        <div className="mx-auto grid max-w-2xl grid-cols-1 gap-8 sm:mt-12 lg:max-w-none lg:grid-cols-3">

          <FeatureStatCard
            title="Aggregated Studies"
            value={totalStudies.toLocaleString()}
            description="Normalized clinical trial records currently synced in our fast local data warehouse."
            icon={
              <svg className="h-5 w-5 text-blue-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6" />
                <path d="M18 9h1.5a2.5 2.5 0 0 0 0-5H18" />
                <path d="M18 2H6v7a6 6 0 0 0 12 0V2Z" />
              </svg>
            }
          />

          <FeatureStatCard
            title="Tracked Interventions"
            value={totalInterventions.toLocaleString()}
            description="Distinct therapeutic interventions documented and mapped across multiple trial phases."
            icon={
              <svg className="h-5 w-5 text-indigo-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <circle cx="12" cy="12" r="10" />
                <line x1="22" y1="12" x2="18" y2="12" />
                <line x1="6" y1="12" x2="2" y2="12" />
                <line x1="12" y1="6" x2="12" y2="2" />
                <line x1="12" y1="22" x2="12" y2="18" />
              </svg>
            }
          />

          <FeatureStatCard
            title="Status Categories"
            value={statusDistribution.length}
            description="Detailed operational visibility mapped into clean, standardized status buckets."
            icon={
              <svg className="h-5 w-5 text-cyan-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            }
          />
        </div>
      </div>

      {/*  Status Distribution Insight Section  */}
      <motion.div variants={fadeUp} className="mx-auto max-w-7xl px-6 lg:px-8 pb-32">
        <div className="dark">
          <Card className="rounded-3xl border-border p-8 shadow-2xl xl:p-14">
            <div className="md:flex md:items-center md:justify-between mb-10">
              <div>
                <CardTitle className="text-2xl font-bold tracking-tight text-foreground">Trial Status Distribution</CardTitle>
                <CardDescription className="mt-2 text-base text-muted-foreground">
                  A live pulse on current study progression metrics across the ingested portfolio.
                </CardDescription>
              </div>
              <div className="mt-4 md:mt-0">
                <Badge variant="secondary" className="gap-x-1.5 px-3 py-1.5 font-medium shadow-sm">
                  <span className="h-1.5 w-1.5 rounded-full bg-blue-500 shadow-[0_0_8px_rgba(59,130,246,0.8)]"></span>
                  Live Feed
                </Badge>
              </div>
            </div>

          <div className="grid grid-cols-1 gap-y-4">
            {statusDistribution.map((item, idx) => {
              const color = STATUS_COLORS[item.status] ?? '#64748b';
              const pct = Math.max((item.count / maxCount) * 100, 1.5);
              const label = (item.status ?? 'unknown').replace(/_/g, ' ');

              return (
                <div key={item.status ?? idx} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-6 group">
                  {/* Label */}
                  <div className="flex items-center gap-3 sm:w-64 shrink-0">
                    <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-muted shadow-sm ring-1 ring-border">
                      <span className="h-2 w-2 rounded-full" style={{ background: color }} />
                    </span>
                    <span className="text-sm font-medium text-foreground capitalize truncate transition-colors">
                      {label}
                    </span>
                  </div>

                  {/* Bar and count */}
                  <div className="flex flex-1 items-center gap-4">
                    <div className="flex-1 h-3 rounded-full bg-muted shadow-inner overflow-hidden">
                      <motion.div
                        className="h-full rounded-full relative"
                        style={{ background: color }}
                        initial={{ width: 0 }}
                        animate={{ width: `${pct}%` }}
                        transition={{ delay: 0.1 + idx * 0.05, duration: 0.8, ease: 'easeOut' }}
                      >
                        <div className="absolute inset-0 bg-white/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                      </motion.div>
                    </div>

                    <div className="w-24 shrink-0 flex items-center justify-between">
                      <span className="text-sm font-bold text-foreground tabular-nums">{item.count}</span>
                      <span className="text-xs text-muted-foreground tabular-nums">
                        {((item.count / totalStudies) * 100).toFixed(1)}%
                      </span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          </Card>
        </div>
      </motion.div>
      
      {/*  Native Analytics Visualizations  */}
      <div className="mx-auto max-w-7xl px-6 lg:px-8">
        <div className="mx-auto max-w-2xl lg:text-center mb-12">
          <h2 className="text-base font-semibold leading-7 text-primary">Native Intelligence</h2>
          <p className="mt-2 text-3xl font-bold tracking-tight text-foreground sm:text-4xl">
            Multi-Dimensional Analysis
          </p>
          <p className="mt-6 text-lg leading-8 text-muted-foreground">
            Native real-time aggregations calculated directly from the Bio-Pulse clinical database.
          </p>
        </div>
        <ChartsSection />
      </div>

      {/*  Tableau Public Dashboard Embed  */}
      <motion.div variants={fadeUp} className="mx-auto max-w-7xl px-6 lg:px-8 pb-32">
        <Card className="rounded-3xl border-border p-8 shadow-2xl xl:p-14 overflow-hidden bg-background">
          <div className="md:flex md:items-center md:justify-between mb-8">
            <div>
              <CardTitle className="text-2xl font-bold tracking-tight text-foreground">Interactive Portfolio Analytics</CardTitle>
              <CardDescription className="mt-2 text-base text-muted-foreground">
                Explore advanced slices of trial data including phase breakdowns, chronological studies timelines, and sponsor classifications powered by Tableau.
              </CardDescription>
            </div>
            <div className="mt-4 md:mt-0">
               <Badge variant="outline" className="gap-x-1.5 px-3 py-1.5 font-medium shadow-sm border-border bg-muted/50">
                  <svg className="h-4 w-4 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M21.21 15.89A10 10 0 1 1 8 2.83" />
                    <path d="M22 12A10 10 0 0 0 12 2v10z" />
                  </svg>
                  Tableau Embed
                </Badge>
            </div>
          </div>
          
          <div className="relative w-full overflow-hidden rounded-xl border border-border bg-[#f5f5f5] h-[400px] sm:h-[600px] lg:h-[850px]">
            <iframe
              title="Bio-Pulse Tableau Dashboard"
              src="https://public.tableau.com/views/bio-pulsedata/Dashboard1?:showVizHome=no&:embed=true"
              width="100%"
              height="100%"
              allowFullScreen
              className="absolute inset-0 w-full h-full"
            ></iframe>
          </div>
        </Card>
      </motion.div>

    </motion.div>
  );
}
