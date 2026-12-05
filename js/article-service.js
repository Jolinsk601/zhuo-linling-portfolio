import {
  SUPABASE_ANON_KEY,
  SUPABASE_URL,
  isSupabaseConfigured,
} from "./supabase-config.js";

const SUPABASE_MODULE_URL =
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2/+esm";

let clientPromise;

export { isSupabaseConfigured };

export function getSupabaseClient() {
  if (!isSupabaseConfigured) return Promise.resolve(null);
  if (!clientPromise) {
    clientPromise = import(SUPABASE_MODULE_URL).then(({ createClient }) =>
      createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
        auth: {
          persistSession: true,
          autoRefreshToken: true,
          detectSessionInUrl: true,
        },
      }),
    );
  }
  return clientPromise;
}

function throwIfError(error) {
  if (error) throw error;
}

export async function listPublishedArticles(limit = 20, { includeBody = false } = {}) {
  const client = await getSupabaseClient();
  if (!client) return [];
  const now = new Date().toISOString();
  const { data, error } = await client
    .from("articles")
    .select(`id,slug,title,excerpt,cover_url,category,tags,published_at${includeBody ? ",body_html" : ""}`)
    .eq("status", "published")
    .lte("published_at", now)
    .order("published_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  throwIfError(error);
  return data ?? [];
}

export async function getPublishedArticle(slug) {
  const client = await getSupabaseClient();
  if (!client) return null;
  const now = new Date().toISOString();
  const { data, error } = await client
    .from("articles")
    .select(
      "id,slug,title,excerpt,body_html,cover_url,category,tags,published_at,updated_at",
    )
    .eq("slug", slug)
    .eq("status", "published")
    .lte("published_at", now)
    .maybeSingle();
  throwIfError(error);
  return data;
}

export async function getSession() {
  const client = await getSupabaseClient();
  if (!client) return null;
  const { data, error } = await client.auth.getSession();
  throwIfError(error);
  return data.session;
}

export async function signIn(email, password) {
  const client = await getSupabaseClient();
  if (!client) throw new Error("Supabase 尚未配置");
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  throwIfError(error);
  return data.session;
}

export async function onAuthStateChange(callback) {
  const client = await getSupabaseClient();
  if (!client) return null;
  const { data } = client.auth.onAuthStateChange(callback);
  return data.subscription;
}

export async function updatePassword(password) {
  const client = await getSupabaseClient();
  if (!client) throw new Error("Supabase 尚未配置");
  const { data, error } = await client.auth.updateUser({ password });
  throwIfError(error);
  return data.user;
}

export async function signOut() {
  const client = await getSupabaseClient();
  if (!client) return;
  const { error } = await client.auth.signOut();
  throwIfError(error);
}

export async function listAdminArticles() {
  const client = await getSupabaseClient();
  if (!client) return [];
  const { data, error } = await client
    .from("articles")
    .select(
      "id,slug,title,excerpt,body_html,cover_url,category,tags,status,published_at,created_at,updated_at",
    )
    .order("updated_at", { ascending: false })
    .order("id", { ascending: false });
  throwIfError(error);
  return data ?? [];
}

export async function saveArticle(article) {
  const client = await getSupabaseClient();
  if (!client) throw new Error("Supabase 尚未配置");
  const session = await getSession();
  if (!session?.user) throw new Error("请先登录");

  const payload = {
    slug: article.slug,
    title: article.title,
    excerpt: article.excerpt || null,
    body_html: article.body_html,
    cover_url: article.cover_url || null,
    category: article.category || null,
    tags: article.tags,
    status: article.status,
    published_at: article.published_at,
    author_id: session.user.id,
  };

  const query = article.id
    ? client.from("articles").update(payload).eq("id", article.id)
    : client.from("articles").insert(payload);
  const { data, error } = await query.select().single();
  throwIfError(error);
  return data;
}

export async function uploadArticleImage(file) {
  const client = await getSupabaseClient();
  if (!client) throw new Error("Supabase 尚未配置");
  const session = await getSession();
  if (!session?.user) throw new Error("请先登录");

  const extension = file.name.split(".").pop()?.toLowerCase() || "bin";
  const safeName = file.name
    .replace(/\.[^.]+$/, "")
    .replace(/[^a-zA-Z0-9_-]+/g, "-")
    .replace(/^-+|-+$/g, "") || "cover";
  const path = `${session.user.id}/${Date.now()}-${safeName}.${extension}`;
  const { error } = await client.storage
    .from("article-images")
    .upload(path, file, { cacheControl: "3600", upsert: false });
  throwIfError(error);
  return client.storage.from("article-images").getPublicUrl(path).data.publicUrl;
}

export async function generateArticleMetadata({ title, bodyText }) {
  const client = await getSupabaseClient();
  if (!client) throw new Error("Supabase 尚未配置");
  const session = await getSession();
  if (!session?.user) throw new Error("请先登录");

  const { data, error } = await client.functions.invoke("article-metadata", {
    body: { title, bodyText },
  });
  if (error) {
    let message = error.message || "AI 发布信息生成失败";
    try {
      const details = await error.context?.json();
      if (details?.error) message = details.error;
    } catch {
      // Keep the SDK error when the function does not return JSON.
    }
    throw new Error(message);
  }
  if (!data?.category || !data?.excerpt || !Array.isArray(data?.tags)) {
    throw new Error("AI 返回的数据格式不完整，请重试");
  }
  return data;
}
