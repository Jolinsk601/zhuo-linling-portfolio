import {
  isSupabaseConfigured,
  listPublishedArticles,
} from "./article-service.js";

const PAGE_SIZE = 10;

const grid = document.querySelector("#articleGrid");
const empty = document.querySelector("#articleEmpty");
const filterBar = document.querySelector("#categoryFilterBar");
const loadMoreWrap = document.querySelector("#loadMoreWrap");
const loadMoreBtn = document.querySelector("#loadMoreBtn");
const totalCountEl = document.querySelector("#totalArticleCount");
const featuredWrap = document.querySelector("#featuredCardWrap");
const featuredLink = document.querySelector("#featuredCardLink");
const featuredImg = document.querySelector("#featuredCardImg");
const featuredBadge = document.querySelector("#featuredCardBadge");
const featuredTitle = document.querySelector("#featuredCardTitle");
const stageFilterList = document.querySelector("#stageFilterList");
const activeStageBanner = document.querySelector("#activeStageBanner");
const activeStageLabel = document.querySelector("#activeStageLabel");
const clearStageBtn = document.querySelector("#clearStageFilter");

let allArticles = [];
let activeCategory = "all";
let activeStage = null;
let visibleLimit = PAGE_SIZE;

const STAGE_LABELS = {
  "2025": "初探与业务落地（2025 年）",
  "2026-h1": "AI 产品认知与实践（2026 年 1–10 月）",
  "2026-q4": "Agent 与行业深水区（2026 年 11–12 月）",
};

