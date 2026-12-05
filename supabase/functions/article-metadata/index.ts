import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

const categories = ["AI 与产品", "产品实践", "商业观察", "创作与表达", "个人成长"];

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json; charset=utf-8" },
  });
}

function extractJson(value: string) {
  const fenced = value.match(/```(?:json)?\s*([\s\S]*?)```/i)?.[1];
  const candidate = fenced || value.match(/\{[\s\S]*\}/)?.[0];
  if (!candidate) throw new Error("模型没有返回 JSON");
  return JSON.parse(candidate);
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed" }, 405);

  try {
    const authorization = request.headers.get("Authorization");
    if (!authorization) return json({ error: "请先登录" }, 401);

    const supabase = createClient(
      Deno.env.get("SUPABASE_URL") ?? "",
      Deno.env.get("SUPABASE_ANON_KEY") ?? "",
      { global: { headers: { Authorization: authorization } } },
    );
    const { data: userData, error: userError } = await supabase.auth.getUser();
    if (userError || !userData.user) return json({ error: "登录状态无效" }, 401);

    const { data: admin, error: adminError } = await supabase
      .from("site_admins")
      .select("user_id")
      .eq("user_id", userData.user.id)
      .maybeSingle();
    if (adminError || !admin) return json({ error: "仅站点管理员可使用 AI 发布助手" }, 403);

    const { title, bodyText } = await request.json();
    if (typeof title !== "string" || !title.trim()) return json({ error: "缺少文章标题" }, 400);
    if (typeof bodyText !== "string" || bodyText.trim().length < 80) {
      return json({ error: "正文内容过短" }, 400);
    }

    const apiKey = Deno.env.get("DEEPSEEK_API_KEY");
    if (!apiKey) return json({ error: "尚未配置 DeepSeek API Key" }, 503);

    const prompt = `请为以下中文个人网站文章生成发布元数据。\n\n标题：${title.trim()}\n\n正文：${bodyText.trim().slice(0, 12000)}\n\n要求：\n1. category 必须且只能从以下分类中选择一个：${categories.join("、")}。\n2. tags 生成 3–5 个简洁、具体、不重复的中文标签，每个不超过 10 个字。\n3. excerpt 用 80–150 个中文字符准确概括核心观点，不使用“本文将”等套话，不夸大原文。\n4. 只返回 JSON，不要 Markdown：{"category":"","tags":[""],"excerpt":""}`;

    const response = await fetch("https://api.deepseek.com/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "deepseek-chat",
        temperature: 0.3,
        response_format: { type: "json_object" },
        messages: [
          { role: "system", content: "你是严谨的中文内容编辑，只依据原文生成元数据。" },
          { role: "user", content: prompt },
        ],
      }),
    });
    if (!response.ok) {
      console.error("DeepSeek request failed", response.status, await response.text());
      return json({ error: "模型服务暂时不可用，请稍后重试" }, 502);
    }

    const completion = await response.json();
    const result = extractJson(completion.choices?.[0]?.message?.content ?? "");
    const category = categories.includes(result.category) ? result.category : categories[0];
    const tags = Array.isArray(result.tags)
      ? [...new Set(result.tags.map((tag: unknown) => String(tag).trim()).filter(Boolean))].slice(0, 5)
      : [];
    const excerpt = String(result.excerpt ?? "").trim().slice(0, 360);
    if (!tags.length || !excerpt) throw new Error("模型返回内容不完整");

    return json({ category, tags, excerpt });
  } catch (error) {
    console.error("article-metadata failed", error);
    return json({ error: "生成失败，请稍后重试" }, 500);
  }
});
