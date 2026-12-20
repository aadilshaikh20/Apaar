const maskName = (n = '') => n.split(' ').filter(Boolean).map((w) => w[0] + '*'.repeat(Math.max(2, w.length - 1))).join(' ');
const maskApaar = (id = '') => (id.length === 12 ? `${id.slice(0, 4)}-XXXX-${id.slice(8)}` : id);

/** Role-based presentation of a Student document. */
function presentStudent(doc, role) {
  const o = doc.toJSON ? doc.toJSON() : { ...doc };
  if (role === 'AUDITOR') {
    o.name = maskName(o.name);
    o.dob = o.dob ? o.dob.slice(0, 4) : o.dob;
    delete o.contact;
  }
  return o;
}
module.exports = { maskName, maskApaar, presentStudent };
