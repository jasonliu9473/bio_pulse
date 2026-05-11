import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const studiesCountRes = query('SELECT COUNT(*) as count FROM studies');
    const interventionsCountRes = query('SELECT COUNT(*) as count FROM interventions');

    const statusGroupRes = query(`
      SELECT overall_status as status, COUNT(*) as count
      FROM studies
      GROUP BY overall_status
      ORDER BY count DESC
    `);

    return NextResponse.json({
      success: true,
      stats: {
        totalStudies: parseInt(studiesCountRes.rows[0].count, 10),
        totalInterventions: parseInt(interventionsCountRes.rows[0].count, 10),
        statusDistribution: statusGroupRes.rows.map(row => ({
          status: row.status,
          count: parseInt(row.count, 10)
        }))
      }
    });

  } catch (error) {
    console.error('API /stats Error:', error);
    return NextResponse.json(
      { success: false, error: 'Database query failed' },
      { status: 500 }
    );
  }
}
