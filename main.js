(() => {
  const root = document.documentElement;
  const body = document.body;
  const toc = document.getElementById("toc");
  const tocToggle = document.getElementById("toc-toggle");
  const themeToggle = document.getElementById("theme-toggle");

  // --- Theme switcher (persisted in localStorage, defaults to OS preference) ---
  const STORAGE_KEY = "capital-theme";

  function preferredTheme() {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === "light" || saved === "dark") {
      return saved;
    }
    return window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
  }

  function applyTheme(theme) {
    root.setAttribute("data-theme", theme);
    if (themeToggle) {
      themeToggle.setAttribute(
        "aria-label",
        theme === "dark" ? "Switch to light theme" : "Switch to dark theme"
      );
      themeToggle.textContent = theme === "dark" ? "☀" : "◐";
    }
  }

  const savedTheme = window.localStorage.getItem(STORAGE_KEY);
  if (savedTheme === "light" || savedTheme === "dark") {
    applyTheme(savedTheme);
  } else if (themeToggle) {
    themeToggle.textContent = preferredTheme() === "dark" ? "☀" : "◐";
  }

  if (themeToggle) {
    themeToggle.addEventListener("click", () => {
      const next = preferredTheme() === "dark" ? "light" : "dark";
      window.localStorage.setItem(STORAGE_KEY, next);
      applyTheme(next);
    });
  }

  // --- Mobile Contents drawer ---
  function setTocOpen(open) {
    body.classList.toggle("toc-open", open);
    if (tocToggle) {
      tocToggle.setAttribute("aria-expanded", String(open));
      tocToggle.textContent = open ? "Close" : "Contents";
    }
  }

  if (tocToggle && toc) {
    tocToggle.addEventListener("click", () => {
      setTocOpen(!body.classList.contains("toc-open"));
    });

    toc.addEventListener("click", (event) => {
      if (event.target.closest("a") || event.target === toc) {
        setTocOpen(false);
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && body.classList.contains("toc-open")) {
        setTocOpen(false);
        tocToggle.focus();
      }
    });
  }

  // --- Scroll-spy Table of Contents via IntersectionObserver ---
  const tocLinks = Array.from(document.querySelectorAll('#toc a[href^="#"]'));
  const linkById = new Map();
  tocLinks.forEach((link) => {
    const id = link.getAttribute("href").slice(1);
    if (id) {
      linkById.set(id, link);
    }
  });

  const sections = Array.from(document.querySelectorAll("#content section[id]")).filter((s) =>
    linkById.has(s.id)
  );

  const visibleIds = new Set();

  function refreshActiveLink() {
    tocLinks.forEach((link) => {
      link.classList.remove("active");
      const li = link.closest("li");
      if (li) {
        li.classList.remove("is-parent");
      }
    });

    // Pick the deepest / first visible section in document order
    let activeId = null;
    for (const section of sections) {
      if (visibleIds.has(section.id)) {
        activeId = section.id;
        // Prefer an inner subsection over its enclosing part when both intersect
        const nestedVisible = Array.from(section.querySelectorAll("section[id]")).find((child) =>
          visibleIds.has(child.id)
        );
        if (nestedVisible) {
          activeId = nestedVisible.id;
        }
        break;
      }
    }

    if (!activeId) {
      return;
    }

    const activeLink = linkById.get(activeId);
    if (!activeLink) {
      return;
    }
    activeLink.classList.add("active");

    const parentListItem = activeLink.closest("ul")?.closest("li");
    if (parentListItem) {
      parentListItem.classList.add("is-parent");
    }
  }

  if ("IntersectionObserver" in window && sections.length > 0) {
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            visibleIds.add(entry.target.id);
          } else {
            visibleIds.delete(entry.target.id);
          }
        });
        refreshActiveLink();
      },
      {
        rootMargin: "-10% 0px -65% 0px",
        threshold: 0,
      }
    );

    sections.forEach((section) => observer.observe(section));
  }
})();
