export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== 'POST') return new Response('Method not allowed', { status: 405 });
  try {
    const stats = await request.json();
    if (!stats.column) return new Response(JSON.stringify({ error: '缺少统计信息' }), { status: 400 });

    const systemPrompt = `你是一个数据分析师。请根据统计摘要写一段简明的分析报告（不超过200字）。不需要JSON，纯文本。`;
    const userPrompt = `数据列 "${stats.column}" 统计：数据量${stats.count}，总和${stats.sum}，平均${stats.avg}，最大${stats.max}，最小${stats.min}，趋势${stats.trend>0?'上升':stats.trend<0?'下降':'持平'}。请生成分析报告。`;

    const apiBase = env.WORKBUDDY_API_BASE || 'https://api.workbuddy.ai/v1';
    const apiKey = env.WORKBUDDY_API_KEY;

    const glmResponse = await fetch(`${apiBase}/chat/completions`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
      body: JSON.stringify({
        model: 'glm-5.2',
        messages: [{ role: 'system', content: systemPrompt }, { role: 'user', content: userPrompt }],
        temperature: 0.3,
        max_tokens: 500
      })
    });

    if (!glmResponse.ok) throw new Error(`WorkBuddy API 错误: ${await glmResponse.text()}`);
    const glmData = await glmResponse.json();
    const text = glmData.choices[0].message.content.trim();
    return new Response(JSON.stringify({ text }), { headers: { 'Content-Type': 'application/json' } });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500, headers: { 'Content-Type': 'application/json' } });
  }
}