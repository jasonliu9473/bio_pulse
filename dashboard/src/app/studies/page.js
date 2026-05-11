'use client';

import { useState, useEffect, Suspense } from 'react';
import { useSearchParams, useRouter } from 'next/navigation';
import { motion } from 'framer-motion';
import { Input } from '@/components/ui/input';
import { Select } from '@/components/ui/select';
import { 
  Pagination, 
  PaginationContent, 
  PaginationItem, 
  PaginationLink, 
  PaginationNext, 
  PaginationPrevious,
  PaginationEllipsis
} from '@/components/ui/pagination';
import StudyCard from '@/components/StudyCard';
import { Search, Filter, Loader2, Database } from 'lucide-react';

const container = {
  hidden: { opacity: 0 },
  show: { opacity: 1, transition: { staggerChildren: 0.05 } },
};

const itemVariants = {
  hidden: { opacity: 0, y: 10 },
  show: { opacity: 1, y: 0 },
};

function StudiesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  
  const [params, setParams] = useState({
    q: searchParams.get('q') || '',
    status: searchParams.get('status') || 'all',
    page: parseInt(searchParams.get('page') || '1', 10),
  });

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStudies = async () => {
      setLoading(true);
      try {
        const query = new URLSearchParams({
          q: params.q,
          status: params.status,
          page: params.page,
          limit: 9
        });
        const res = await fetch(`/api/studies?${query.toString()}`);
        const json = await res.json();
        if (json.success) setData(json);
      } catch (error) {
        console.error('Error fetching studies:', error);
      } finally {
        setLoading(false);
      }
    };

    fetchStudies();
    
    // Update URL
    const url = new URL(window.location.href);
    url.searchParams.set('q', params.q);
    url.searchParams.set('status', params.status);
    url.searchParams.set('page', params.page);
    window.history.replaceState(null, '', url);
  }, [params]);

  const handleSearchChange = (e) => {
    setParams(prev => ({ ...prev, q: e.target.value, page: 1 }));
  };

  const handleStatusChange = (e) => {
    setParams(prev => ({ ...prev, status: e.target.value, page: 1 }));
  };

  const handlePageChange = (newPage) => {
    setParams(prev => ({ ...prev, page: newPage }));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="mx-auto max-w-7xl px-6 lg:px-8 py-10">
      
      {/* Header */}
      <div className="mb-10 text-center lg:text-left">
        <h1 className="text-3xl font-bold tracking-tight text-foreground sm:text-4xl">Clinical Study Index</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Browse and search through the entire Bio-Pulse clinical database.
        </p>
      </div>

      {/* Filters Bar */}
      <div className="flex flex-col md:flex-row gap-4 mb-10 items-center justify-between bg-card border border-border p-4 rounded-2xl shadow-sm">
        <div className="relative w-full lg:max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input 
            placeholder="Search by title or condition..." 
            className="pl-10"
            value={params.q}
            onChange={handleSearchChange}
          />
        </div>
        <div className="flex items-center gap-4 w-full lg:w-auto">
          <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground shrink-0">
            <Filter className="h-4 w-4" />
            <span>Filter:</span>
          </div>
          <Select 
            value={params.status}
            onChange={handleStatusChange}
            className="w-full lg:w-48"
          >
            <option value="all">Any Status</option>
            <option value="recruiting">Recruiting</option>
            <option value="completed">Completed</option>
            <option value="active_not_recruiting">Active, Not Recruiting</option>
            <option value="not_yet_recruiting">Not Yet Recruiting</option>
            <option value="withdrawn">Withdrawn</option>
            <option value="terminated">Terminated</option>
            <option value="suspended">Suspended</option>
          </Select>
        </div>
      </div>

      {/* Results */}
      {loading && !data ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <Loader2 className="h-10 w-10 text-primary animate-spin" />
          <p className="text-muted-foreground animate-pulse font-medium">Accessing clinical data lake...</p>
        </div>
      ) : (
        <div className="space-y-12">
          {data?.studies?.length > 0 ? (
            <motion.div 
              variants={container}
              initial="hidden"
              animate="show"
              className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {data.studies.map((study) => (
                <motion.div key={study.nct_id} variants={itemVariants}>
                  <StudyCard study={study} />
                </motion.div>
              ))}
            </motion.div>
          ) : (
            <div className="flex flex-col items-center justify-center py-24 text-center border-2 border-dashed border-border rounded-3xl">
              <Database className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-xl font-semibold">No matching trials found</h3>
              <p className="text-muted-foreground mt-2 max-w-sm">
                Try adjusting your search terms or filters to find more relevant clinical information.
              </p>
            </div>
          )}

          {/* Pagination */}
          {data?.pagination?.totalPages > 1 && (() => {
            const totalPages = data.pagination.totalPages;
            const cur = params.page;
            const windowStart = Math.max(1, Math.min(cur - 2, totalPages - 4));
            const windowEnd = Math.min(totalPages, windowStart + 4);
            const pageNums = Array.from({ length: windowEnd - windowStart + 1 }, (_, i) => windowStart + i);
            return (
              <Pagination className="mt-12">
                <PaginationContent>
                  <PaginationItem>
                    <PaginationPrevious
                      onClick={() => handlePageChange(Math.max(1, cur - 1))}
                      disabled={cur === 1}
                    />
                  </PaginationItem>

                  {windowStart > 1 && (
                    <>
                      <PaginationItem>
                        <PaginationLink onClick={() => handlePageChange(1)}>1</PaginationLink>
                      </PaginationItem>
                      {windowStart > 2 && <PaginationItem><PaginationEllipsis /></PaginationItem>}
                    </>
                  )}

                  {pageNums.map(p => (
                    <PaginationItem key={p}>
                      <PaginationLink
                        isActive={cur === p}
                        onClick={() => handlePageChange(p)}
                      >
                        {p}
                      </PaginationLink>
                    </PaginationItem>
                  ))}

                  {windowEnd < totalPages && (
                    <>
                      {windowEnd < totalPages - 1 && <PaginationItem><PaginationEllipsis /></PaginationItem>}
                      <PaginationItem>
                        <PaginationLink onClick={() => handlePageChange(totalPages)}>{totalPages}</PaginationLink>
                      </PaginationItem>
                    </>
                  )}

                  <PaginationItem>
                    <PaginationNext
                      onClick={() => handlePageChange(Math.min(totalPages, cur + 1))}
                      disabled={cur === totalPages}
                    />
                  </PaginationItem>
                </PaginationContent>
              </Pagination>
            );
          })()}
        </div>
      )}
    </div>
  );
}

export default function StudiesPage() {
  return (
    <Suspense fallback={
      <div className="flex items-center justify-center py-24">
        <Loader2 className="h-10 w-10 text-primary animate-spin" />
      </div>
    }>
      <StudiesContent />
    </Suspense>
  );
}
