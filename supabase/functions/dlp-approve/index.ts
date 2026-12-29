import { createClient } from "npm:@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]!)
  );
}

function page(title: string, body: string, status = 200): Response {
  return new Response(
    `<!doctype html><html lang="en"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><body style="font-family:system-ui,sans-serif;max-width:520px;margin:48px auto;padding:0 16px;line-height:1.5">${body}</body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const token = (url.searchParams.get("token") ?? "").trim();
  if (!/^[a-f0-9]{36}$/.test(token)) {
    return page("Invalid link", "<h1>Invalid release link</h1>", 400);
  }

  const { data: pcRow } = await supabase
    .from("dlp_contracts")
    .select("id, job_ref, client_name, currency, contract_minor, retention_bps, first_released_at")
    .eq("pc_approve_token", token)
    .maybeSingle();

  const row = pcRow ?? (await supabase
    .from("dlp_contracts")
    .select("id, job_ref, client_name, currency, contract_minor, retention_bps, second_released_at")
    .eq("dlp_approve_token", token)
    .maybeSingle()).data;

  if (!row) {
    return page("Not found", "<h1>Release link not found</h1>", 404);
  }

  const isPc = Boolean(pcRow);
  const col = isPc ? "first_released_at" : "second_released_at";
  const label = isPc ? "Moiety 1 (Practical Completion)" : "Moiety 2 (Final DLP Release)";
  const alreadyAt = isPc
    ? (row as { first_released_at: string | null }).first_released_at
    : (row as { second_released_at: string | null }).second_released_at;

  const total = (BigInt(row.contract_minor) * BigInt(row.retention_bps) + 5000n) / 10000n;
  const first = total / 2n;
  const moietyMinor = isPc ? first : total - first;
  const formatted = `${row.currency} ${(moietyMinor / 100n).toString()}.${String(moietyMinor % 100n).padStart(2, "0")}`;

  if (alreadyAt) {
    return page("Already confirmed", `<h1>Already confirmed</h1><p>${escapeHtml(row.job_ref)} — ${escapeHtml(label)} (${escapeHtml(formatted)}) was confirmed on ${escapeHtml(alreadyAt)}.</p>`);
  }

  if (req.method === "GET") {
    return page(
      "Confirm Retention Release",
      `<h1>Confirm ${escapeHtml(label)}</h1>
       <p>Job: <strong>${escapeHtml(row.job_ref)}</strong><br>Client: ${escapeHtml(row.client_name)}<br>Amount: <strong>${escapeHtml(formatted)}</strong></p>
       <form method="POST"><button type="submit" style="padding:10px 18px;font-size:16px;cursor:pointer">Confirm release</button></form>`,
    );
  }

  if (req.method === "POST") {
    const nowIso = new Date().toISOString();
    await supabase
      .from("dlp_contracts")
      .update({ [col]: nowIso })
      .eq("id", row.id)
      .is(col, null);

    return page("Release confirmed", `<h1>Release confirmed</h1><p>${escapeHtml(row.job_ref)} — ${escapeHtml(label)} (${escapeHtml(formatted)}) recorded.</p>`);
  }

  return page("Method not allowed", "<h1>Method not allowed</h1>", 405);
});