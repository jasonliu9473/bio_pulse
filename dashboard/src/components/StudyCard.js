import Link from 'next/link';
import { Card, CardHeader, CardTitle, CardContent, CardFooter } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Calendar, Building2, FlaskConical } from 'lucide-react';

export default function StudyCard({ study }) {
  const { nct_id, brief_title, sponsor, overall_status, phases, start_date, enrollment } = study;

  return (
    <Link href={`/studies/${nct_id}`}>
      <Card className="h-full transition-all hover:shadow-lg hover:border-primary/20 group relative overflow-hidden">
        <div className="absolute inset-x-0 -top-px h-px w-full bg-gradient-to-r from-transparent via-primary/50 to-transparent opacity-0 transition-opacity duration-300 group-hover:opacity-100" />
        
        <CardHeader className="pb-3">
          <div className="flex justify-between items-start gap-4 mb-2">
            <span className="text-xs font-mono text-muted-foreground bg-muted px-2 py-0.5 rounded">
              {nct_id}
            </span>
            <Badge variant="secondary" className="capitalize whitespace-nowrap">
              {overall_status?.replace(/_/g, ' ')}
            </Badge>
          </div>
          <CardTitle className="text-lg line-clamp-2 min-h-[3.5rem] group-hover:text-primary transition-colors">
            {brief_title}
          </CardTitle>
        </CardHeader>

        <CardContent className="pb-3 space-y-3">
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Building2 className="h-4 w-4 shrink-0" />
            <span className="truncate">{sponsor}</span>
          </div>
          
          <div className="flex flex-wrap gap-x-4 gap-y-2">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <FlaskConical className="h-4 w-4 shrink-0" />
              <span>{phases || 'N/A'}</span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Calendar className="h-4 w-4 shrink-0" />
              <span>{start_date || 'TBD'}</span>
            </div>
          </div>
        </CardContent>

        <CardFooter className="pt-0 text-xs text-muted-foreground">
          {enrollment ? `${enrollment.toLocaleString()} participants` : 'Enrollment TBD'}
        </CardFooter>
      </Card>
    </Link>
  );
}
