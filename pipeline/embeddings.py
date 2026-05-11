import logging
import sqlite3
from pathlib import Path
from typing import List, Dict, Any

import chromadb
from chromadb.utils import embedding_functions
from langchain_text_splitters import RecursiveCharacterTextSplitter

from pipeline.config import DB_PATH, DATA_DIR

logger = logging.getLogger(__name__)

#  Configuration 
VECTOR_STORE_PATH = DATA_DIR / "vector_store"
COLLECTION_NAME = "bio_pulse_studies"
EMBEDDING_MODEL = "all-MiniLM-L6-v2"

def get_db_connection(db_path: str = str(DB_PATH)):
    conn = sqlite3.connect(db_path)
    conn.row_factory = sqlite3.Row
    return conn

def fetch_studies(conn: sqlite3.Connection) -> List[Dict[str, Any]]:
    """Retrieves text-rich fields from all studies in the database."""
    query = """
        SELECT nct_id, brief_title, brief_summary, eligibility_criteria, conditions, phases
        FROM studies
    """
    rows = conn.execute(query).fetchall()
    return [dict(row) for row in rows]

def chunk_study(study: Dict[str, Any], splitter: RecursiveCharacterTextSplitter) -> List[Dict[str, Any]]:
    """Splits a study's text into manageable chunks for embedding."""
    # Combine title, conditions, summary, and criteria for maximum context
    full_text = f"Title: {study['brief_title']}\n"
    full_text += f"Conditions: {study['conditions']}\n"
    full_text += f"Phase: {study['phases']}\n\n"
    full_text += f"Summary: {study['brief_summary']}\n\n"
    full_text += f"Eligibility Criteria: {study['eligibility_criteria']}"

    chunks = splitter.split_text(full_text)
    
    return [
        {
            "id": f"{study['nct_id']}_{i}",
            "text": chunk,
            "metadata": {
                "nct_id": study["nct_id"],
                "title": study["brief_title"],
                "phase": study["phases"] or "N/A",
                "chunk_index": i
            }
        }
        for i, chunk in enumerate(chunks)
    ]

def generate_embeddings(db_path: str = str(DB_PATH)):
    """Main entry point for generating embeddings and loading them into ChromaDB."""
    logger.info(f"Connecting to database: {db_path}")
    conn = get_db_connection(db_path)
    studies = fetch_studies(conn)
    conn.close()
    
    if not studies:
        logger.warning("No studies found in database. Run the pipeline (main.py) first.")
        return

    logger.info(f"Loaded {len(studies)} studies. Initializing ChromaDB at {VECTOR_STORE_PATH}")
    
    # Initialize Chroma Client (Dockerized)
    client = chromadb.HttpClient(host='localhost', port=8000)
    
    # Use local embedding function (Sentence Transformers)
    ef = embedding_functions.SentenceTransformerEmbeddingFunction(model_name=EMBEDDING_MODEL)
    
    collection = client.get_or_create_collection(
        name=COLLECTION_NAME,
        embedding_function=ef
    )

    # Initialize Text Splitter (approx 1000 characters with 10% overlap)
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=1000,
        chunk_overlap=100,
        separators=["\n\n", "\n", " ", ""]
    )

    logger.info("Processing studies into chunks...")
    all_docs = []
    all_metadatas = []
    all_ids = []

    for study in studies:
        chunks = chunk_study(study, splitter)
        for chunk in chunks:
            all_ids.append(chunk["id"])
            all_docs.append(chunk["text"])
            all_metadatas.append(chunk["metadata"])

    logger.info(f"Upserting {len(all_docs)} segments into vector store...")
    
    # Batch upsert (Chroma handles large batches, but we'll be safe)
    batch_size = 500
    for i in range(0, len(all_docs), batch_size):
        end = min(i + batch_size, len(all_docs))
        collection.upsert(
            ids=all_ids[i:end],
            documents=all_docs[i:end],
            metadatas=all_metadatas[i:end]
        )
        logger.info(f"Uploaded batch {i // batch_size + 1}")

    logger.info("RAG Engine ingestion complete.")

if __name__ == "__main__":
    generate_embeddings()
