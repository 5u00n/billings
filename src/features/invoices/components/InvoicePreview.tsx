import React, { useEffect, useState } from 'react';
import type { Invoice, UserProfile } from '@/types';
import { getInvoicePdf } from '@/utils/pdfExport';

interface InvoicePreviewProps {
  invoice: Invoice;
  profile: UserProfile;
}

export function InvoicePreview({ invoice, profile }: InvoicePreviewProps) {
  const [url, setUrl] = useState('');
  const [status, setStatus] = useState<'loading' | 'ready' | 'error'>('loading');
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setStatus('loading');
    const timer = window.setTimeout(async () => {
      try {
        const blob = await getInvoicePdf(invoice, profile);
        if (!active) return;
        setUrl(URL.createObjectURL(blob));
        setStatus('ready');
      } catch {
        if (active) {
          setUrl('');
          setStatus('error');
        }
      }
    }, 250);
    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [invoice, profile, attempt]);

  useEffect(() => () => {
    if (url) URL.revokeObjectURL(url);
  }, [url]);

  return (
    <section aria-label="Bill PDF preview" className="relative aspect-[210/297] w-full bg-white">
      {url && (
        <iframe
          title="Bill PDF preview"
          src={url + '#zoom=page-width'}
          className="absolute inset-0 h-full w-full border-0"
        />
      )}
      {status !== 'ready' && (
        <div role="status" className="absolute top-2 left-2 rounded bg-white px-3 py-2 text-xs text-slate-700 shadow">
          {status === 'loading' ? 'Updating PDF preview…' : (
            <>Could not load the PDF. <button className="underline" onClick={() => setAttempt(n => n + 1)}>Retry</button></>
          )}
        </div>
      )}
    </section>
  );
}
