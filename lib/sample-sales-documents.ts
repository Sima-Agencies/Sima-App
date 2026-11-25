import { documentLayouts } from './document-layouts.ts';
import { invoiceDetailsSchema } from './business-suite.ts';
import { emptyWorkspace, type Workspace } from './workspace.ts';

export function sampleSalesDocuments(): Workspace['invoices'] {
  const brand = emptyWorkspace().brand;
  return [
    {
      id: 'example-studio', jobId: '', quoteId: '', customerId: 'example-customer-1',
      number: 'SAMPLE-INV-1042', title: 'Brand identity and launch collateral', status: 'sent',
      dueDate: '2026-12-11', paidAt: '', createdAt: '2026-11-27T09:00:00Z',
      brand: { ...brand, business: 'Southline Creative Studio', email: 'accounts@southline.example', primary: '#433064', accent: '#d6f646' },
      customerSnapshot: { id: 'example-customer-1', name: 'Thandi Mokoena', company: 'Kopano Coffee House', email: 'studio@kopano.example', phone: '', address: 'Braamfontein, Johannesburg' },
      notes: 'Illustrative invoice. A 50% deposit is shown as received. No payment is requested.',
      lines: [
        { description: 'Brand identity package', detail: 'Discovery session, two concept directions and final logo suite.', quantity: 1, rate: 6800, unit: 'package', groupId: 'identity' },
        { description: 'Launch collateral', detail: 'Four social templates and one print-ready menu.', quantity: 1, rate: 2400, unit: 'package', groupId: 'launch' },
      ],
      details: invoiceDetailsSchema.parse({
        template: 'studio', colour: '#433064', logoPosition: 'center', typeface: documentLayouts.studio.typeface,
        groups: [{ id: 'identity', name: 'Brand identity' }, { id: 'launch', name: 'Launch collateral' }],
        reference: 'KOP-BRAND-2026', issuedAt: '2026-11-27', terms: 'Balance due within 14 days. Quote acceptance covers two revision rounds.',
        payments: [{ id: 'sample-deposit', amount: 4600, date: '2026-11-27', reference: 'Illustrative deposit' }],
      }),
    },
    {
      id: 'example-maintenance', jobId: '', quoteId: '', customerId: 'example-customer-2',
      number: 'SAMPLE-INV-2078', title: 'November office cleaning', status: 'paid',
      dueDate: '2026-11-25', paidAt: '2026-11-25', createdAt: '2026-11-20T10:00:00Z',
      brand: { ...brand, business: 'Blue Hour Facilities', primary: '#173d53', email: 'office@bluehour.example' },
      customerSnapshot: { id: 'example-customer-2', company: 'Riverview Office Park', name: 'Lerato Dlamini', email: 'office@riverview.example', phone: '', address: 'Midrand, Gauteng' },
      notes: 'Illustrative invoice. No goods or services were supplied.',
      lines: [
        { description: 'After-hours office clean', detail: 'Weekly clean of meeting rooms, kitchen and common areas.', quantity: 4, rate: 850, unit: 'visit' },
        { description: 'Sanitary consumables', quantity: 2, rate: 280, unit: 'kit', discountPercent: 10 },
      ],
      details: invoiceDetailsSchema.parse({
        template: 'ledger', colour: '#173d53', logoPosition: 'inline', typeface: 'mono', taxRate: 15,
        issuedAt: '2026-11-20', reference: 'PO-RIV-118',
        payments: [{ id: 'example-eft', amount: 4489.6, date: '2026-11-25', reference: 'Illustrative EFT' }],
      }),
    },
    {
      id: 'example-web', jobId: '', quoteId: '', customerId: 'example-customer-3',
      number: 'SAMPLE-INV-3031', title: 'Website build and hosting setup', status: 'draft',
      dueDate: '', paidAt: '', createdAt: '2026-11-25T10:00:00Z',
      brand: { ...brand, business: 'Fieldwork Web Studio', primary: '#15594d', email: 'hello@fieldwork.example' },
      customerSnapshot: { id: 'example-customer-3', company: 'Dune Trail Tours', name: 'Amo Nkosi', email: 'hello@dunetrail.example', phone: '', address: 'Cape Town, Western Cape' },
      notes: 'Illustrative draft. Payment details are deliberately omitted.',
      lines: [
        { description: 'Four-page website', detail: 'Responsive layout, client-supplied content and enquiry links.', quantity: 1, rate: 7500, unit: 'project' },
        { description: 'Managed hosting', detail: 'One year of hosting with HTTPS.', quantity: 12, rate: 120, unit: 'month' },
      ],
      details: invoiceDetailsSchema.parse({ template: 'editorial', logoPosition: 'right', typeface: 'serif', colour: '#15594d' }),
    },
    {
      id: 'example-catering', jobId: '', quoteId: '', customerId: 'example-customer-4',
      number: 'SAMPLE-INV-4056', title: 'Workshop catering and venue setup', status: 'sent',
      dueDate: '2026-12-04', paidAt: '', createdAt: '2026-11-23T09:00:00Z',
      brand: { ...brand, business: 'Maroela Kitchen & Events', primary: '#80432e', accent: '#f7ca87', email: 'bookings@maroela.example' },
      customerSnapshot: { id: 'example-customer-4', company: 'Northbank Skills Centre', name: 'Lebogang Molefe', email: 'events@northbank.example', phone: '', address: 'Centurion, Gauteng' },
      notes: 'Illustrative invoice for a two-day session. No payment is requested.',
      lines: [
        { description: 'Lunch and refreshments', detail: 'Twenty-four delegates per day. Includes vegetarian options.', quantity: 48, rate: 185, unit: 'guest' },
        { description: 'Buffet setup and service', detail: 'Crockery, table linen and two servers.', quantity: 2, rate: 1150, unit: 'day' },
        { description: 'Delivery and collection', quantity: 1, rate: 650, unit: 'trip' },
      ],
      details: invoiceDetailsSchema.parse({
        template: 'classic', colour: '#80432e', logoPosition: 'left', taxRate: 15, issuedAt: '2026-11-23',
        reference: 'PO-NORTH-062', terms: 'Final guest count fixed three working days before the event.',
      }),
    },
    {
      id: 'example-installation', jobId: '', quoteId: '', customerId: 'example-customer-5',
      number: 'SAMPLE-INV-5064', title: 'Backup power installation', status: 'sent',
      dueDate: '2026-12-09', paidAt: '', createdAt: '2026-11-24T10:00:00Z',
      brand: { ...brand, business: 'Cobalt Electrical Services', primary: '#224466', accent: '#e7b547', email: 'accounts@cobalt.example' },
      customerSnapshot: { id: 'example-customer-5', name: 'Asanda Hlatshwayo', company: 'Mabaso Printworks', email: 'accounts@mabaso.example', phone: '', address: 'Randburg, Johannesburg' },
      notes: 'Illustrative invoice. The deposit and amounts are examples.',
      lines: [
        { description: '5 kW inverter and battery', detail: 'Inverter, lithium battery and mounting hardware.', quantity: 1, rate: 28900, unit: 'kit', groupId: 'equipment' },
        { description: 'Install and commission', detail: 'Load test, changeover demonstration and handover.', quantity: 6, rate: 650, unit: 'hour', groupId: 'labour' },
      ],
      details: invoiceDetailsSchema.parse({
        template: 'ledger', colour: '#224466', logoPosition: 'inline', typeface: 'mono',
        groups: [{ id: 'equipment', name: 'Equipment' }, { id: 'labour', name: 'Labour' }],
        issuedAt: '2026-11-24', reference: 'COB-JOB-2608', terms: 'Balance due 15 days after commissioning.',
        payments: [{ id: 'sample-installation-deposit', amount: 10000, date: '2026-11-24', reference: 'Illustrative deposit' }],
      }),
    },
  ];
}
