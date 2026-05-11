'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import {
  PieChart, Pie, Cell, ResponsiveContainer, Tooltip,
  BarChart, Bar, XAxis, YAxis, CartesianGrid,
  AreaChart, Area
} from 'recharts';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card';

const COLORS = ['#2563eb', '#0ea5e9', '#8b5cf6', '#10b981', '#f59e0b', '#ec4899', '#6366f1'];

const fadeUp = {
  hidden: { opacity: 0, y: 20 },
  show: { opacity: 1, y: 0, transition: { duration: 0.5, ease: 'easeOut' } },
};

export default function ChartsSection() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [yAxisWidth, setYAxisWidth] = useState(150);

  useEffect(() => {
    const updateWidth = () => setYAxisWidth(window.innerWidth < 640 ? 90 : 150);
    updateWidth();
    window.addEventListener('resize', updateWidth);
    return () => window.removeEventListener('resize', updateWidth);
  }, []);

  useEffect(() => {
    fetch('/api/charts')
      .then(res => res.json())
      .then(json => {
        if (json.success) setData(json.charts);
      })
      .catch(err => console.error('Error fetching charts:', err))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 mb-20">
        <div className="h-64 lg:h-96 rounded-3xl bg-muted/50 animate-pulse" />
        <div className="h-64 lg:h-96 rounded-3xl bg-muted/50 animate-pulse" />
      </div>
    );
  }

  if (!data) return null;

  return (
    <div className="space-y-12 mb-32">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">

        {/* Phase Breakdown Donut */}
        <motion.div variants={fadeUp}>
          <Card className="rounded-3xl border-border h-full shadow-lg">
            <CardHeader>
              <CardTitle>Study Phase Distribution</CardTitle>
              <CardDescription>Composition of clinical trials by current development phase.</CardDescription>
            </CardHeader>
            <CardContent className="h-64 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={data.phaseBreakdown}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={5}
                    dataKey="value"
                    label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                  >
                    {data.phaseBreakdown.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

        {/* Growth Over Time Area Chart */}
        <motion.div variants={fadeUp}>
          <Card className="rounded-3xl border-border h-full shadow-lg">
            <CardHeader>
              <CardTitle>Inception Trends</CardTitle>
              <CardDescription>Annual study starts documented in the database.</CardDescription>
            </CardHeader>
            <CardContent className="h-64 sm:h-80">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={data.studiesOverTime}>
                  <defs>
                    <linearGradient id="colorCount" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.3}/>
                      <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <XAxis dataKey="year" stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="#94a3b8" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip />
                  <Area type="monotone" dataKey="count" stroke="#3b82f6" fillOpacity={1} fill="url(#colorCount)" strokeWidth={3} />
                </AreaChart>
              </ResponsiveContainer>
            </CardContent>
          </Card>
        </motion.div>

      </div>

      {/* Top Sponsors Bar Chart */}
      <motion.div variants={fadeUp}>
        <Card className="rounded-3xl border-border shadow-lg">
          <CardHeader>
            <CardTitle>Institutional Leadership</CardTitle>
            <CardDescription>Top organizations by volume of documented clinical trials.</CardDescription>
          </CardHeader>
          <CardContent className="h-64 sm:h-80 lg:h-96 pb-12">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.sponsorRankings}
                layout="vertical"
                margin={{ left: yAxisWidth < 100 ? 0 : 40, right: 20 }}
              >
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#e2e8f0" />
                <XAxis type="number" hide />
                <YAxis
                  dataKey="name"
                  type="category"
                  width={yAxisWidth}
                  fontSize={12}
                  tickLine={false}
                  axisLine={false}
                  tick={{ fill: 'currentColor' }}
                />
                <Tooltip cursor={{ fill: 'transparent' }} />
                <Bar dataKey="studies" radius={[0, 4, 4, 0]}>
                  {data.sponsorRankings.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </motion.div>
    </div>
  );
}
