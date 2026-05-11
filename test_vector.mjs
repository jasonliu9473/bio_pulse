import { searchStudies } from './dashboard/src/lib/vector.js';

async function test() {
    console.log('Testing vector search...');
    try {
        const results = await searchStudies('immunotherapy', 3);
        console.log('Search Results:', JSON.stringify(results, null, 2));
        if (results && results.ids && results.ids[0].length > 0) {
            console.log('SUCCESS: Retrieved studies.');
        } else {
            console.log('FAILURE: No studies retrieved.');
        }
    } catch (error) {
        console.error('Test Failed:', error);
    }
}

test();
