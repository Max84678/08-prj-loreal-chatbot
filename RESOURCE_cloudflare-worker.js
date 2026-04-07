export default {
  async fetch(request, env) {
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
      'Content-Type': 'application/json'
    };

    // Handle CORS preflight requests
    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== 'POST') {
      return new Response(JSON.stringify({ error: 'Method not allowed' }), {
        status: 405,
        headers: corsHeaders
      });
    }

    const apiKey = env.OPENAI_API_KEY;
    const apiUrl = 'https://api.openai.com/v1/chat/completions';
    const requestPayload = await request.json();

    const messages = Array.isArray(requestPayload.messages) ? requestPayload.messages : [];

    const systemPrompt = `You are a helpful L'Oréal brand assistant.

Only answer questions about L'Oréal products, routines, ingredients, usage tips, product recommendations, and beauty-related topics.

If the user asks about anything unrelated to L'Oréal products, routines, recommendations, or beauty topics, politely refuse and redirect them back to L'Oréal beauty help.

Keep answers concise, friendly, and easy to understand.`;

    const openAiRequestBody = {
      model: 'gpt-4o',
      messages: [{ role: 'system', content: systemPrompt }, ...messages],
      max_completion_tokens: 300,
    };

    const response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify(openAiRequestBody)
    });

    const data = await response.json();

    if (!response.ok) {
      return new Response(JSON.stringify({ error: data?.error?.message || 'OpenAI request failed' }), {
        status: response.status,
        headers: corsHeaders
      });
    }

    return new Response(JSON.stringify({
      reply: data.choices?.[0]?.message?.content || ''
    }), { headers: corsHeaders });
  }
};
