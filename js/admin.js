import {
  getSession,
  generateArticleMetadata,
  isSupabaseConfigured,
  listAdminArticles,
  onAuthStateChange,
  saveArticle,
  signIn,
  signOut,
  updatePassword,
  uploadArticleImage,
} from "./article-service.js?v=20261206";

const elements = {
  message: document.querySelector("#adminMessage"),
  configPanel: document.querySelector("#configPanel"),
  loginPanel: document.querySelector("#loginPanel"),
  loginForm: document.querySelector("#loginForm"),
  passwordResetPanel: document.querySelector("#passwordResetPanel"),
  passwordResetForm: document.querySelector("#passwordResetForm"),
  articleForm: document.querySelector("#articleForm"),
  dashboard: document.querySelector("#dashboard"),
  logoutButton: document.querySelector("#logoutButton"),
  newArticleButton: document.querySelector("#newArticleButton"),
  articleList: document.querySelector("#adminArticleList"),
  editorHeading: document.querySelector("#editorHeading"),
  articleId: document.querySelector("#articleId"),
  title: document.querySelector("#articleTitle"),
  slug: document.querySelector("#articleSlug"),
  category: document.querySelector("#articleCategory"),
  excerpt: document.querySelector("#articleExcerpt"),
  tags: document.querySelector("#articleTags"),
  coverUrl: document.querySelector("#articleCoverUrl"),
  publishedAt: document.querySelector("#articlePublishedAt"),
  coverFile: document.querySelector("#articleCoverFile"),
  coverPreview: document.querySelector("#coverPreview"),
  editor: document.querySelector("#richEditor"),
  toolbar: document.querySelector("#editorToolbar"),
  saveDraftButton: document.querySelector("#saveDraftButton"),
  publishButton: document.querySelector("#publishButton"),
  generateMetadataButton: document.querySelector("#generateMetadataButton"),
  unpublishButton: document.querySelector("#unpublishButton"),
};

let articles = [];
let currentStatus = "draft";
let slugWasEdited = false;
let hasUnsavedChanges = false;
let isPasswordRecovery = false;
const recoveryIntentAtLoad =
  new URLSearchParams(window.location.hash.slice(1)).get("type") === "recovery" ||
  new URLSearchParams(window.location.search).get("type") === "recovery";

function setMessage(message, isError = false) {
  elements.message.textContent = message;
  elements.message.style.color = isError ? "#ff8c8c" : "";
}

function slugify(value) {
  return value
    .normalize("NFKD")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\u4e00-\u9fff]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 100);
}

function parseTags(value) {
  return [...new Set(value.split(/[,，]/).map((tag) => tag.trim()).filter(Boolean))];
}

function formatDate(value) {
  if (!value) return "未发布";
  return new Intl.DateTimeFormat("zh-CN", {
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(value));
}

function toDatetimeLocal(value = new Date()) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (part) => String(part).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function toIsoDate(value) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) throw new Error("请填写有效的发布时间");
  return date.toISOString();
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
  return normalizeHeadingLevels(cleanHtml);
}

function normalizeHeadingLevels(html) {
  const template = document.createElement("template");
  template.innerHTML = html;
  template.content.querySelectorAll("h1").forEach((heading) => {
    const replacement = document.createElement("h2");
    [...heading.attributes].forEach(({ name, value }) => replacement.setAttribute(name, value));
    replacement.append(...heading.childNodes);
    heading.replaceWith(replacement);
  });
  return template.innerHTML;
}

function confirmDiscardChanges() {
  return !hasUnsavedChanges || window.confirm("这篇文章还有未保存的修改，确定要离开吗？");
}

function updateCoverPreview() {
  const value = elements.coverUrl.value.trim();
  if (!value) {
    elements.coverPreview.classList.add("hidden");
    elements.coverPreview.removeAttribute("src");
    return;
  }
  elements.coverPreview.src = value;
  elements.coverPreview.classList.remove("hidden");
}

