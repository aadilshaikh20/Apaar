const PDFDocument = require('pdfkit');
const QRCode = require('qrcode');
const Institution = require('../models/Institution');
const cfg = require('../config/env');
const { signToken } = require('./verificationService');

/** Streams a PDF record certificate (APAAR ID beside student/record ID + QR to the public verifier). */
async function streamCertificate(student, res) {
  const inst = await Institution.findById(student.institutionId).select('name aicteId state');
  const url = `${cfg.clientUrl}/verify/${signToken(student)}`;
  const qr = await QRCode.toBuffer(url, { width: 220, margin: 1 });
  const doc = new PDFDocument({ size: 'A4', margin: 56 });
  doc.pipe(res);
  doc.fontSize(20).text('AICTE Student Record Certificate', { align: 'center' }).moveDown(0.3);
  doc.fontSize(10).fillColor('#555').text('Generated from the AICTE central repository (prototype)', { align: 'center' }).fillColor('#000').moveDown(2);
  const rows = [
    ['APAAR ID', student.apaarId], ['Student record ID', student.id], ['Name', student.name],
    ['Institution', `${inst?.name} (${inst?.aicteId})`], ['State', inst?.state], ['Course', student.course],
    ['Academic year', student.academicYear], ['Admission category', student.admissionCategory], ['Enrolment status', student.enrolmentStatus],
  ];
  rows.forEach(([k, v]) => doc.fontSize(11).font('Helvetica-Bold').text(`${k}: `, { continued: true }).font('Helvetica').text(String(v ?? '-')).moveDown(0.4));
  doc.moveDown().font('Helvetica-Bold').text('Record hash (SHA-256)').font('Courier').fontSize(8).text(student.recordHash).font('Helvetica');
  doc.image(qr, 56, doc.y + 16, { width: 130 });
  doc.fontSize(9).text('Scan to verify this record online. The QR carries a signed token; any change to the record invalidates it.', 200, doc.y + 60, { width: 300 });
  doc.end();
}
module.exports = { streamCertificate };
