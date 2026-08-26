export function formatCurrency(amount: number): string {
  return `PKR ${Math.abs(amount).toLocaleString('en-PK')}`;
}

export function formatDate(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function formatDateTime(date: string | Date): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatNumber(n: number): string {
  return n.toLocaleString('en-US');
}

export function cn(...classes: (string | boolean | undefined | null)[]): string {
  return classes.filter(Boolean).join(' ');
}

export function generateInvoiceNumber(n: number): string {
  return `INV-${10000 + n}`;
}

export function generatePONumber(n: number): string {
  return `PO-${20000 + n}`;
}
