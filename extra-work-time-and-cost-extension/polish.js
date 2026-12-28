(() => {
  if (new URLSearchParams(window.location.search).get("approve")) return;

  const style = document.createElement("style");
  style.textContent = `
    :root {
      --vs-bg: #f3f6fb;
      --vs-surface: #ffffff;
      --vs-ink: #111827;
      --vs-muted: #526071;
      --vs-border: #e2e8f0;
      --vs-brand: #0f52ba;
      --vs-brand-dark: #0b3f91;
    }
    body {
      background: linear-gradient(180deg, #eef3fa 0%, var(--vs-bg) 240px, var(--vs-bg) 100%) !important;
      color: var(--vs-ink) !important;
      -webkit-font-smoothing: antialiased;
    }
    .vs-topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(8px);
      border-bottom: 1px solid var(--vs-border);
    }
    .vs-topbar-inner {
      max-width: 1120px;
      margin: 0 auto;
      padding: 12px 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    }
    .vs-brand {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      font-weight: 700;
      font-size: 1rem;
      color: var(--vs-ink);
      letter-spacing: -0.01em;
    }
    .vs-logo-mark {
      width: 28px;
      height: 28px;
      border-radius: 8px;
      background: var(--vs-brand);
      color: #fff;
      display: inline-grid;
      place-items: center;
      font-size: 0.78rem;
      font-weight: 800;
    }
    .vs-nav-actions {
      display: inline-flex;
      align-items: center;
      gap: 8px;
    }
    .vs-badge {
      font-size: 0.76rem;
      font-weight: 600;
      color: #0f52ba;
      background: #e8f0fe;
      padding: 4px 10px;
      border-radius: 999px;
    }
    .vs-nav-btn {
      font: inherit;
      font-size: 0.84rem;
      font-weight: 600;
      color: var(--vs-ink);
      background: #fff;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      padding: 6px 12px;
      cursor: pointer;
    }
    .vs-nav-btn:hover {
      border-color: var(--vs-brand);
      color: var(--vs-brand);
    }
    .vs-drawer {
      max-width: 1120px;
      margin: 18px auto 36px;
      background: var(--vs-surface);
      border: 1px solid var(--vs-border);
      border-radius: 14px;
      box-shadow: 0 10px 28px rgba(15, 23, 42, 0.05);
      overflow: hidden;
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
    }
    .vs-drawer > summary {
      list-style: none;
      cursor: pointer;
      padding: 15px 20px;
      font-weight: 600;
      font-size: 0.94rem;
      color: var(--vs-ink);
      display: flex;
      align-items: center;
      justify-content: space-between;
      background: #f8fafc;
      border-bottom: 1px solid transparent;
    }
    .vs-drawer[open] > summary {
      border-bottom-color: var(--vs-border);
    }
    .vs-drawer > summary::after {
      content: "Open";
      font-size: 0.78rem;
      font-weight: 600;
      color: var(--vs-brand);
      background: #e8f0fe;
      padding: 3px 10px;
      border-radius: 999px;
    }
    .vs-drawer[open] > summary::after {
      content: "Hide";
    }
    section[aria-label="Pro Cloud Sync"] {
      margin: 0 !important;
      border: none !important;
      border-radius: 0 !important;
      box-shadow: none !important;
      padding: 18px 20px !important;
      gap: 10px !important;
      background: #fff !important;
    }
    .vs-clean-row {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      justify-content: space-between;
      gap: 8px;
      padding: 10px 14px;
      background: #f8fafc;
      border: 1px solid #e5eaf2;
      border-radius: 10px;
    }
    .vs-row-actions {
      display: inline-flex;
      gap: 6px;
    }
    .vs-pill-btn {
      padding: 5px 12px;
      font-size: 0.8rem;
      font-weight: 600;
      border-radius: 999px;
      border: 1px solid #cbd5e1;
      background: #fff;
      color: var(--vs-brand);
      cursor: pointer;
      text-decoration: none;
    }
    .vs-pill-btn:hover {
      border-color: var(--vs-brand);
      background: #f0f5ff;
    }
    .vs-pill-btn.done {
      border-color: #15803d;
      color: #15803d;
      background: #f0fdf4;
    }
    .vs-muted-footer {
      max-width: 1120px;
      margin: 0 auto 30px;
      padding: 0 20px;
      font-size: 0.78rem;
      color: var(--vs-muted);
      font-family: system-ui, -apple-system, Segoe UI, Roboto, sans-serif;
      text-align: center;
    }
    @media print {
      .vs-topbar,
      .vs-drawer,
      .vs-muted-footer,
      section[aria-label="Pro Cloud Sync"],
      footer {
        display: none !important;
      }
    }
  `;
  document.head.appendChild(style);

  if (!document.querySelector(".vs-topbar")) {
    const header = document.createElement("header");
    header.className = "vs-topbar";
    const inner = document.createElement("div");
    inner.className = "vs-topbar-inner";

    const brand = document.createElement("div");
    brand.className = "vs-brand";
    const mark = document.createElement("span");
    mark.className = "vs-logo-mark";
    mark.textContent = "VS";
    const name = document.createElement("span");
    name.textContent = "VariationSheet";
    brand.append(mark, name);

    const actions = document.createElement("div");
    actions.className = "vs-nav-actions";
    const badge = document.createElement("span");
    badge.className = "vs-badge";
    badge.textContent = "Free 1-page PDF · No login";
    const syncJump = document.createElement("button");
    syncJump.type = "button";
    syncJump.className = "vs-nav-btn";
    syncJump.textContent = "Cloud Sync & Approvals";
    syncJump.addEventListener("click", () => {
      const drawer = document.querySelector(".vs-drawer");
      if (drawer) {
        drawer.open = true;
        drawer.scrollIntoView({ behavior: "smooth", block: "start" });
      }
    });
    actions.append(badge, syncJump);

    inner.append(brand, actions);
    header.appendChild(inner);
    document.body.insertBefore(header, document.body.firstChild);
  }

  function wrapSyncAndFooter() {
    const syncBar = document.querySelector('section[aria-label="Pro Cloud Sync"]');
    if (syncBar && !syncBar.closest(".vs-drawer")) {
      const drawer = document.createElement("details");
      drawer.className = "vs-drawer";
      const summary = document.createElement("summary");
      summary.textContent = "Cloud Sync & Client Approval Links (Optional Pro)";
      syncBar.parentNode.insertBefore(drawer, syncBar);
      drawer.append(summary, syncBar);
    }

    document.querySelectorAll("footer").forEach((f) => {
      if (f.textContent && f.textContent.includes("[Parent/Guardian")) {
        f.style.display = "none";
      } else {
        f.classList.add("vs-muted-footer");
      }
    });
  }

  function upgradeApprovalLines() {
    const syncBar = document.querySelector('section[aria-label="Pro Cloud Sync"]');
    if (!syncBar) return;
    const divs = Array.from(syncBar.querySelectorAll("div")).filter(
      (el) => el.children.length === 0 && el.textContent && el.textContent.includes("?approve=")
    );
    divs.forEach((line) => {
      const raw = line.textContent.trim();
      const match = raw.match(/\((https?:\/\/[^)]+)\)|:\s*(https?:\/\/\S+)/);
      const url = match ? match[1] || match[2] : "";
      if (!url) return;
      const label = raw
        .replace(/\s*\(https?:\/\/[^)]+\)/, "")
        .replace(/\s*—\s*Client approval link:\s*https?:\/\/\S+/, " — Ready for client sign-off");

      const row = document.createElement("div");
      row.className = "vs-clean-row";

      const title = document.createElement("span");
      title.textContent = label;
      title.style.fontWeight = "500";

      const actions = document.createElement("span");
      actions.className = "vs-row-actions";

      const copyBtn = document.createElement("button");
      copyBtn.type = "button";
      copyBtn.className = "vs-pill-btn";
      copyBtn.textContent = "Copy link";
      copyBtn.addEventListener("click", async () => {
        try {
          await navigator.clipboard.writeText(url);
          copyBtn.textContent = "Copied";
          copyBtn.classList.add("done");
          setTimeout(() => {
            copyBtn.textContent = "Copy link";
            copyBtn.classList.remove("done");
          }, 1800);
        } catch {
          window.prompt("Copy approval link:", url);
        }
      });

      const openLink = document.createElement("a");
      openLink.className = "vs-pill-btn";
      openLink.href = url;
      openLink.target = "_blank";
      openLink.rel = "noopener noreferrer";
      openLink.textContent = "Preview";

      actions.append(copyBtn, openLink);
      row.append(title, actions);
      line.replaceWith(row);
    });
  }

  const observer = new MutationObserver(() => {
    wrapSyncAndFooter();
    upgradeApprovalLines();
  });
  observer.observe(document.body, { childList: true, subtree: true });
  wrapSyncAndFooter();
  upgradeApprovalLines();
})();
