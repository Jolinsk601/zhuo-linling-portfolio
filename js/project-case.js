(() => {
  const lightbox = document.getElementById("lightbox");
  const lightboxImg = document.getElementById("lightboxImg");
  const lightboxCap = document.getElementById("lightboxCap");
  const closeBtn = document.getElementById("lightboxClose");

  function closeLightbox() {
    if (!lightbox) return;
    lightbox.hidden = true;
    lightboxImg?.removeAttribute("src");
    document.body.style.overflow = "";
  }

  document.querySelectorAll("[data-zoom-src]").forEach((button) => {
    button.addEventListener("click", () => {
      if (!lightbox || !lightboxImg || !lightboxCap) return;
      const source = button.getAttribute("data-zoom-src");
      const caption = button.getAttribute("data-zoom-cap") || "";
      if (!source) return;
      lightboxImg.src = source;
      lightboxImg.alt = caption;
      lightboxCap.textContent = caption;
      lightbox.hidden = false;
      document.body.style.overflow = "hidden";
      closeBtn?.focus();
    });
  });

  closeBtn?.addEventListener("click", closeLightbox);
  lightbox?.addEventListener("click", (event) => {
    if (event.target === lightbox) closeLightbox();
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && lightbox && !lightbox.hidden) closeLightbox();
  });

  const tocLinks = [...document.querySelectorAll("#tocList a")];
  const sections = tocLinks.map((link) => document.querySelector(link.getAttribute("href"))).filter(Boolean);
  if (!("IntersectionObserver" in window) || !sections.length) return;

  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      tocLinks.forEach((link) => link.classList.toggle("is-active", link.getAttribute("href") === `#${entry.target.id}`));
    });
  }, { rootMargin: "-18% 0px -68% 0px", threshold: 0 });
  sections.forEach((section) => observer.observe(section));
})();
