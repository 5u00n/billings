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

// Share the latest render across preview, print and download, including while it is in flight.
let latestPdf: { key: string; result: Promise<Blob> } | undefined;

export function getInvoicePdf(invoice: Invoice, profile?: UserProfile): Promise<Blob> {
  const key = JSON.stringify([invoice, profile]);
  if (latestPdf?.key === key) return latestPdf.result;
  const result = createInvoicePdf(invoice, profile).catch(error => {
    if (latestPdf?.result === result) latestPdf = undefined;
    throw error;
  });
  latestPdf = { key, result };
  return result;
}

export async function printInvoice(invoice: Invoice, profile?: UserProfile): Promise<void> {
  const dialog = document.createElement('dialog');
  dialog.className = 'invoice-pdf-dialog';
  dialog.setAttribute('aria-label', 'Print bill PDF');

  const toolbar = document.createElement('div');
  const status = document.createElement('span');
  status.textContent = 'Preparing bill PDF…';
  status.setAttribute('role', 'status');
  const close = document.createElement('button');
  close.textContent = 'Close';
  close.onclick = () => dialog.close();
  toolbar.append(status, close);
  dialog.append(toolbar);
  document.body.append(dialog);

  let url: string | undefined;
  dialog.addEventListener('close', () => {
    dialog.remove();
    if (url) URL.revokeObjectURL(url);
  }, { once: true });
  dialog.showModal();
  try {
    const blob = await getInvoicePdf(invoice, profile);
    if (!dialog.open) return;
    url = URL.createObjectURL(blob);
    const download = document.createElement('a');
    download.href = url;
    download.download = `${invoice.invoice_number || 'bill'}.pdf`;
    download.textContent = 'Download PDF';
    toolbar.insertBefore(download, close);
    status.textContent = 'Use the PDF viewer’s Print button.';
    const frame = document.createElement('iframe');
    frame.title = invoice.invoice_number || 'Bill PDF';
    frame.src = url;
    dialog.append(frame);
  } catch (err) {
    console.error('Invoice PDF generation failed:', err);
    status.textContent = 'Could not prepare the bill PDF. Please try again.';
  }
}

export async function downloadInvoicePdf(invoice: Invoice, profile?: UserProfile): Promise<void> {
  try {
    const blob = await getInvoicePdf(invoice, profile);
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
