import { createClient } from "jsr:@supabase/supabase-js@2";

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (ch) =>
    ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch]!)
  );
}

function htmlPage(title: string, body: string, status = 200) {
  return new Response(
    `<!doctype html><html lang="en"><head><meta charset="utf-8" /><meta name="viewport" content="width=device-width,initial-scale=1" /><title>${escapeHtml(title)}</title></head><body style="font-family:system-ui,sans-serif;max-width:520px;margin:48px auto;padding:0 16px;color:#0f172a;">${body}</body></html>`,
    { status, headers: { "content-type": "text/html; charset=utf-8", "cache-control": "no-store" } },
  );
}

async function findByToken(token: string) {
  const { data: pcRow } = await supabase
    .from("dlp_contracts")
    .select("id, job_ref, client_name, currency, contract_minor, retention_bps, first_released_at")
    .eq("pc_approve_token", token)
    .maybeSingle();
  if (pcRow) return { milestone: "pc" as const, row: pcRow };

  const { data: dlpRow } = await supabase
    .from("dlp_contracts")
    .select("id, job_ref, client_name, currency, contract_minor, retention_bps, second_released_at")
    .eq("dlp_approve_token", token)
    .maybeSingle();
  if (dlpRow) return { milestone: "dlp" as const, row: dlpRow };

  return null;
}

Deno.serve(async (req) => {
  const url = new URL(req.url);
  const token = (url.searchParams.get("approve") ?? "").trim();
  if (!token) {
    return htmlPage("Invalid link", "<h1>Invalid approval link</h1><p>Missing token.</p>", 400);
  }

  const found = await findByToken(token);
  if (!found) {
    return htmlPage("Link not found", "<h1>Approval link not found</h1><p>Please ask the subcontractor for a fresh link.</p>", 404);
  }

  const total = (BigInt(found.row.contract_minor) * BigInt(found.row.retention_bps) + 5000n) / 10000n;
  const firstMoiety = total / 2n;
  const amountMinor = found.milestone === "pc" ? firstMoiety : total - firstMoiety;
  const amountFormatted = `${(amountMinor / 100n).toLocaleString("en-US")}.${String(amountMinor % 100n).padStart(2, "0")}`;
  const label = found.milestone === "pc" ? "Moiety 1 (Practical Completion)" : "Moiety 2 (Final DLP Release)";
  const alreadyReleased = found.milestone === "pc"
    ? Boolean((found.row as { first_released_at?: string | null }).first_released_at)
    : Boolean((found.row as { second_released_at?: string | null }).second_released_at);

  if (req.method === "GET") {
    if (alreadyReleased) {
      return htmlPage(
        "Already confirmed",
        `<h1>Already confirmed</h1><p>${escapeHtml(label)} for <strong>${escapeHtml(found.row.job_ref)}</strong> (${escapeHtml(found.row.currency)} ${amountFormatted}) has already been approved.</p>`,
      );
    }
    return htmlPage(
      "Confirm retention release",
      `<h1>Confirm retention release</h1>
       <p>Job: <strong>${escapeHtml(found.row.job_ref)}</strong><br />
          Client: ${escapeHtml(found.row.client_name)}<br />
          Milestone: ${escapeHtml(label)}<br />
          Amount: <strong>${escapeHtml(found.row.currency)} ${amountFormatted}</strong></p>
       <form method="POST" action="?approve=${encodeURIComponent(token)}">
         <button type="submit" style="background:#0f172a;color:#fff;border:0;border-radius:6px;padding:12px 18px;font-size:15px;cursor:pointer;">Confirm release approval</button>
       </form>`,
    );
  }

  if (req.method === "POST") {
    const column = found.milestone === "pc" ? "first_released_at" : "second_released_at";
    const tokenCol = found.milestone === "pc" ? "pc_approve_token" : "dlp_approve_token";
    await supabase
      .from("dlp_contracts")
      .update({ [column]: new Date().toISOString() })
      .eq(tokenCol, token)
      .is(column, null);

    return htmlPage(
      "Release confirmed",
      `<h1>Release confirmed</h1><p>${escapeHtml(label)} for <strong>${escapeHtml(found.row.job_ref)}</strong> (${escapeHtml(found.row.currency)} ${amountFormatted}) is now recorded.</p>`,
    );
  }

  return new Response("Method not allowed", { status: 405 });
});
