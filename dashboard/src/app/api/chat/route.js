import { searchStudies } from '@/lib/vector';

export const dynamic = 'force-dynamic';

/**
 * POST /api/chat
 *
 * Accepts: { query: string }
 * Returns: text/event-stream (SSE)
 *
 * Event protocol:
 *   data: {"type":"sources","sources":["NCT...","NCT..."]}   — sent once before content
 *   data: {"type":"token","content":"Hello"}                 — one per LLM token
 *   data: {"type":"done"}                                    — stream finished
 *   data: {"type":"error","error":"..."}                     — on failure
 */
export async function POST(req) {
  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const send = (obj) =>
        controller.enqueue(encoder.encode(`data: ${JSON.stringify(obj)}\n\n`));

      try {
        const { query } = await req.json();

        if (!query) {
          send({ type: 'error', error: 'Query is required' });
          controller.close();
          return;
        }

        //  1. Vector retrieval 
        const searchResults = await searchStudies(query, 5);

        if (!searchResults?.documents?.length || !searchResults.documents[0]?.length) {
          send({ type: 'error', error: 'No relevant trial data found in the vector store.' });
          controller.close();
          return;
        }

        const context = searchResults.documents[0].join('\n\n---\n\n');
        const sources = [...new Set(searchResults.metadatas[0].map((m) => m.nct_id))];

        //  2. Send sources metadata before content starts 
        send({ type: 'sources', sources });

        //  3. Stream from Ollama 
        const ollamaHost = (process.env.OLLAMA_HOST || 'http://localhost:11434').replace(/\/+$/, '');
        const model = process.env.OLLAMA_MODEL || 'gemma4:27b';
        const fetchUrl = `${ollamaHost}/v1/chat/completions`;

        console.info(`[RAG Stream] → ${fetchUrl}  model=${model}`);

        const ollamaRes = await fetch(fetchUrl, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            model,
            stream: true,
            temperature: 0.2,
            messages: [
              {
                role: 'system',
                content:
                  'You are the Bio-Pulse Clinical Research Assistant. ' +
                  'Use the provided context to answer the user question accurately. ' +
                  'Cite relevant NCT IDs inline (e.g. NCT01234567). ' +
                  'Be concise but thorough.',
              },
              {
                role: 'user',
                content: `Context:\n${context}\n\nQuestion: ${query}`,
              },
            ],
          }),
        });

        if (!ollamaRes.ok) {
          const errBody = await ollamaRes.json().catch(() => ({}));
          const errMsg = errBody.error?.message || ollamaRes.statusText || 'LLM error';
          console.error('[RAG Stream] LLM error:', errBody);
          send({ type: 'error', error: `LLM Service Error: ${errMsg}` });
          controller.close();
          return;
        }

        //  4. Pipe streaming chunks 
        const reader = ollamaRes.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          // Ollama sends newline-delimited "data: {...}" lines
          const lines = buffer.split('\n');
          buffer = lines.pop(); // keep incomplete last line

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed || trimmed === 'data: [DONE]') continue;

            const raw = trimmed.startsWith('data: ') ? trimmed.slice(6) : trimmed;
            try {
              const parsed = JSON.parse(raw);
              const token = parsed.choices?.[0]?.delta?.content;
              if (token) send({ type: 'token', content: token });
            } catch {
              // skip malformed lines
            }
          }
        }

        send({ type: 'done' });
      } catch (err) {
        console.error('[RAG Stream] Unhandled error:', err);
        send({ type: 'error', error: err.message || 'Assistant failed to generate an answer.' });
      } finally {
        controller.close();
      }
    },
  });

  return new Response(stream, {
    headers: {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache',
      Connection: 'keep-alive',
    },
  });
}
