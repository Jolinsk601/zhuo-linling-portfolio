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

function getReadTime(bodyHtml = "") {
  const text = bodyHtml
    .replace(/<[^>]*>/g, " ")
    .replace(/&[a-z]+;/gi, " ")
    .replace(/\s+/g, "")
    .trim();
  return Math.max(1, Math.ceil(text.length / 500));
}

function renderArticle(article, index) {
  const item = document.createElement("article");
  item.className = "article-row";

  const meta = document.createElement("p");
  meta.className = "article-meta";
  meta.textContent = `${article.category || "ARTICLE"}\n${formatDate(article.published_at)}`;

  const content = document.createElement("div");
  content.className = "article-content";

  const headingRow = document.createElement("div");
  headingRow.className = "article-heading-row";

  const number = document.createElement("span");
  number.className = "article-number";
  number.setAttribute("aria-hidden", "true");
  number.textContent = String(index + 1).padStart(2, "0");

  const title = document.createElement("h3");
  const link = document.createElement("a");
  link.href = `writing/article.html?slug=${encodeURIComponent(article.slug)}`;
  link.textContent = article.title;
  title.append(link);

  const titleTags = document.createElement("div");
  titleTags.className = "article-title-tags";
  (article.tags || []).slice(0, 3).forEach((tag) => {
    const pill = document.createElement("span");
    pill.className = "article-tag";
    pill.textContent = `#${tag}`;
    titleTags.append(pill);
  });

  headingRow.append(number, title, titleTags);

  const excerpt = document.createElement("p");
  excerpt.className = "article-excerpt";
  excerpt.textContent = article.excerpt || "阅读全文";

  const support = document.createElement("div");
  support.className = "article-support";

  const readTime = document.createElement("span");
  readTime.className = "article-read-time";
  readTime.textContent = `${getReadTime(article.body_html)} min read`;
  support.append(readTime);

  content.append(headingRow, excerpt, support);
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
    const articles = await listPublishedArticles(3, { includeBody: true });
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
