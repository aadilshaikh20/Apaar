/** Pure statistical/rule helpers for institution risk scoring. */
const mean = (a) => a.reduce((s, x) => s + x, 0) / a.length;

/** z-score of `latest` against historical values (needs >= 2 history points). */
function zScore(latest, history) {
  if (history.length < 2) return 0;
  const m = mean(history);
  const sd = Math.sqrt(mean(history.map((x) => (x - m) ** 2)));
  if (sd === 0) return latest === m ? 0 : Math.sign(latest - m) * 3;
  return (latest - m) / sd;
}

/**
 * Risk score 0-100 from four signals:
 *  over-intake ratio (40), enrolment z-score vs history (25),
 *  identical DOB/contact clusters (20), open validation issues per student (15).
 */
function computeRisk({ approved = 0, actual = 0, z = 0, clusterShare = 0, openIssueRate = 0 }) {
  const over = approved > 0 ? Math.max(0, actual - approved) / approved : actual > 0 ? 1 : 0;
  const parts = {
    overIntake: 40 * Math.min(1, over * 2),
    enrolmentSpike: 25 * Math.min(1, Math.abs(z) / 3),
    clusters: 20 * Math.min(1, clusterShare * 5),
    issues: 15 * Math.min(1, openIssueRate * 5),
  };
  const score = Math.round(Object.values(parts).reduce((a, b) => a + b, 0));
  const reasons = [];
  if (over > 0) reasons.push(`Enrolment exceeds approved intake by ${(over * 100).toFixed(0)}%`);
  if (Math.abs(z) >= 2) reasons.push(`Enrolment is ${z.toFixed(1)} standard deviations from the institution's history`);
  if (clusterShare > 0.02) reasons.push(`${(clusterShare * 100).toFixed(1)}% of students share identical DOB/contact details`);
  if (openIssueRate > 0.05) reasons.push(`${(openIssueRate * 100).toFixed(0)}% open validation issues per student`);
  return { score, level: score >= 60 ? 'HIGH' : score >= 30 ? 'MEDIUM' : 'LOW', reasons, parts };
}
module.exports = { zScore, computeRisk };
