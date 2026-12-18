import {
  listPublishedArticles,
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
  addReadingTools(article,header,body,footerBack);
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

function addReadingTools(article, header, body, footer) {
  const make=createTextElement;
  const tools=make("div","read-tools","");
  const copy=make("button","","复制链接");
  copy.onclick=async()=>{
    try {
      await navigator.clipboard.writeText(location.href);
      copy.textContent="已复制 ✓";
      setTimeout(()=>copy.textContent="复制链接",1800);
    } catch {window.prompt("复制文章链接",location.href)}
  };
  const length=body.textContent.replace(/\s/g,"").length;
  tools.append(make("span","", "约 "+Math.max(1,Math.ceil(length/450))+" 分钟读完"),copy);
  header.append(tools);
  const headings=[...body.querySelectorAll("h2,h3")];
  if(headings.length>=3){
    const toc=document.createElement("details");
    toc.append(make("summary","","文章目录"));
    headings.forEach((h,i)=>{
      h.id ||= "topic-"+i;
      const link=make("a","",h.textContent);
      link.href="#"+encodeURIComponent(h.id);
      toc.append(link);
    });
    header.append(toc);
  }
  const bar=document.createElement("div");
  bar.id="readProgress";
  document.body.append(bar);
  function progress(){
    const rect=body.getBoundingClientRect();
    bar.style.width=Math.min(100,Math.max(0,(innerHeight-rect.top)/Math.max(1,rect.height)*100))+"%";
  }
  for(const event of ["load","resize","scroll"]) window.addEventListener(event,progress,{passive:true});
  progress();
  const links=make("nav","related-reading","");
  function add(label,url){
    const link=make("a","",label);
    link.href=url;
    links.append(link);
    footer.before(links);
  }
  const project=[
    [/quicklyseek|研究行业|行业研究/i,"quicklyseek","QuicklySeek"],
    [/心笺|AI\s*记忆/i,"xinjian","心笺"],
    [/职引|职业成长|转型/,"career-os","职引 Career OS"],
    [/直播礼物|AIGC/i,"aigc-platform","AIGC 虚拟内容生产平台"],
    [/朋友说明书/,"friend-manual","朋友说明书"]
  ].find(([pattern])=>pattern.test(article.title));
  if(project)add("相关项目 · "+project[2]+" ↗","../projects/"+project[1]+"/");
  listPublishedArticles(200).then(rows=>{
    const i=rows.findIndex(r=>r.slug===slug);
    const related=rows.find((r,j)=>r.category===article.category&&Math.abs(j-i)>1);
    if(i>0)add("上一篇 · "+rows[i-1].title,"?slug="+encodeURIComponent(rows[i-1].slug));
    if(i>=0&&rows[i+1])add("下一篇 · "+rows[i+1].title,"?slug="+encodeURIComponent(rows[i+1].slug));
    if(related)add("同主题 · "+related.title,"?slug="+encodeURIComponent(related.slug));
  }).catch(()=>{});
}
