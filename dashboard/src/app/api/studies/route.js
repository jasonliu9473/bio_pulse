import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const page = parseInt(searchParams.get('page') || '1', 10);
  const limit = parseInt(searchParams.get('limit') || '10', 10);
  const status = searchParams.get('status');
  const q = searchParams.get('q');
  
  const offset = (page - 1) * limit;
  
  let baseQuery = 'FROM studies WHERE 1=1';
  const params = [];
  
  if (status && status !== 'all') {
    baseQuery += ' AND overall_status = ?';
    params.push(status);
  }
  
  if (q) {
    baseQuery += ' AND (brief_title LIKE ? OR conditions LIKE ?)';
    params.push(`%${q}%`, `%${q}%`);
  }
  
  try {
    // Count total matches
    const countSql = `SELECT COUNT(*) as count ${baseQuery}`;
    const totalCount = query(countSql, params).rows[0].count;
    
    // Fetch current page items
    const studiesSql = `SELECT nct_id, brief_title, sponsor, overall_status, phases, start_date, enrollment ${baseQuery} ORDER BY start_date DESC LIMIT ? OFFSET ?`;
    const studiesParams = [...params, limit, offset];
    const studies = query(studiesSql, studiesParams).rows;
    
    return NextResponse.json({
      success: true,
      studies,
      pagination: {
        totalItems: totalCount,
        totalPages: Math.ceil(totalCount / limit),
        currentPage: page,
        itemsPerPage: limit
      }
    });
  } catch (error) {
    console.error('API /api/studies error:', error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch studies' },
      { status: 500 }
    );
  }
}
