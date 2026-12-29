import { createClient } from "npm:@supabase/supabase-js@2";

const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
const supabase = createClient(supabaseUrl, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
const resendKey = Deno.env.get("RESEND_API_KEY") ?? "";
const fromEmail = Deno.env.get("DLP_FROM_EMAIL") ?? "";

function addMonths(isoDate: string, months: number): string {
  const [y, m, d] = isoDate.split("-").map(Number);
  const idx = (m - 1) + months;
  const ty = y + Math.floor(idx / 12);
  const tm = ((idx % 12) + 12) % 12;
  const maxDay = new Date(Date.UTC(ty, tm + 1, 0)).getUTCDate();
  return `${ty}-${String(tm + 1).padStart(2, "0")}-${String(Math.min(d, maxDay)).padStart(2, "0")}`;
}

function daysUntil(targetIso: string, todayIso: string): number {
  const [ty, tm, td] = targetIso.split("-").map(Number);
  const [cy, cm, cd] = todayIso.split("-").map(Number);
  return Math.round((Date.UTC(ty, tm - 1, td) - Date.UTC(cy, cm - 1, cd)) / 86400000);
}

Deno.serve(async (req) => {
  const cronSecret = Deno.env.get("DLP_CRON_SECRET");
  if (cronSecret && req.headers.get("x-cron-secret") !== cronSecret) {
    return new Response("Unauthorized", { status: 401 });
  }

  const todayIso = new Date().toISOString().slice(0, 10);
  const { data: rows, error } = await supabase
    .from("dlp_contracts")
    .select("*")
    .or("first_released_at.is.null,second_released_at.is.null");

  if (error) {
    return Response.json({ ok: false, error: error.message }, { status: 500 });
  }

  let sent = 0;
  for (const row of rows ?? []) {
    const dlpEnd = addMonths(row.pc_date, row.dlp_months);
    const checks = [
      { active: !row.first_released_at, target: row.pc_date, days: 30, bit: 1, label: "Moiety 1 (PC) in 30 days", token: row.pc_approve_token },
      { active: !row.first_released_at, target: row.pc_date, days: 7, bit: 2, label: "Moiety 1 (PC) in 7 days", token: row.pc_approve_token },
      { active: !row.second_released_at, target: dlpEnd, days: 30, bit: 4, label: "Moiety 2 (Final DLP) in 30 days", token: row.dlp_approve_token },
      { active: !row.second_released_at, target: dlpEnd, days: 7, bit: 8, label: "Moiety 2 (Final DLP) in 7 days", token: row.dlp_approve_token },
    ];

    for (const c of checks) {
      if (!c.active || daysUntil(c.target, todayIso) !== c.days) continue;
      const { data: claimed } = await supabase.rpc("dlp_claim_reminder", {
        p_contract_id: row.id,
        p_bit: c.bit,
      });
      if (!claimed || !claimed.length) continue;

      try {
        if (!resendKey || !fromEmail) {
          throw new Error("Missing RESEND_API_KEY or DLP_FROM_EMAIL");
        }
        const approveUrl = `${supabaseUrl}/functions/v1/dlp-approve?token=${c.token}`;
        const mailRes = await fetch("https://api.resend.com", {
          method: "POST",
          headers: {
            authorization: `Bearer ${resendKey}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            from: fromEmail,
            to: [row.client_email],
            subject: `Retention release reminder: ${row.job_ref} (${c.label})`,
            text: `Job ${row.job_ref} (${row.client_name}) reaches ${c.label} on ${c.target}.\n\nConfirm release: ${approveUrl}`,
          }),
        });
        if (!mailRes.ok) {
          throw new Error(`Email API ${mailRes.status}`);
        }
        sent += 1;
      } catch {
        await supabase.rpc("dlp_release_reminder_claim", {
          p_contract_id: row.id,
          p_bit: c.bit,
        });
      }
    }
  }

  return Response.json({ ok: true, todayIso, sent });
});