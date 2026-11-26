import type { NumberingSettings } from '../src/types';

export function nextDocumentNumber(docType: string, numbering: Partial<NumberingSettings>, existingInvoices: { invoice_number: string; doc_type: string }[]) {
  let prefix = numbering.billOfSupplyPrefix || 'BOS-';
  let seq = numbering.nextNumberBOS || 1;

  if (docType === 'INVOICE') {
    prefix = numbering.invoicePrefix || 'INV-';
    seq = numbering.nextNumberINV || 1;
  } else if (docType === 'ESTIMATE' || docType === 'PROFORMA') {
    prefix = numbering.estimatePrefix || 'EST-';
    seq = numbering.nextNumberEST || 1;
  } else if (docType === 'RECEIPT') {
    prefix = numbering.receiptPrefix || 'REC-';
    seq = numbering.nextNumberREC || 1;
  }

  let maxNumInDb = 0;
  for (const inv of existingInvoices) {
    const invNum = inv.invoice_number || '';
    const numMatch = invNum.match(/\d+$/);
    if (numMatch) {
      const n = parseInt(numMatch[0], 10);
      // If invoice has matching prefix or matching docType
      if (invNum.startsWith(prefix) || inv.doc_type === docType) {
        if (n > maxNumInDb) {
          maxNumInDb = n;
        }
      }
    }
  }

  if (maxNumInDb >= seq) {
    seq = maxNumInDb + 1;
  }

  // Format with 6 digits padding like INV-000001 or BOS-000001
  const formatted = `${prefix}${String(seq).padStart(6, '0')}`;
  return { nextNumber: formatted, prefix, sequence: seq };
}
