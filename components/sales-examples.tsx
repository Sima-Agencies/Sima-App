'use client';
import { useState } from 'react';
import { InvoicePaper } from './invoice-studio';
import { sampleSalesDocuments } from '../lib/sample-sales-documents';

export function SalesExamples({ quotation = false }: { quotation?: boolean }) {
  const [selected, setSelected] = useState(0);
  const examples = sampleSalesDocuments();
  const invoice = examples[selected];
  return <details className="panel sales-example-panel">
    <summary>Preview example {quotation ? 'quotations' : 'invoices'}</summary>
    <p>Fictional documents for reference. These examples stay out of your records and totals.</p>
    <label>Example <select value={selected} onChange={event => setSelected(Number(event.target.value))}>
      {examples.map((example, index) => <option key={example.id} value={index}>{example.title}</option>)}
    </select></label>
    <div className="sales-example-preview">
      <InvoicePaper invoice={quotation ? { ...invoice, number: invoice.number.replace('INV', 'QUO'), status: 'sent', notes: 'Illustrative quotation. No payment is requested.', details: invoice.details && { ...invoice.details, payments: [] } } : invoice}
        documentLabel={quotation ? 'QUOTATION' : undefined}/>
    </div>
  </details>;
}
