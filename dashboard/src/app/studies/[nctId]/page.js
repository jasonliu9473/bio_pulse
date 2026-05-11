'use client';

import { useState, useEffect, use } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { 
  ChevronLeft, Building2, FlaskConical, Users, 
  MapPin, ClipboardList, Info, Microscope, Loader2,
  AlertCircle
} from 'lucide-react';
import { Badge } from '@/components/ui/badge';
import { Card, CardHeader, CardTitle, CardContent } from '@/components/ui/card';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '@/components/ui/tabs';
import { Table, TableHeader, TableRow, TableHead, TableBody, TableCell } from '@/components/ui/table';
import dynamic from 'next/dynamic';

const StudyMap = dynamic(() => import('@/components/StudyMap'), { 
  ssr: false,
  loading: () => <div className="h-[300px] sm:h-[500px] w-full bg-muted animate-pulse rounded-2xl mb-8" />
});

const fadeUp = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0, transition: { duration: 0.4 } },
};

export default function StudyDetailPage({ params: paramsPromise }) {
  const params = use(paramsPromise);
  const { nctId } = params;

  const [study, setStudy] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchStudy = async () => {
      try {
        const res = await fetch(`/api/studies/${nctId}`);
        const json = await res.json();
        if (json.success) {
          setStudy(json.study);
        } else {
          setError(json.error || 'Study not found');
        }
      } catch (err) {
        setError('Network error or database failure');
      } finally {
        setLoading(false);
      }
    };

    fetchStudy();
  }, [nctId]);

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] space-y-4">
        <Loader2 className="h-12 w-12 text-primary animate-spin" />
        <p className="text-muted-foreground animate-pulse font-medium">Retrieving detailed protocol...</p>
      </div>
    );
  }

  if (error || !study) {
    return (
      <div className="mx-auto max-w-2xl px-6 py-24 text-center">
        <AlertCircle className="h-16 w-16 text-destructive mx-auto mb-6" />
        <h2 className="text-2xl font-bold text-foreground">Record Not Found</h2>
        <p className="mt-2 text-muted-foreground">{error}</p>
        <Link 
          href="/studies" 
          className="mt-8 inline-flex items-center gap-2 text-primary font-semibold hover:underline"
        >
          <ChevronLeft className="h-4 w-4" />
          Back to Study Index
        </Link>
      </div>
    );
  }

  return (
    <motion.div 
      initial="hidden" 
      animate="show" 
      className="mx-auto max-w-7xl px-6 lg:px-8 py-10"
    >
      {/* Breadcrumb */}
      <Link 
        href="/studies" 
        className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-primary transition-colors mb-8"
      >
        <ChevronLeft className="h-4 w-4" />
        Back to Clinical Index
      </Link>

      {/* Hero Header */}
      <motion.div variants={fadeUp} className="mb-12">
        <div className="flex flex-wrap items-center gap-3 mb-4">
          <span className="text-sm font-mono bg-muted text-muted-foreground px-2 py-1 rounded border border-border">
            {study.nct_id}
          </span>
          <Badge variant="secondary" className="px-3 py-1 text-sm capitalize">
            {study.overall_status?.replace(/_/g, ' ')}
          </Badge>
          <Badge variant="outline" className="px-3 py-1 text-sm border-primary/20 text-primary bg-primary/5">
            {study.study_type}
          </Badge>
        </div>
        <h1 className="text-3xl font-extrabold tracking-tight text-foreground sm:text-4xl lg:text-5xl mb-6">
          {study.brief_title}
        </h1>
        <div className="flex items-center gap-2 text-lg text-muted-foreground">
          <Building2 className="h-5 w-5 text-primary" />
          <span className="font-semibold text-foreground">{study.sponsor}</span>
          <span className="mx-2">•</span>
          <span className="capitalize">{study.sponsor_class}</span>
        </div>
      </motion.div>

      {/* Quick Stats Grid */}
      <motion.div variants={fadeUp} className="grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-12">
        <Card className="bg-muted/30 border-none">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-background flex items-center justify-center text-primary shadow-sm">
              <FlaskConical className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Phase</p>
              <p className="text-sm font-bold">{study.phases || 'Not Applicable'}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-muted/30 border-none">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-background flex items-center justify-center text-blue-500 shadow-sm">
              <Users className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Enrollment</p>
              <p className="text-sm font-bold">{study.enrollment?.toLocaleString() || 'TBD'}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-muted/30 border-none">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-background flex items-center justify-center text-indigo-500 shadow-sm">
              <Microscope className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Volunteers</p>
              <p className="text-sm font-bold">{study.healthy_volunteers ? 'Yes' : 'No'}</p>
            </div>
          </CardContent>
        </Card>
        <Card className="bg-muted/30 border-none">
          <CardContent className="p-4 flex items-center gap-4">
            <div className="h-10 w-10 rounded-full bg-background flex items-center justify-center text-emerald-500 shadow-sm">
              <ClipboardList className="h-5 w-5" />
            </div>
            <div>
              <p className="text-xs text-muted-foreground font-medium uppercase tracking-wider">Start Date</p>
              <p className="text-sm font-bold">{study.start_date || 'TBD'}</p>
            </div>
          </CardContent>
        </Card>
      </motion.div>

      {/* Main Content Tabs */}
      <motion.div variants={fadeUp}>
        <Tabs defaultValue="overview" className="space-y-8">
          <div className="overflow-x-auto">
          <TabsList className="w-full justify-start bg-transparent border-b border-border rounded-none h-12 p-0 gap-4 sm:gap-8 min-w-max">
            <TabsTrigger value="overview" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent shadow-none px-0 pb-3">
              Overview
            </TabsTrigger>
            <TabsTrigger value="outcomes" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent shadow-none px-0 pb-3">
              Outcomes
            </TabsTrigger>
            <TabsTrigger value="interventions" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent shadow-none px-0 pb-3">
              Interventions
            </TabsTrigger>
            <TabsTrigger value="locations" className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary data-[state=active]:bg-transparent shadow-none px-0 pb-3">
              Locations
            </TabsTrigger>
          </TabsList>
          </div>

          <TabsContent value="overview" className="space-y-8 animate-in fade-in slide-in-from-bottom-2">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              <div className="lg:col-span-2 space-y-8">
                <section>
                  <h3 className="text-xl font-bold mb-4 flex items-center gap-2">
                    <Info className="h-5 w-5 text-primary" />
                    Brief Summary
                  </h3>
                  <p className="text-lg leading-relaxed text-muted-foreground whitespace-pre-wrap">
                    {study.brief_summary}
                  </p>
                </section>
                {study.detailed_description && (
                  <section>
                    <h3 className="text-xl font-bold mb-4">Detailed Protocol</h3>
                    <div className="prose prose-slate max-w-none text-muted-foreground whitespace-pre-wrap">
                      {study.detailed_description}
                    </div>
                  </section>
                )}
              </div>
              <div className="space-y-6">
                <Card className="border border-border bg-card/50">
                  <CardHeader>
                    <CardTitle className="text-lg">Eligibility Criteria</CardTitle>
                  </CardHeader>
                  <CardContent className="text-sm text-balance whitespace-pre-wrap leading-relaxed">
                    {study.eligibility_criteria}
                  </CardContent>
                </Card>
                <div className="p-6 rounded-2xl bg-primary/5 border border-primary/10">
                  <h4 className="font-bold text-sm uppercase tracking-widest text-primary mb-4">Demographics</h4>
                  <ul className="space-y-3">
                    <li className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Sex</span>
                      <span className="font-semibold">{study.sex || 'All'}</span>
                    </li>
                    <li className="flex justify-between text-sm">
                      <span className="text-muted-foreground">Age Groups</span>
                      <span className="font-semibold">{study.age_groups || 'All ages'}</span>
                    </li>
                  </ul>
                </div>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="outcomes" className="animate-in fade-in slide-in-from-bottom-2 space-y-10">
            <section>
              <h3 className="text-xl font-bold mb-4 text-primary">Primary Outcome Measures</h3>
              <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="w-1/3 min-w-[140px]">Measure</TableHead>
                    <TableHead className="w-1/2 min-w-[180px]">Description</TableHead>
                    <TableHead className="min-w-[100px]">Time Frame</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {study.outcomes?.primary?.map((out, idx) => (
                    <TableRow key={idx}>
                      <TableCell className="font-medium">{out.measure}</TableCell>
                      <TableCell className="text-muted-foreground">{out.description || 'N/A'}</TableCell>
                      <TableCell>{out.time_frame || 'TBD'}</TableCell>
                    </TableRow>
                  ))}
                  {study.outcomes?.primary?.length === 0 && (
                    <TableRow><TableCell colSpan={3} className="text-center py-10 text-muted-foreground">No primary outcomes documented.</TableCell></TableRow>
                  )}
                </TableBody>
              </Table>
              </div>
            </section>

            {study.outcomes?.secondary?.length > 0 && (
              <section>
                <h3 className="text-xl font-bold mb-4 text-muted-foreground">Secondary Outcome Measures</h3>
                <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-1/3 min-w-[140px]">Measure</TableHead>
                      <TableHead className="w-1/2 min-w-[180px]">Description</TableHead>
                      <TableHead className="min-w-[100px]">Time Frame</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {study.outcomes.secondary.map((out, idx) => (
                      <TableRow key={idx}>
                        <TableCell className="font-medium">{out.measure}</TableCell>
                        <TableCell className="text-muted-foreground">{out.description || 'N/A'}</TableCell>
                        <TableCell>{out.time_frame || 'TBD'}</TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
                </div>
              </section>
            )}
          </TabsContent>

          <TabsContent value="interventions" className="animate-in fade-in slide-in-from-bottom-2 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {study.interventions?.map((inv, idx) => (
                <Card key={idx} className="bg-card">
                  <CardHeader className="pb-2">
                    <Badge variant="outline" className="w-fit mb-2 text-xs uppercase">{inv.type}</Badge>
                    <CardTitle className="text-xl">{inv.name}</CardTitle>
                  </CardHeader>
                  <CardContent>
                    <p className="text-muted-foreground">{inv.description || 'No detailed description available for this intervention.'}</p>
                  </CardContent>
                </Card>
              ))}
              {study.interventions?.length === 0 && (
                <div className="col-span-full py-20 text-center text-muted-foreground border-2 border-dashed border-border rounded-3xl">
                  No specific technological or therapeutic interventions cataloged.
                </div>
              )}
            </div>
          </TabsContent>

          <TabsContent value="locations" className="animate-in fade-in slide-in-from-bottom-2">
            <div className="bg-card border border-border rounded-3xl overflow-hidden">
               <div className="p-6 border-b border-border bg-muted/20 flex items-center justify-between">
                <div>
                  <h3 className="text-lg font-bold">Study Facilities</h3>
                  <p className="text-sm text-muted-foreground">{study.locations?.length || 0} active locations across the network.</p>
                </div>
                <MapPin className="h-6 w-6 text-primary" />
               </div>
               
               <div className="p-6">
                 <StudyMap locations={study.locations} />
               </div>

               <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 divide-x divide-y divide-border border-t border-border">
                  {study.locations?.map((loc, idx) => (
                    <div key={idx} className="p-6 hover:bg-muted/30 transition-colors">
                      <p className="font-bold text-foreground mb-1">{loc.facility}</p>
                      <p className="text-sm text-muted-foreground">
                        {loc.city}, {loc.state && `${loc.state}, `}{loc.country}
                      </p>
                      {loc.zip && <p className="text-xs text-muted-foreground mt-2">Postal: {loc.zip}</p>}
                    </div>
                  ))}
                  {study.locations?.length === 0 && (
                    <div className="col-span-full p-20 text-center text-muted-foreground">
                      Specific location metadata has not been extracted or released for this protocol.
                    </div>
                  )}
               </div>
            </div>
          </TabsContent>
        </Tabs>
      </motion.div>
    </motion.div>
  );
}