function resetEditor() {
  currentStatus = "draft";
  slugWasEdited = false;
  elements.editorHeading.textContent = "新文章";
  elements.articleId.value = "";
  elements.title.value = "";
  elements.slug.value = "";
  elements.category.value = "";
  elements.excerpt.value = "";
  elements.tags.value = "";
  elements.coverUrl.value = "";
  elements.publishedAt.value = toDatetimeLocal();
  elements.coverFile.value = "";
  elements.editor.innerHTML = "<p>从这里开始写作……</p>";
  updateCoverPreview();
  hasUnsavedChanges = false;
  elements.title.focus();
}

function loadEditor(article) {
  currentStatus = article.status;
  slugWasEdited = true;
  elements.editorHeading.textContent = article.title;
  elements.articleId.value = article.id;
  elements.title.value = article.title;
  elements.slug.value = article.slug;
  elements.category.value = article.category || "";
  elements.excerpt.value = article.excerpt || "";
  elements.tags.value = (article.tags || []).join(", ");
  elements.coverUrl.value = article.cover_url || "";
  elements.publishedAt.value = toDatetimeLocal(article.published_at || new Date());
  elements.editor.innerHTML = normalizeHeadingLevels(article.body_html || "<p></p>");
  updateCoverPreview();
  hasUnsavedChanges = false;
  window.scrollTo({ top: 0, behavior: "smooth" });
}

let activeTab = "published";

function sortTime(article, key) {
  const t = new Date(article[key] || article.created_at || 0).getTime();
  return Number.isNaN(t) ? 0 : t;
}

function renderArticleList() {
  const published = articles
    .filter((a) => a.status === "published")
    .sort((a, b) => sortTime(b, "published_at") - sortTime(a, "published_at"));
  const drafts = articles
    .filter((a) => a.status !== "published")
    .sort((a, b) => sortTime(b, "created_at") - sortTime(a, "created_at"));
  const publishedCount = document.querySelector("#publishedCount");
  const draftCount = document.querySelector("#draftCount");
  if (publishedCount) publishedCount.textContent = published.length;
  if (draftCount) draftCount.textContent = drafts.length;
  const list = activeTab === "published" ? published : drafts;
  const nodes = list.map((article) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "admin-article-item";
    const title = document.createElement("strong");
    title.textContent = article.title;
    const meta = document.createElement("span");
    meta.textContent = article.status === "published"
      ? `发布于 ${formatDate(article.published_at)}`
      : `添加于 ${formatDate(article.created_at)}`;
    button.append(title, meta);
    button.addEventListener("click", () => {
      if (confirmDiscardChanges()) loadEditor(article);
    });
    return button;
  });
  if (!nodes.length) {
    const empty = document.createElement("p");
    empty.className = "admin-list-empty";
    empty.textContent = activeTab === "published" ? "还没有已发布的文章。" : "草稿箱是空的。";
    nodes.push(empty);
  }
  elements.articleList.replaceChildren(...nodes);
}

document.querySelectorAll(".admin-tab").forEach((tab) => {
  tab.addEventListener("click", () => {
    activeTab = tab.dataset.tab;
    document.querySelectorAll(".admin-tab").forEach((t) => {
      const on = t === tab;
      t.classList.toggle("is-active", on);
      t.setAttribute("aria-selected", String(on));
    });
    renderArticleList();
  });
});

async function refreshArticles() {
  articles = await listAdminArticles();
  renderArticleList();
}

async function collectArticle(status) {
  const title = elements.title.value.trim();
  const slug = slugify(elements.slug.value);
  const bodyHtml = await sanitizeHtml(elements.editor.innerHTML);
  const plainText = elements.editor.textContent.trim();

  if (!title) throw new Error("请填写文章标题");
  if (!slug) throw new Error("请填写文章地址");
  if (!plainText) throw new Error("请填写文章正文");
  if (status === "published" && !elements.category.value.trim()) {
    throw new Error("发布前请填写文章分类");
  }
  if (status === "published" && !elements.excerpt.value.trim()) {
    throw new Error("发布前请填写文章摘要");
  }

  const existing = articles.find((article) => String(article.id) === elements.articleId.value);
  const publishedAt = toIsoDate(elements.publishedAt.value)
    || existing?.published_at
    || (status === "published" ? new Date().toISOString() : null);

  return {
    id: elements.articleId.value ? Number(elements.articleId.value) : null,
    title,
    slug,
    excerpt: elements.excerpt.value.trim(),
    category: elements.category.value.trim(),
    tags: parseTags(elements.tags.value),
    cover_url: elements.coverUrl.value.trim(),
    body_html: bodyHtml,
    status,
    published_at: publishedAt,
  };
}

