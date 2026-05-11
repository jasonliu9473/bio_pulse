import { ChromaClient } from 'chromadb';
import { pipeline } from '@xenova/transformers';

// ChromaDB HTTP server config (must match Docker container)
const CHROMA_HOST = process.env.CHROMA_HOST || 'localhost';
const CHROMA_PORT = parseInt(process.env.CHROMA_PORT || '8000', 10);
const COLLECTION_NAME = 'bio_pulse_studies';
const EMBEDDING_MODEL = 'all-MiniLM-L6-v2';

let extractor = null;

/**
 * Loads the embedding model (singleton)
 */
async function getExtractor() {
    if (!extractor) {
        extractor = await pipeline('feature-extraction', `Xenova/${EMBEDDING_MODEL}`);
    }
    return extractor;
}

/**
 * Generates an embedding for a string using the same model as Python.
 */
async function embed(text) {
    const extract = await getExtractor();
    const output = await extract(text, { pooling: 'mean', normalize: true });
    return Array.from(output.data);
}

/**
 * Searches the clinical trial vector store.
 */
export async function searchStudies(query, limit = 5) {
    console.info(`[Vector] Connecting to ChromaDB at http://${CHROMA_HOST}:${CHROMA_PORT}`);
    
    const client = new ChromaClient({
        ssl: false,
        host: CHROMA_HOST,
        port: CHROMA_PORT,
    });

    let collection;
    try {
        collection = await client.getCollection({ name: COLLECTION_NAME });
    } catch (err) {
        throw new Error(
            `ChromaDB connection failed (http://${CHROMA_HOST}:${CHROMA_PORT}). ` +
            `Is the Docker container running? Original error: ${err.message}`
        );
    }

    const queryEmbedding = await embed(query);

    const results = await collection.query({
        queryEmbeddings: [queryEmbedding],
        nResults: limit
    });

    return results;
}
