window.CLIENT_CONFIG = {
  businessName: "YOUR CLIENT BUSINESS NAME",
  logoDataUrl: "",
  currency: "USD",
  defaultTaxRate: "8.25",
  paymentTerms: "Payment due within 7 days of signed variation approval.",
  supportEmail: "support@yourdomain.example",
  legalOperator: "[Parent/Guardian Legal Name], Nigeria",
  presetItems: [
    { description: "Install GFCI outlet", qty: "1", unitPrice: "85.00" },
    { description: "Run 20A dedicated circuit", qty: "1", unitPrice: "240.00" }
  ]
};

(() => {
  const cfg = window.CLIENT_CONFIG;
  if (!cfg) return;
  try {
    const existing = JSON.parse(localStorage.getItem("vs_us_profile_v1") || "{}");
    if (!existing.businessName && cfg.businessName && cfg.businessName !== "YOUR CLIENT BUSINESS NAME") {
      localStorage.setItem(
        "vs_us_profile_v1",
        JSON.stringify({
          ...existing,
          businessName: cfg.businessName,
          taxRate: cfg.defaultTaxRate,
          defaultTaxRate: cfg.defaultTaxRate,
          currency: cfg.currency
        })
      );
    }
    const existingItems = JSON.parse(localStorage.getItem("vs_us_items_v1") || "null");
    if (!Array.isArray(existingItems) && Array.isArray(cfg.presetItems) && cfg.presetItems.length) {
      localStorage.setItem("vs_us_items_v1", JSON.stringify(cfg.presetItems));
    }
  } catch {}

  if (cfg.logoDataUrl) {
    const target = document.querySelector("h2, .preview-header");
    if (target && target.parentNode && !document.querySelector(".vs-client-logo")) {
      const img = document.createElement("img");
      img.className = "vs-client-logo";
      img.src = cfg.logoDataUrl;
      img.alt = cfg.businessName || "Business logo";
      img.style.cssText = "max-height:44px;max-width:180px;object-fit:contain;display:block;margin-bottom:6px;";
      target.parentNode.insertBefore(img, target);
    }
  }

  const note = document.createElement("footer");
  note.style.cssText =
    "max-width:1120px;margin:0 auto 24px;padding:0 16px;font-size:0.8rem;color:#556070;font-family:system-ui,-apple-system,sans-serif;";
  note.textContent = `${cfg.paymentTerms} · Operated by ${cfg.legalOperator} · Contact: ${cfg.supportEmail}`;
  document.body.appendChild(note);
})();