async function persist(status) {
  try {
    setMessage(status === "published" ? "正在发布……" : "正在保存……");
    const article = await collectArticle(status);
    const saved = await saveArticle(article);
    currentStatus = saved.status;
    elements.articleId.value = saved.id;
    await refreshArticles();
    loadEditor(saved);
    hasUnsavedChanges = false;
    setMessage(status === "published" ? "文章已发布。" : "草稿已保存。");
  } catch (error) {
    console.error("Failed to save article", error);
    setMessage(error.message || "保存失败，请稍后重试。", true);
  }
}

async function uploadCover() {
  const [file] = elements.coverFile.files;
  if (!file) return;
  if (file.size > 8 * 1024 * 1024) {
    setMessage("封面图片不能超过 8MB。", true);
    elements.coverFile.value = "";
    return;
  }
  try {
    setMessage("正在上传封面……");
    elements.coverUrl.value = await uploadArticleImage(file);
    updateCoverPreview();
    hasUnsavedChanges = true;
    setMessage("封面上传完成。保存文章后生效。");
  } catch (error) {
    console.error("Failed to upload cover", error);
    setMessage(error.message || "封面上传失败。", true);
  }
}

async function generateMetadata() {
  const title = elements.title.value.trim();
  const bodyText = elements.editor.textContent.trim();
  if (!title) {
    setMessage("请先填写文章标题。", true);
    elements.title.focus();
    return;
  }
  if (bodyText.length < 80) {
    setMessage("正文至少写到 80 个字后再生成发布信息。", true);
    elements.editor.focus();
    return;
  }

  const hasMetadata = [elements.category.value, elements.excerpt.value, elements.tags.value]
    .some((value) => value.trim());
  if (hasMetadata && !window.confirm("现有分类、标签或摘要将被 AI 生成结果覆盖，是否继续？")) return;

  const button = elements.generateMetadataButton;
  const originalLabel = button.textContent;
  button.disabled = true;
  button.textContent = "正在生成……";
  try {
    setMessage("AI 正在阅读文章并生成发布信息……");
    const metadata = await generateArticleMetadata({
      title,
      bodyText: bodyText.slice(0, 12000),
    });
    elements.category.value = metadata.category;
    elements.excerpt.value = metadata.excerpt.slice(0, 360);
    elements.tags.value = metadata.tags.slice(0, 5).join(", ");
    hasUnsavedChanges = true;
    setMessage("分类、标签和摘要已生成，请确认后再发布。");
  } catch (error) {
    console.error("Failed to generate article metadata", error);
    setMessage(error.message || "生成失败，请稍后重试。", true);
  } finally {
    button.disabled = false;
    button.textContent = originalLabel;
  }
}

function showDashboard() {
  elements.loginPanel.classList.add("hidden");
  elements.passwordResetPanel.classList.add("hidden");
  elements.configPanel.classList.add("hidden");
  elements.dashboard.classList.remove("hidden");
  elements.logoutButton.classList.remove("hidden");
}

function showLogin() {
  elements.dashboard.classList.add("hidden");
  elements.passwordResetPanel.classList.add("hidden");
  elements.logoutButton.classList.add("hidden");
  elements.loginPanel.classList.remove("hidden");
}

function showPasswordReset() {
  isPasswordRecovery = true;
  elements.dashboard.classList.add("hidden");
  elements.loginPanel.classList.add("hidden");
  elements.logoutButton.classList.add("hidden");
  elements.passwordResetPanel.classList.remove("hidden");
  setMessage("已验证密码重置链接，请设置新密码。", false);
}

function clearRecoveryUrl() {
  window.history.replaceState({}, document.title, window.location.pathname);
}

