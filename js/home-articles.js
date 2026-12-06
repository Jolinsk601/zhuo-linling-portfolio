import {
  isSupabaseConfigured,
  listPublishedArticles,
} from "./article-service.js";

const list = document.querySelector("#homeArticleList");
const note = document.querySelector("#homeArticleNote");

function formatDate(value) {
  if (!value) return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}.${month}.${day}`;
}

function hasCover(article) {
  return Boolean(article.cover_url && String(article.cover_url).trim());
}

function articleHref(article) {
  return `writing/article.html?slug=${encodeURIComponent(article.slug)}`;
}

function pickEditorial(articles) {
  const covers = articles.filter(hasCover).slice(0, 2);
  const used = new Set(covers.map((article) => article.slug));
  const poster = articles.find((article) => !hasCover(article) && !used.has(article.slug)) || null;
  return { covers, poster };
}

function createCoverCard(article, role) {
  const card = document.createElement("a");
  card.className = `home-cover-card ${role}`;
  card.href = articleHref(article);

  const media = document.createElement("div");
  media.className = "home-cover-media";
  const image = document.createElement("img");
  image.src = article.cover_url;
  image.alt = "";
  image.decoding = "async";
  if (role !== "is-primary") image.loading = "lazy";
  image.addEventListener("error", () => {
    const poster = createPosterCard(article);
    poster.className = "home-poster-card";
    card.replaceWith(poster);
  });
  media.append(image);

  const meta = document.createElement("p");
  meta.className = "home-card-meta";
  meta.textContent = `${article.category || "文章"} · ${formatDate(article.published_at)}`;

  const title = document.createElement("h3");
  title.textContent = article.title;

  card.append(media, meta, title);
  return card;
}

function createPosterCard(article) {
  const card = document.createElement("a");
  card.className = "home-poster-card";
  card.href = articleHref(article);

  const kicker = document.createElement("p");
  kicker.className = "home-poster-kicker";
  kicker.textContent = `${article.category || "文章"} · ${formatDate(article.published_at)}`;

  const title = document.createElement("h3");
  title.textContent = article.title;

  const cue = document.createElement("span");
  cue.className = "home-poster-cue";
  cue.textContent = "阅读全文 ↗";

  card.append(kicker, title, cue);
  return card;
}

function renderEditorial(articles) {
  const { covers, poster } = pickEditorial(articles);
  const nodes = [];
  if (covers[0]) nodes.push(createCoverCard(covers[0], "is-primary"));
  if (covers[1]) nodes.push(createCoverCard(covers[1], "is-secondary"));
  if (poster) nodes.push(createPosterCard(poster));
  list.replaceChildren(...nodes);
  if (!nodes.length) {
    note.hidden = false;
    note.textContent = "还没有已发布文章。登录管理后台即可创建第一篇。";
    return;
  }
  note.textContent = "";
  note.hidden = true;
}

async function load() {
  if (!list || !note) return;
  if (!isSupabaseConfigured) {
    note.hidden = false;
    note.textContent = "文章系统已经就绪，连接 Supabase 后即可在后台发布第一篇文章。";
    return;
  }

  try {
    const articles = await listPublishedArticles(30);
    renderEditorial(articles);
  } catch (error) {
    console.error("Failed to load articles", error);
    note.hidden = false;
    note.textContent = "文章暂时无法加载，请稍后再试。";
  }
}

load();
