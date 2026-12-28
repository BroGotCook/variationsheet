(() => {
  const PROJECT_REF = "qpxbnhnbeqccuojtsqfm";
  const SUPABASE_URL = "https://" + PROJECT_REF + ".supabase.co";
  const SUPABASE_ANON_KEY = "sb_publishable_deiEjFI3zF5Rxp-LcbIZWg_JrvgSUxq";
  const SESSION_KEY = "vs_sb_session_v1";
  const HISTORY_KEY = "vs_us_history_v1";
  const PROFILE_KEY = "vs_us_profile_v1";
  const ITEMS_KEY = "vs_us_items_v1";

  function readJson(key, fallback) {
    try {
      const parsed = JSON.parse(localStorage.getItem(key) || "null");
      return parsed ?? fallback;
    } catch {
      return fallback;
    }
  }

  function writeJson(key, value) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {}
  }

  function readSession() {
    const s = readJson(SESSION_KEY, null);
    return s && s.access_token ? s : null;
  }

  function writeSession(session) {
    try {
      if (session) localStorage.setItem(SESSION_KEY, JSON.stringify(session));
      else localStorage.removeItem(SESSION_KEY);
    } catch {}
  }

  function toCents(val) {
    return Math.round((Math.max(0, Number(val) || 0) + Number.EPSILON) * 100);
  }

  function formatMoneyCents(cents) {
    return `$${(Number(cents || 0) / 100).toLocaleString("en-US", {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    })}`;
  }

  async function rawApi(path, { method = "GET", body, token, prefer } = {}) {
    const headers = {
      apikey: SUPABASE_ANON_KEY,
      Authorization: `Bearer ${token || SUPABASE_ANON_KEY}`,
      "Content-Type": "application/json",
    };
    if (prefer) headers.Prefer = prefer;
    const res = await fetch(`${SUPABASE_URL}${path}`, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
    });
    const text = await res.text();
    const data = text ? JSON.parse(text) : null;
    return { ok: res.ok, status: res.status, data };
  }

  async function api(path, opts = {}) {
    let result = await rawApi(path, opts);
    if (result.status === 401 && opts.token) {
      const current = readSession();
      if (current && current.refresh_token) {
        const refreshed = await rawApi(
          "/auth/v1/token?grant_type=refresh_token",
          {
            method: "POST",
            body: { refresh_token: current.refresh_token },
          },
        );
        if (refreshed.ok && refreshed.data && refreshed.data.access_token) {
          writeSession(refreshed.data);
          result = await rawApi(path, {
            ...opts,
            token: refreshed.data.access_token,
          });
        }
      }
    }
    if (!result.ok) {
      const d = result.data;
      throw new Error(
        (d && (d.msg || d.message || d.error_description)) ||
          `HTTP ${result.status}`,
      );
    }
    return result.data;
  }

  const params = new URLSearchParams(window.location.search);
  const approvalToken = params.get("approve");

  if (approvalToken) {
    const view = document.createElement("main");
    view.style.cssText =
      "max-width:680px;margin:32px auto;padding:22px;background:#fff;border:1px solid #dfe3ea;border-radius:12px;font-family:system-ui,-apple-system,sans-serif;";
    const heading = document.createElement("h1");
    heading.textContent = "Variation Order Approval";
    heading.style.cssText = "margin:0 0 8px;font-size:1.3rem;";
    const bodyBox = document.createElement("div");
    bodyBox.textContent = "Loading variation order...";
    view.append(heading, bodyBox);
    document.body.replaceChildren(view);

    api("/rest/v1/rpc/get_variation_by_token", {
      method: "POST",
      body: { p_token: approvalToken },
    })
      .then((rows) => {
        const row = Array.isArray(rows) ? rows[0] : null;
        if (!row) {
          bodyBox.textContent = "Invalid or expired approval link.";
          return;
        }
        bodyBox.replaceChildren();
        const p =
          row.payload_json && typeof row.payload_json === "object"
            ? row.payload_json
            : {};

        const meta = document.createElement("p");
        meta.textContent = `Code: ${row.code}${p.clientName ? ` · Client: ${p.clientName}` : ""}${p.jobAddress ? ` · Site: ${p.jobAddress}` : ""}`;
        meta.style.cssText = "margin:0 0 12px;font-weight:600;";
        bodyBox.appendChild(meta);

        const items = Array.isArray(p.items) ? p.items : [];
        let extrasCents = 0;
        if (items.length) {
          const list = document.createElement("ul");
          list.style.cssText =
            "margin:0 0 12px;padding-left:18px;display:grid;gap:6px;";
          items.forEach((it) => {
            const qty = Math.max(0, Number(it.qty) || 0);
            const unitCents = toCents(it.unitPrice);
            const lineCents = Math.floor(qty * unitCents + 0.5);
            extrasCents += lineCents;
            const li = document.createElement("li");
            li.textContent = `${it.description || "Extra work"} — ${qty} × ${formatMoneyCents(unitCents)} = ${formatMoneyCents(lineCents)}`;
            list.appendChild(li);
          });
          bodyBox.appendChild(list);
        }

        const taxRate = Math.max(0, Number(p.taxRate) || 0);
        const taxCents = Math.floor((extrasCents * taxRate) / 100 + 0.5);
        const totalLine = document.createElement("p");
        totalLine.textContent = `Extras: ${formatMoneyCents(extrasCents)} · Tax (${taxRate}%): ${formatMoneyCents(taxCents)} · Variation total: ${formatMoneyCents(extrasCents + taxCents)}`;
        totalLine.style.cssText =
          "margin:0 0 14px;padding:10px 12px;background:#f6f7f9;border-radius:8px;font-weight:600;";
        bodyBox.appendChild(totalLine);

        if (row.approved_at) {
          const done = document.createElement("p");
          done.textContent = `Approved by ${row.approved_by_name} on ${new Date(row.approved_at).toUTCString()}`;
          done.style.cssText = "color:#126e3d;font-weight:600;";
          bodyBox.appendChild(done);
          return;
        }

        const nameInput = document.createElement("input");
        nameInput.type = "text";
        nameInput.placeholder = "Full name to approve";
        nameInput.style.cssText =
          "width:100%;padding:10px 12px;margin:8px 0 10px;border:1px solid #dfe3ea;border-radius:8px;box-sizing:border-box;";
        const btn = document.createElement("button");
        btn.type = "button";
        btn.textContent = "Approve Variation Order";
        btn.style.cssText =
          "padding:10px 16px;border:none;border-radius:8px;background:#0f52ba;color:#fff;font-weight:600;cursor:pointer;";
        const msg = document.createElement("p");

        btn.addEventListener("click", async () => {
          btn.disabled = true;
          try {
            const res = await api("/rest/v1/rpc/approve_variation_by_token", {
              method: "POST",
              body: { p_token: approvalToken, p_signer: nameInput.value },
            });
            const updated = Array.isArray(res) ? res[0] : null;
            if (updated && updated.approved_at) {
              msg.textContent = `Approved by ${updated.approved_by_name} on ${new Date(updated.approved_at).toUTCString()}`;
              msg.style.color = "#126e3d";
              nameInput.remove();
              btn.remove();
            }
          } catch (err) {
            msg.textContent = err.message;
            msg.style.color = "#9b1c1c";
            btn.disabled = false;
          }
        });

        bodyBox.append(nameInput, btn, msg);
      })
      .catch((err) => {
        bodyBox.textContent = err.message;
      });
    return;
  }

  const bar = document.createElement("section");
  bar.setAttribute("aria-label", "Pro Cloud Sync");
  bar.style.cssText =
    "max-width:1120px;margin:14px auto 28px;padding:14px 16px;background:#fff;border:1px solid #dfe3ea;border-radius:10px;display:flex;flex-wrap:wrap;gap:8px;align-items:center;font-family:system-ui,-apple-system,sans-serif;";

  const status = document.createElement("span");
  status.style.cssText = "font-size:0.88rem;color:#556070;margin-right:auto;";

  const emailInput = document.createElement("input");
  emailInput.type = "email";
  emailInput.placeholder = "Account email";
  emailInput.style.cssText =
    "padding:8px 10px;border:1px solid #dfe3ea;border-radius:8px;";

  const passInput = document.createElement("input");
  passInput.type = "password";
  passInput.placeholder = "Password (8+ chars)";
  passInput.style.cssText =
    "padding:8px 10px;border:1px solid #dfe3ea;border-radius:8px;";

  const authBtn = document.createElement("button");
  authBtn.type = "button";
  authBtn.textContent = "Sign In / Create Account";
  authBtn.style.cssText =
    "padding:8px 12px;border:none;border-radius:8px;background:#0f52ba;color:#fff;font-weight:600;cursor:pointer;";

  const syncBtn = document.createElement("button");
  syncBtn.type = "button";
  syncBtn.textContent = "Sync Up & Down";
  syncBtn.style.cssText =
    "padding:8px 12px;border:1px solid #0f52ba;border-radius:8px;background:#fff;color:#0f52ba;font-weight:600;cursor:pointer;";

  const outBtn = document.createElement("button");
  outBtn.type = "button";
  outBtn.textContent = "Sign Out";
  outBtn.style.cssText =
    "padding:8px 12px;border:1px solid #dfe3ea;border-radius:8px;background:#f6f7f9;cursor:pointer;";

  const itemRow = document.createElement("div");
  itemRow.style.cssText =
    "width:100%;display:flex;flex-wrap:wrap;gap:8px;padding-top:6px;border-top:1px solid #edf0f5;";
  const itemDesc = document.createElement("input");
  itemDesc.type = "text";
  itemDesc.placeholder = "Cloud trade item (e.g. GFCI outlet)";
  itemDesc.style.cssText =
    "flex:2;min-width:180px;padding:7px 10px;border:1px solid #dfe3ea;border-radius:8px;";
  const itemQty = document.createElement("input");
  itemQty.type = "number";
  itemQty.step = "any";
  itemQty.min = "0";
  itemQty.value = "1";
  itemQty.style.cssText =
    "width:76px;padding:7px 10px;border:1px solid #dfe3ea;border-radius:8px;";
  const itemPrice = document.createElement("input");
  itemPrice.type = "number";
  itemPrice.step = "0.01";
  itemPrice.min = "0";
  itemPrice.placeholder = "Unit $";
  itemPrice.style.cssText =
    "width:105px;padding:7px 10px;border:1px solid #dfe3ea;border-radius:8px;";
  const addItemBtn = document.createElement("button");
  addItemBtn.type = "button";
  addItemBtn.textContent = "Save Cloud Item";
  addItemBtn.style.cssText =
    "padding:7px 12px;border:1px solid #0f52ba;border-radius:8px;background:#f0f5ff;color:#0f52ba;font-weight:600;cursor:pointer;";
  itemRow.append(itemDesc, itemQty, itemPrice, addItemBtn);

  const linkOut = document.createElement("div");
  linkOut.style.cssText = "width:100%;display:grid;gap:6px;font-size:0.84rem;";

  function refreshBar(planLabel) {
    const session = readSession();
    const loggedIn = Boolean(session && session.user);
    emailInput.hidden = loggedIn;
    passInput.hidden = loggedIn;
    authBtn.hidden = loggedIn;
    syncBtn.hidden = !loggedIn;
    outBtn.hidden = !loggedIn;
    itemRow.hidden = !loggedIn;
    status.textContent = loggedIn
      ? `Cloud account: ${session.user.email}${planLabel ? ` (${planLabel})` : ""}`
      : "Pro Cloud Sync (optional — calculator stays free without login)";
  }

  async function runTwoWaySync({ reloadIfNew = false } = {}) {
    const session = readSession();
    if (!session) return;
    const localProfile = readJson(PROFILE_KEY, {});
    await api("/rest/v1/profiles?on_conflict=user_id", {
      method: "POST",
      token: session.access_token,
      prefer: "resolution=merge-duplicates",
      body: {
        user_id: session.user.id,
        business_name: String(localProfile.businessName || ""),
        default_tax_rate:
          Number(localProfile.taxRate ?? localProfile.defaultTaxRate ?? 8.25) ||
          0,
        currency: localProfile.currency === "EUR" ? "EUR" : "USD",
      },
    });

    const profRows = await api(
      "/rest/v1/profiles?select=business_name,default_tax_rate,currency,plan_status&limit=1",
      { token: session.access_token },
    );
    const remoteProf =
      Array.isArray(profRows) && profRows[0] ? profRows[0] : null;
    const plan = remoteProf ? remoteProf.plan_status : "free";
    if (remoteProf && !localProfile.businessName && remoteProf.business_name) {
      writeJson(PROFILE_KEY, {
        ...localProfile,
        businessName: remoteProf.business_name,
        taxRate: String(remoteProf.default_tax_rate),
        defaultTaxRate: String(remoteProf.default_tax_rate),
        currency: remoteProf.currency,
      });
    }

    const localList = readJson(HISTORY_KEY, []);
    const beforeCount = Array.isArray(localList) ? localList.length : 0;
    for (const vo of Array.isArray(localList) ? localList : []) {
      if (!vo || !vo.code) continue;
      await api("/rest/v1/variation_orders?on_conflict=user_id,code", {
        method: "POST",
        token: session.access_token,
        prefer: "resolution=merge-duplicates",
        body: {
          user_id: session.user.id,
          code: String(vo.code),
          payload_json: vo,
        },
      });
    }

    const rows = await api(
      "/rest/v1/variation_orders?select=code,payload_json,approval_token,approved_by_name,approved_at&order=updated_at.desc",
      { token: session.access_token },
    );
    const remoteRows = Array.isArray(rows) ? rows : [];
    const mergedByCode = new Map();
    remoteRows.forEach((r) => {
      if (r && r.code && r.payload_json && typeof r.payload_json === "object") {
        mergedByCode.set(String(r.code), {
          ...r.payload_json,
          code: String(r.code),
        });
      }
    });
    const mergedHistory = Array.from(mergedByCode.values());
    writeJson(HISTORY_KEY, mergedHistory);

    const cloudItems = await api(
      "/rest/v1/trade_items?select=id,description,qty,unit_price_cents&order=created_at.desc",
      { token: session.access_token },
    );
    const itemList = Array.isArray(cloudItems) ? cloudItems : [];
    writeJson(
      ITEMS_KEY,
      itemList.map((it) => ({
        id: it.id,
        description: it.description,
        qty: String(it.qty),
        unitPrice: (Number(it.unit_price_cents || 0) / 100).toFixed(2),
      })),
    );

    linkOut.replaceChildren();
    remoteRows.forEach((r) => {
      const line = document.createElement("div");
      const url = `${window.location.origin}${window.location.pathname}?approve=${encodeURIComponent(r.approval_token)}`;
      line.textContent = r.approved_at
        ? `${r.code} — Approved by ${r.approved_by_name} (${url})`
        : `${r.code} — Client approval link: ${url}`;
      linkOut.appendChild(line);
    });
    if (itemList.length) {
      const itemsSummary = document.createElement("div");
      itemsSummary.textContent =
        "Cloud trade items: " +
        itemList
          .map(
            (it) =>
              `${it.description} (${it.qty} × ${formatMoneyCents(it.unit_price_cents)})`,
          )
          .join(" · ");
      itemsSummary.style.color = "#374151";
      linkOut.appendChild(itemsSummary);
    }

    refreshBar(plan);
    status.textContent = `Synced ${remoteRows.length} VO(s) & ${itemList.length} trade item(s) · Plan: ${plan}.`;
    if (reloadIfNew && mergedHistory.length > beforeCount) {
      window.location.reload();
    }
  }

  addItemBtn.addEventListener("click", async () => {
    const session = readSession();
    const description = itemDesc.value.trim();
    const qty = Math.max(0, Number(itemQty.value) || 0);
    const unitPriceCents = toCents(itemPrice.value);
    if (!session || !description) {
      status.textContent = "Enter a trade item description first.";
      return;
    }
    try {
      await api("/rest/v1/trade_items", {
        method: "POST",
        token: session.access_token,
        body: {
          user_id: session.user.id,
          description,
          qty,
          unit_price_cents: unitPriceCents,
        },
      });
      itemDesc.value = "";
      itemPrice.value = "";
      await runTwoWaySync();
    } catch (err) {
      status.textContent = err.message;
    }
  });

  authBtn.addEventListener("click", async () => {
    const email = emailInput.value.trim();
    const password = passInput.value;
    if (!email || password.length < 8) {
      status.textContent = "Enter a valid email and 8+ character password.";
      return;
    }
    try {
      const session = await api("/auth/v1/token?grant_type=password", {
        method: "POST",
        body: { email, password },
      });
      writeSession(session);
      refreshBar();
      await runTwoWaySync({ reloadIfNew: true });
    } catch {
      try {
        const created = await api("/auth/v1/signup", {
          method: "POST",
          body: { email, password },
        });
        if (created && created.access_token) writeSession(created);
        status.textContent =
          created && created.access_token
            ? `Signed in as ${email}`
            : "Account created — confirm email in inbox, then click Sign In.";
        refreshBar();
      } catch (err) {
        const match = String(err.message || "").match(
          /after\s+(\d+)\s+second/i,
        );
        if (!match) {
          status.textContent = err.message;
          return;
        }
        let left = Number(match[1]);
        authBtn.disabled = true;
        status.textContent = `Please wait ${left}s before trying again.`;
        const tick = setInterval(() => {
          left -= 1;
          if (left <= 0) {
            clearInterval(tick);
            authBtn.disabled = false;
            status.textContent = "Ready — click Sign In / Create Account.";
          } else {
            status.textContent = `Please wait ${left}s before trying again.`;
          }
        }, 1000);
      }
    }
  });

  syncBtn.addEventListener("click", async () => {
    try {
      await runTwoWaySync({ reloadIfNew: true });
    } catch (err) {
      status.textContent = err.message;
    }
  });

  outBtn.addEventListener("click", () => {
    writeSession(null);
    linkOut.replaceChildren();
    refreshBar();
  });

  bar.append(
    status,
    emailInput,
    passInput,
    authBtn,
    syncBtn,
    outBtn,
    itemRow,
    linkOut,
  );
  document.body.appendChild(bar);
  refreshBar();
})();