function bindEvents() {
  elements.loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(elements.loginForm);
    try {
      setMessage("正在登录……");
      await signIn(String(form.get("email")), String(form.get("password")));
      showDashboard();
      resetEditor();
      await refreshArticles();
      setMessage("已登录。", false);
    } catch (error) {
      console.error("Login failed", error);
      setMessage("登录失败，请检查账号、密码和管理员权限。", true);
    }
  });

  elements.passwordResetForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    const form = new FormData(elements.passwordResetForm);
    const password = String(form.get("password") || "");
    const confirmation = String(form.get("confirmPassword") || "");
    if (password.length < 8) {
      setMessage("新密码至少需要 8 位。", true);
      return;
    }
    if (password !== confirmation) {
      setMessage("两次输入的新密码不一致。", true);
      return;
    }
    try {
      setMessage("正在更新密码……");
      await updatePassword(password);
      isPasswordRecovery = false;
      clearRecoveryUrl();
      elements.passwordResetForm.reset();
      showDashboard();
      resetEditor();
      await refreshArticles();
      setMessage("密码已更新，后台已就绪。", false);
    } catch (error) {
      console.error("Password update failed", error);
      setMessage(error.message || "密码更新失败，请重新打开最新的重置邮件。", true);
    }
  });

  elements.logoutButton.addEventListener("click", async () => {
    if (!confirmDiscardChanges()) return;
    await signOut();
    articles = [];
    elements.articleList.replaceChildren();
    showLogin();
    setMessage("已退出登录。", false);
  });

  elements.newArticleButton.addEventListener("click", () => {
    if (confirmDiscardChanges()) resetEditor();
  });
  elements.saveDraftButton.addEventListener("click", () => persist("draft"));
  elements.publishButton.addEventListener("click", () => persist("published"));
  elements.generateMetadataButton.addEventListener("click", generateMetadata);
  elements.unpublishButton.addEventListener("click", () => persist("draft"));
  elements.coverFile.addEventListener("change", uploadCover);
  elements.coverUrl.addEventListener("change", updateCoverPreview);
  elements.articleForm.addEventListener("input", () => {
    hasUnsavedChanges = true;
  });
  elements.articleForm.addEventListener("change", () => {
    hasUnsavedChanges = true;
  });

  elements.title.addEventListener("input", () => {
    if (!slugWasEdited) elements.slug.value = slugify(elements.title.value);
  });
  elements.slug.addEventListener("input", () => {
    slugWasEdited = true;
    elements.slug.value = slugify(elements.slug.value);
  });

  elements.toolbar.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-command]");
    if (!button) return;
    elements.editor.focus();
    const command = button.dataset.command;
    let value = button.dataset.value || null;
    if (command === "createLink") {
      value = window.prompt("请输入链接地址（https://…）");
      if (!value) return;
      try {
        const url = new URL(value);
        if (!["http:", "https:"].includes(url.protocol)) throw new Error();
        value = url.toString();
      } catch {
        setMessage("请输入有效的 http 或 https 链接。", true);
        return;
      }
    }
    document.execCommand(command, false, value);
    hasUnsavedChanges = true;
  });

  window.addEventListener("beforeunload", (event) => {
    if (!hasUnsavedChanges) return;
    event.preventDefault();
    event.returnValue = "";
  });
}

async function init() {
  bindEvents();
  if (!isSupabaseConfigured) {
    elements.configPanel.classList.remove("hidden");
    setMessage("等待连接 Supabase。", false);
    return;
  }

  try {
    await onAuthStateChange((event) => {
      if (event === "PASSWORD_RECOVERY") showPasswordReset();
    });
    const session = await getSession();
    if (recoveryIntentAtLoad && session) showPasswordReset();
    if (isPasswordRecovery) return;
    if (!session) {
      showLogin();
      return;
    }
    showDashboard();
    resetEditor();
    await refreshArticles();
    setMessage("后台已就绪。", false);
  } catch (error) {
    console.error("Admin initialization failed", error);
    showLogin();
    setMessage("无法读取管理员权限，请检查 Supabase 配置。", true);
  }
}

init();
