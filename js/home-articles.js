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

function createArticleRow(article) {
  const row = document.createElement("a");
  row.className = "v2-article";
  row.href = articleHref(article);

  const time = document.createElement("time");
  time.innerHTML = "";
  time.append(formatDate(article.published_at), document.createElement("br"), article.category || "文章");

  const title = document.createElement("h3");
  title.textContent = article.title;

  const thumb = document.createElement("div");
  thumb.className = "v2-thumb";
  const showEmpty = () => {
    thumb.className = "v2-thumb is-empty";
    thumb.replaceChildren("READ ↗");
  };
  if (hasCover(article)) {
    const image = document.createElement("img");
    image.src = article.cover_url;
    image.alt = "";
    image.loading = "lazy";
    image.decoding = "async";
    image.addEventListener("error", showEmpty);
    thumb.append(image);
  } else {
    showEmpty();
  }

  row.append(time, title, thumb);
  return row;
}

function renderList(articles) {
  const nodes = articles.slice(0, 3).map(createArticleRow);
  list.replaceChildren(...nodes);
  list.classList.toggle("failed", !nodes.length);
  if (!nodes.length) {
    note.hidden = false;
    note.textContent = "还没有已发布文章。";
    return;
  }
  note.textContent = "";
  note.hidden = true;
}

async function load() {
  if (!list || !note) return;
  const key="homePublished-v1";
  let cache;
  try {
    cache=JSON.parse(localStorage.getItem(key));
    if(Array.isArray(cache?.rows) && Date.now()-cache.time<300000){
      renderList(cache.rows);
      return;
    }
  }catch{}
  if (!isSupabaseConfigured) {
    list.classList.add("failed");
    note.hidden = false;
    note.textContent = "文章暂时无法加载。";
    return;
  }

  try {
    const articles = await listPublishedArticles(3);
    try{localStorage.setItem(key,JSON.stringify({time:Date.now(),rows:articles}))}catch{}
    renderList(articles);
  } catch (error) {
    if(cache?.rows?.length && Date.now()-cache.time<86400000)return renderList(cache.rows);
    list.classList.add("failed");
    console.error("Failed to load articles", error);
    note.hidden = false;
    note.textContent = "文章暂时无法加载，请稍后再试。";
  }
}

load();
