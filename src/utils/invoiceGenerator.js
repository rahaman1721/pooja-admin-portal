import { jsPDF } from 'jspdf';

export const generateGSTInvoice = (payment = {}) => {
  const doc = new jsPDF({ unit: 'mm', format: 'a4' });
  const amount = Number(payment.amount) || 0;
  const fee = payment.platformFee != null ? Number(payment.platformFee) : Math.round(amount * 0.02 * 100) / 100;
  const gst = payment.gstOnFee != null ? Number(payment.gstOnFee) : Math.round(fee * 0.18 * 100) / 100;
  const net = payment.netSellerAmount != null ? Number(payment.netSellerAmount) : Math.max(0, amount - fee - gst);
  const invId = `INV-${payment.paymentId || payment.id || Date.now()}`;

  doc.setFillColor(255, 113, 56);
  doc.rect(0, 0, 210, 26, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text('POOJA COCONUT SCAN AI - GST TAX INVOICE', 14, 12);
  doc.setFontSize(9);
  doc.setFont('helvetica', 'normal');
  doc.text('Global Tubings Components · Chennai, Tamil Nadu - 600098', 14, 19);

  doc.setTextColor(17, 24, 39);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Invoice ID: ${invId}`, 14, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Date: ${payment.createdAt ? new Date(payment.createdAt).toLocaleString('en-IN') : new Date().toLocaleString('en-IN')}`, 14, 45);
  doc.text(`Payment ID: ${payment.paymentId || payment.id || 'N/A'}`, 14, 52);
  doc.text(`Trade ID: ${payment.tradeId || 'N/A'}`, 14, 59);
  doc.text(`Buyer: ${payment.buyerId || 'N/A'}   |   Seller: ${payment.sellerId || 'N/A'}`, 14, 66);
  doc.text(`Status: ${String(payment.status || 'completed').toUpperCase()}`, 14, 73);

  doc.line(14, 80, 196, 80);
  doc.setFont('helvetica', 'bold');
  doc.text('Gross Amount (INR)', 14, 90);
  doc.text(`Rs. ${amount.toLocaleString('en-IN')}`, 196, 90, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.text('Platform Fee (2%)', 14, 99);
  doc.text(`Rs. ${fee.toLocaleString('en-IN')}`, 196, 99, { align: 'right' });
  doc.text('GST on Platform Fee (18% CGST/SGST)', 14, 108);
  doc.text(`Rs. ${gst.toLocaleString('en-IN')}`, 196, 108, { align: 'right' });
  doc.line(14, 114, 196, 114);
  doc.setFont('helvetica', 'bold');
  doc.text('Net Settlement Amount', 14, 123);
  doc.text(`Rs. ${net.toLocaleString('en-IN')}`, 196, 123, { align: 'right' });

  doc.setFontSize(8.5);
  doc.setFont('helvetica', 'normal');
  doc.setTextColor(107, 114, 128);
  doc.text('System generated GST Invoice by Global Tubings Components (globaltubingscomponents@gmail.com)', 14, 145);

  doc.save(`${invId}.pdf`);
};

export default { generateGSTInvoice };
