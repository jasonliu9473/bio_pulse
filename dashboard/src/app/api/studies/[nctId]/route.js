import { NextResponse } from 'next/server';
import { query } from '@/lib/db';

export const dynamic = 'force-dynamic';

export async function GET(request, { params }) {
  const { nctId } = await params;
  
  if (!nctId) {
    return NextResponse.json({ success: false, error: 'nctId is required' }, { status: 400 });
  }
  
  try {
    const study = query('SELECT * FROM studies WHERE UPPER(nct_id) = UPPER(?)', [nctId]);
    if (!study.rows.length) {
      return NextResponse.json({ success: false, error: `Study with ID ${nctId} not found in database` }, { status: 404 });
    }
    
    const studyData = study.rows[0];
    
    // Fetch related tables
    const interventions = query('SELECT * FROM interventions WHERE nct_id = ?', [nctId]);
    const locations = query('SELECT * FROM locations WHERE nct_id = ?', [nctId]);
    const primaryOutcomes = query("SELECT * FROM outcomes WHERE nct_id = ? AND category = 'primary'", [nctId]);
    const secondaryOutcomes = query("SELECT * FROM outcomes WHERE nct_id = ? AND category = 'secondary'", [nctId]);
    
    return NextResponse.json({
      success: true,
      study: {
        ...studyData,
        interventions: interventions.rows,
        locations: locations.rows,
        outcomes: {
          primary: primaryOutcomes.rows,
          secondary: secondaryOutcomes.rows
        }
      }
    });
  } catch (error) {
    console.error(`API /api/studies/${nctId} error:`, error);
    return NextResponse.json(
      { success: false, error: 'Failed to fetch study details' },
      { status: 500 }
    );
  }
}