function formatDate(value) {
  if (!value) return "";
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return "";
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function getArticleStage(article) {
  if (!article.published_at) return "2026-q4";
  const d = new Date(article.published_at);
  const y = d.getFullYear();
  const m = d.getMonth() + 1;
  if (y <= 2025) return "2025";
  if (y === 2026 && m <= 10) return "2026-h1";
  return "2026-q4";
}

function createArticleCard(article, index = 0) {
  const hasCover = Boolean(article.cover_url && article.cover_url.trim());
  const card = document.createElement("a");
  card.className = `feed-card ${hasCover ? "has-cover" : "no-cover"}`;
  card.href = `article.html?slug=${encodeURIComponent(article.slug)}`;

  const categoryText = article.category || "文章";
  const dateText = formatDate(article.published_at);
  const tagItems = Array.isArray(article.tags) ? article.tags.slice(0, 3) : [];

  const catBadge = document.createElement("span");
  catBadge.className = "feed-cat-badge";
  catBadge.textContent = categoryText;
  if (hasCover) catBadge.classList.add("hidden");

  if (hasCover) {
    const media = document.createElement("div");
    media.className = "feed-card-media";

    const img = document.createElement("img");
    img.src = article.cover_url;
    img.alt = article.title;
    if (index >= 3) img.loading = "lazy";
    img.addEventListener("error", () => {
      media.remove();
      card.classList.remove("has-cover");
      card.classList.add("no-cover");
      catBadge.classList.remove("hidden");
    });

    const badges = document.createElement("div");
    badges.className = "feed-card-FloatingBadges";
    const catPill = document.createElement("span");
    catPill.textContent = categoryText;
    badges.append(catPill);
    if (tagItems[0] && tagItems[0] !== categoryText) {
      const subPill = document.createElement("span");
      subPill.textContent = tagItems[0];
      badges.append(subPill);
    }

    media.append(img, badges);
    card.append(media);
  }

  const body = document.createElement("div");
  body.className = "feed-card-body";

  const metaRow = document.createElement("div");
  metaRow.className = "feed-card-meta";
  metaRow.append(catBadge);

  const dateSpan = document.createElement("time");
  dateSpan.className = "feed-date";
  dateSpan.textContent = dateText;
  metaRow.append(dateSpan);

  const heading = document.createElement("h2");
  heading.className = "feed-title";
  heading.textContent = article.title;

  const excerpt = document.createElement("p");
  excerpt.className = "feed-excerpt";
  excerpt.textContent = article.excerpt || "点击阅读完整文章内容……";

  const footer = document.createElement("div");
  footer.className = "feed-card-footer";

  const readBtn = document.createElement("span");
  readBtn.className = "feed-read-btn";
  readBtn.textContent = "阅读全文";
  footer.append(readBtn);

  if (false && tagItems.length) {
    const tagsWrap = document.createElement("div");
    tagsWrap.className = "feed-tags";
    tagItems.forEach((t) => {
      const span = document.createElement("span");
      span.textContent = `#${t}`;
      tagsWrap.append(span);
    });
    footer.append(tagsWrap);
  }

  body.append(metaRow, heading, excerpt, footer);
  card.append(body);
  return card;
}

function getFilteredArticles() {
  return allArticles.filter((article) => {
    const matchCat = activeCategory === "all" || (article.category || "AI 与产品") === activeCategory;
    const matchStage = !activeStage || getArticleStage(article) === activeStage;
    return matchCat && matchStage;
  });
}

function renderList() {
  const filtered = getFilteredArticles();

  if (activeStage) {
    activeStageLabel.textContent = `当前筛选：${STAGE_LABELS[activeStage]}（共 ${filtered.length} 篇）`;
    activeStageBanner.classList.remove("hidden");
  } else {
    activeStageBanner.classList.add("hidden");
  }

  if (!filtered.length) {
    grid.replaceChildren();
    empty.textContent = "该筛选条件下暂无已发布文章。";
    empty.classList.remove("hidden");
    loadMoreWrap.classList.add("hidden");
    return;
  }

  empty.classList.add("hidden");
  const slice = filtered.slice(0, visibleLimit);
  grid.replaceChildren(...slice.map((article, idx) => createArticleCard(article, idx)));

  if (filtered.length > visibleLimit) {
    loadMoreBtn.textContent = `加载更多文章（剩余 ${filtered.length - visibleLimit} 篇）`;
    loadMoreWrap.classList.remove("hidden");
  } else {
    loadMoreWrap.classList.add("hidden");
  }
}

function hydrateSidebarAndPills() {
  if (totalCountEl) totalCountEl.textContent = String(allArticles.length);

  // Category pill counts & hide empty categories
  filterBar?.querySelectorAll("button[data-category]").forEach((btn) => {
    const cat = btn.dataset.category;
    if (cat === "all") return;
    const count = allArticles.filter((a) => (a.category || "AI 与产品") === cat).length;
    if (count === 0) {
      btn.classList.add("hidden");
    } else {
      btn.classList.remove("hidden");
    }
  });

  // Featured visual card (prefer newest article with cover image)
  const withCover = allArticles.find((a) => a.cover_url && a.cover_url.trim());
  if (withCover && featuredWrap && featuredLink && featuredImg && featuredTitle) {
    featuredLink.href = `article.html?slug=${encodeURIComponent(withCover.slug)}`;
    featuredImg.addEventListener("error", () => featuredWrap.classList.add("hidden"), { once: true });
    featuredImg.src = withCover.cover_url;
    featuredImg.alt = withCover.title;
    featuredBadge.textContent = withCover.category || "精选文章";
    featuredTitle.textContent = withCover.title;
    featuredWrap.classList.remove("hidden");
  }

  // Stage counts
  const stageCounts = { "2025": 0, "2026-h1": 0, "2026-q4": 0 };
  allArticles.forEach((a) => {
    stageCounts[getArticleStage(a)] += 1;
  });
  document.querySelectorAll("[data-stage-count]").forEach((el) => {
    const key = el.getAttribute("data-stage-count");
    if (key in stageCounts) {
      el.textContent = `${stageCounts[key]} 篇`;
    }
  });
}

function bindEvents() {
  filterBar?.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-category]");
    if (!btn) return;
    activeCategory = btn.dataset.category;
    visibleLimit = PAGE_SIZE;
    filterBar.querySelectorAll("button").forEach((b) => b.classList.toggle("is-active", b === btn));
    renderList();
  });

  stageFilterList?.addEventListener("click", (event) => {
    const btn = event.target.closest("button[data-stage]");
    if (!btn) return;
    const picked = btn.dataset.stage;
    activeStage = activeStage === picked ? null : picked;
    visibleLimit = PAGE_SIZE;
    stageFilterList.querySelectorAll("button").forEach((b) =>
      b.classList.toggle("is-active", b.dataset.stage === activeStage)
    );
    renderList();
  });

  clearStageBtn?.addEventListener("click", () => {
    activeStage = null;
    visibleLimit = PAGE_SIZE;
    stageFilterList?.querySelectorAll("button").forEach((b) => b.classList.remove("is-active"));
    renderList();
  });

  loadMoreBtn?.addEventListener("click", () => {
    visibleLimit += PAGE_SIZE;
    renderList();
  });
}

async function loadArticles() {
  bindEvents();

  if (!isSupabaseConfigured) {
    empty.textContent = "文章系统已经建好。连接 Supabase 后，已发布文章会显示在这里。";
    return;
  }

  try {
    allArticles = await listPublishedArticles(100);
    if (!allArticles.length) {
      empty.textContent = "还没有已发布文章。";
      return;
    }
    hydrateSidebarAndPills();
    renderList();
  } catch (error) {
    console.error("Failed to load writing list", error);
    empty.textContent = "文章暂时无法加载，请稍后再试。";
  }
}

loadArticles();
