export function addCalendarMonths(isoDate, months) {
  const [y, m, d] = isoDate.split("-").map(Number);
  const targetMonthIndex = (m - 1) + months;
  const targetYear = y + Math.floor(targetMonthIndex / 12);
  const targetMonth = ((targetMonthIndex % 12) + 12) % 12;
  const maxDay = new Date(Date.UTC(targetYear, targetMonth + 1, 0)).getUTCDate();
  const clampedDay = Math.min(d, maxDay);
  return `${targetYear}-${String(targetMonth + 1).padStart(2, "0")}-${String(clampedDay).padStart(2, "0")}`;
}

export function computeRetentionSplit({
  contractMinor,
  retentionBps,
  pcDate,
  dlpMonths,
  firstReleased = false,
  secondReleased = false,
  todayIso,
}) {
  const contract = BigInt(contractMinor);
  const bps = BigInt(retentionBps);
  const totalRetention = (contract * bps + 5000n) / 10000n;
  const firstMoiety = totalRetention / 2n;
  const secondMoiety = totalRetention - firstMoiety;
  const dlpEndDate = addCalendarMonths(pcDate, dlpMonths);

  const firstState = firstReleased ? "released" : todayIso >= pcDate ? "due_now" : "held";
  const secondState = secondReleased ? "released" : todayIso >= dlpEndDate ? "due_now" : "held";

  const buckets = { held: 0n, due_now: 0n, released: 0n };
  buckets[firstState] += firstMoiety;
  buckets[secondState] += secondMoiety;

  return {
    totalRetention,
    firstMoiety,
    secondMoiety,
    pcDate,
    dlpEndDate,
    firstState,
    secondState,
    heldMinor: buckets.held,
    dueNowMinor: buckets.due_now,
    releasedMinor: buckets.released,
  };
}