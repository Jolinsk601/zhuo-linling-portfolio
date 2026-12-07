import {
  getPublishedArticle,
  isSupabaseConfigured,
} from "./article-service.js";

const detail = document.querySelector("#articleDetail");
const status = document.querySelector("#articleStatus");
const slug = new URLSearchParams(window.location.search).get("slug");

function formatDate(value) {
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "long",
    day: "numeric",
  }).format(new Date(value));
}

async function sanitizeHtml(html) {
  const { default: DOMPurify } = await import(
    "https://cdn.jsdelivr.net/npm/dompurify@3.2.7/+esm"
  );
  const cleanHtml = DOMPurify.sanitize(html, {
    USE_PROFILES: { html: true },
    FORBID_TAGS: ["style", "script", "iframe", "object", "embed"],
    FORBID_ATTR: ["style", "onerror", "onclick", "onload"],
  });
  const template = document.createElement("template");
  template.innerHTML = cleanHtml;
  template.content.querySelectorAll("h1").forEach((heading) => {
    const replacement = document.createElement("h2");
    [...heading.attributes].forEach(({ name, value }) => replacement.setAttribute(name, value));
    replacement.append(...heading.childNodes);
    heading.replaceWith(replacement);
  });
  return template.innerHTML;
}

function createTextElement(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  element.textContent = text;
  return element;
}

async function renderArticle(article) {
  document.title = `${article.title} · 卓琳凌`;
  document.querySelector('meta[name="description"]')?.setAttribute(
    "content",
    article.excerpt || article.title,
  );

  const meta = createTextElement(
    "p",
    "article-detail-meta",
    `${article.category || "ARTICLE"} · ${formatDate(article.published_at)}`,
  );
  const title = createTextElement("h1", "", article.title);
  const excerpt = createTextElement(
    "p",
    "article-detail-excerpt",
    article.excerpt || "",
  );

  const header = document.createElement("header");
  header.className = "article-detail-header";
  header.append(meta, title);
  if (article.excerpt) header.append(excerpt);

  const back = document.createElement("a");
  back.className = "article-back";
  back.href = "./";
  back.textContent = "← 返回文章列表";

  const nodes = [back, header];
  if (article.cover_url) {
    const coverRegion = document.createElement("div");
    coverRegion.className = "article-cover-region";
    const cover = document.createElement("img");
    cover.className = "article-cover";
    cover.src = article.cover_url;
    cover.alt = article.title;
    coverRegion.append(cover);
    nodes.push(coverRegion);
  }

  const bodyRegion = document.createElement("div");
  bodyRegion.className = "article-body-region";
  const body = document.createElement("article");
  body.className = "article-body heti";
  body.innerHTML = await sanitizeHtml(article.body_html);
  bodyRegion.append(body);
  nodes.push(bodyRegion);

  const footerBack = document.createElement("a");
  footerBack.className = "article-back-bottom";
  footerBack.href = "./";
  footerBack.textContent = "← 返回全部文章";
  nodes.push(footerBack);
  detail.replaceChildren(...nodes);
}

async function loadArticle() {
  if (!isSupabaseConfigured) {
    status.textContent = "文章系统尚未连接 Supabase。";
    return;
  }
  if (!slug) {
    status.textContent = "缺少文章地址。";
    return;
  }

  try {
    const article = await getPublishedArticle(slug);
    if (!article) {
      status.textContent = "文章不存在或尚未发布。";
      return;
    }
    await renderArticle(article);
  } catch (error) {
    console.error("Failed to load article", error);
    status.textContent = "文章暂时无法加载，请稍后再试。";
  }
}

loadArticle();
