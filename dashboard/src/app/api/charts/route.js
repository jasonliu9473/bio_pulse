import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // 1. Phase Distribution (Donut Chart)
    const phaseRes = query(`
      SELECT phases as phase, COUNT(*) as count
      FROM studies
      WHERE phases IS NOT NULL AND phases != ''
      GROUP BY phases
      ORDER BY count DESC
    `);

    // 2. Top Sponsors (Bar Chart)
    const sponsorRes = query(`
      SELECT sponsor, COUNT(*) as count
      FROM studies
      GROUP BY sponsor
      ORDER BY count DESC
      LIMIT 10
    `);

    // 3. Trends Over Time (Studies Start Date by Year)
    const trendRes = query(`
      SELECT strftime('%Y', start_date) as year, COUNT(*) as count
      FROM studies
      WHERE start_date IS NOT NULL AND start_date != ''
      GROUP BY year
      ORDER BY year ASC
    `);

    return NextResponse.json({
      success: true,
      charts: {
        phaseBreakdown: phaseRes.rows.map(r => ({
          name: r.phase,
          value: r.count
        })),
        sponsorRankings: sponsorRes.rows.map(r => ({
          name: r.sponsor,
          studies: r.count
        })),
        studiesOverTime: trendRes.rows.map(r => ({
          year: r.year,
          count: r.count
        }))
      }
    });
  } catch (error) {
    console.error('API /api/charts error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to aggregate chart data' },
      { status: 500 }
    );
  }
}
