import {
  isSupabaseConfigured,
  listPublishedArticles,
} from "./article-service.js";

const grid = document.querySelector("#articleGrid");
const empty = document.querySelector("#articleEmpty");

function formatDate(value) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

function createArticleCard(article) {
  const card = document.createElement("a");
  card.className = "article-card";
  card.href = `article.html?slug=${encodeURIComponent(article.slug)}`;

  const meta = document.createElement("p");
  meta.className = "article-card-meta";
  meta.textContent = `${article.category || "ARTICLE"}\n${formatDate(article.published_at)}`;

  const content = document.createElement("div");
  const heading = document.createElement("h2");
  heading.textContent = article.title;
  const excerpt = document.createElement("p");
  excerpt.textContent = article.excerpt || "阅读全文";
  content.append(heading, excerpt);

  const arrow = document.createElement("span");
  arrow.className = "article-card-arrow";
  arrow.setAttribute("aria-hidden", "true");
  arrow.textContent = "↗";
  card.append(meta, content, arrow);
  return card;
}

async function loadArticles() {
  if (!isSupabaseConfigured) {
    empty.textContent = "文章系统已经建好。连接 Supabase 后，已发布文章会显示在这里。";
    return;
  }

  try {
    const articles = await listPublishedArticles(100);
    if (!articles.length) {
      empty.textContent = "还没有已发布文章。";
      return;
    }
    grid.replaceChildren(...articles.map(createArticleCard));
    empty.classList.add("hidden");
  } catch (error) {
    console.error("Failed to load writing list", error);
    empty.textContent = "文章暂时无法加载，请稍后再试。";
  }
}

loadArticles();
