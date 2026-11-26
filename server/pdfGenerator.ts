import type { Invoice, UserProfile } from '../src/types';
import { createInvoicePdf } from '../src/utils/pdfExport';

export async function generateVectorPdfBuffer(invoice: Invoice, profile: UserProfile): Promise<Buffer> {
  const blob = await createInvoicePdf(invoice, profile);
  return Buffer.from(await blob.arrayBuffer());
}
