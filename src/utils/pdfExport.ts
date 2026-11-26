import { pdf } from '@react-pdf/renderer';
import React from 'react';
import { Invoice, UserProfile } from '../types';
import { InvoicePdfDocument } from '@/features/invoices/components/InvoicePdfDocument';
import { generateUpiQrDataUrl } from './upiQr';

export async function createInvoicePdf(invoice: Invoice, profile?: UserProfile): Promise<Blob> {
  const prof = profile || {
    name: 'Suren Hembram',
    addressLine1: 'Kanimahuli',
    addressLine2: 'P.O. Bend , P.S. Chakulia',
    cityStateZip: 'Chakulia Jharkhand 832301',
    country: 'India',
    phone: '08987608678',
    email: 'surenhembram97@gmail.com',
    website: 'suren-site.vercel.app',
    udyamNumber: 'UDYAM-JH-06-0090498-01-0004921',
    showUdyamOnBill: true,
    bankName: 'State Bank of India',
    accountType: 'Current Account',
    accountNumber: '45661497562',
    ifscCode: 'SBIN0014355',
    accountHolder: 'Suren Hembram',
    upiId: 'surenhembram@okaxis',
    showBankDetailsOnBill: true,
    showUpiOnBill: true,
    showQrOnBill: true,
    defaultNotes: 'Thanks for your business.',
    defaultTerms: 'Due on Receipt',
    signatureText: 'Authorized Signature',
  };

  let qrCodeUrl = '';
  if (invoice.showQr ?? prof.showQrOnBill ?? true) {
    if (prof.customQrUrl) {
      qrCodeUrl = prof.customQrUrl;
    } else if (prof.upiId) {
      try {
        qrCodeUrl = await generateUpiQrDataUrl(prof.upiId, prof.name, invoice.total, invoice.invoice_number);
      } catch (e) {
        console.warn('QR code generation failed, proceeding without QR:', e);
      }
    }
  }

  // Render React-PDF document to blob
  const docElement = React.createElement(InvoicePdfDocument, {
    invoice,
    profile: prof,
    qrCodeUrl,
  });

  return pdf(docElement as any).toBlob();
}

export async function printInvoice(invoice: Invoice, profile?: UserProfile): Promise<void> {
  const viewer = window.open('', '_blank');
  if (!viewer) {
    window.alert('Allow pop-ups to print the bill, or use Download PDF.');
    return;
  }

  viewer.document.title = invoice.invoice_number || 'Bill';
  viewer.document.body.textContent = 'Preparing bill PDF…';
  try {
    const blob = await createInvoicePdf(invoice, profile);
    if (viewer.closed) return;

    const frame = viewer.document.createElement('iframe');
    frame.title = 'Bill PDF';
    frame.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0';
    frame.onload = () => {
      try {
        frame.contentWindow?.focus();
        frame.contentWindow?.print();
      } catch {
        // Browsers that isolate the PDF viewer provide their own print button.
      }
    };
    frame.src = URL.createObjectURL(blob);
    const pdfUrl = frame.src;
    viewer.addEventListener("pagehide", () => URL.revokeObjectURL(pdfUrl), { once: true });
    viewer.document.body.replaceChildren(frame);
  } catch (err) {
    console.error('Invoice PDF generation failed:', err);
    if (!viewer.closed) viewer.document.body.textContent = 'Could not prepare the bill PDF. Please try again.';
  }
}

export async function downloadInvoicePdf(invoice: Invoice, profile?: UserProfile): Promise<void> {
  try {
    const blob = await createInvoicePdf(invoice, profile);
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${invoice.invoice_number || 'bill'}.pdf`;
    document.body.appendChild(a);
    a.click();
    window.URL.revokeObjectURL(url);
    document.body.removeChild(a);
  } catch (err) {
    console.error('Invoice PDF download failed:', err);
    window.alert('Could not download the bill PDF. Please try again.');
  }
}
