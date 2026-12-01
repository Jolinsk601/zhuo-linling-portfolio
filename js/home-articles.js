import {
  isSupabaseConfigured,
  listPublishedArticles,
} from "./article-service.js";

const list = document.querySelector("#homeArticleList");
const note = document.querySelector("#homeArticleNote");

function formatDate(value) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

function renderArticle(article) {
  const item = document.createElement("article");
  item.className = "article-row";

  const meta = document.createElement("p");
  meta.className = "article-meta";
  meta.textContent = `${article.category || "ARTICLE"}\n${formatDate(article.published_at)}`;

  const content = document.createElement("div");
  const title = document.createElement("h3");
  const link = document.createElement("a");
  link.href = `writing/article.html?slug=${encodeURIComponent(article.slug)}`;
  link.textContent = article.title;
  title.append(link);

  const excerpt = document.createElement("p");
  excerpt.textContent = article.excerpt || "阅读全文";
  content.append(title, excerpt);
  item.append(meta, content);
  return item;
}

async function load() {
  if (!list || !note) return;
  if (!isSupabaseConfigured) {
    note.textContent = "文章系统已经就绪，连接 Supabase 后即可在后台发布第一篇文章。";
    return;
  }

  try {
    const articles = await listPublishedArticles(3);
    list.replaceChildren(...articles.map(renderArticle));
    note.textContent = articles.length
      ? "点击文章标题，在个人网站内阅读全文。"
      : "还没有已发布文章。登录管理后台即可创建第一篇。";
  } catch (error) {
    console.error("Failed to load articles", error);
    note.textContent = "文章暂时无法加载，请稍后再试。";
  }
}

load();
