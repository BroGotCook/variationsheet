import assert from "node:assert/strict";
import { addCalendarMonths, computeRetentionSplit } from "./retention-math.js";

assert.equal(addCalendarMonths("2027-08-31", 6), "2028-02-29");
assert.equal(addCalendarMonths("2026-08-31", 6), "2027-02-28");

const std = computeRetentionSplit({
  contractMinor: 6000000n,
  retentionBps: 500,
  pcDate: "2027-08-31",
  dlpMonths: 6,
  todayIso: "2027-09-01",
});
assert.equal(std.totalRetention, 300000n);
assert.equal(std.firstMoiety, 150000n);
assert.equal(std.secondMoiety, 150000n);
assert.equal(std.dueNowMinor, 150000n);
assert.equal(std.heldMinor, 150000n);

const odd = computeRetentionSplit({
  contractMinor: 100020n,
  retentionBps: 500,
  pcDate: "2027-01-10",
  dlpMonths: 12,
  todayIso: "2027-01-01",
});
assert.equal(odd.firstMoiety + odd.secondMoiety, odd.totalRetention);

console.log("retention-math checks passed");