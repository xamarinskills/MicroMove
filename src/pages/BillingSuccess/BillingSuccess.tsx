import { useEffect, useState } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { api } from '../../lib/api.js';
import './BillingSuccess.css';

interface InvoiceData {
  invoice_number:     string | null;
  hosted_invoice_url: string | null;
  invoice_pdf_url:    string | null;
  amount_paid_cents:  number;
  total_cents:        number;
  currency:           string;
  paid_at:            string;
  status:             string;
  customer_email:     string | null;
  customer_name:      string | null;
  plan: {
    name:        string;
    slug:        string;
    price_cents: number;
    interval:    string;
  } | null;
  subscription: {
    status:             string;
    trial_end:          string | null;
    current_period_end: string;
  } | null;
}

function formatCurrency(cents: number, currency = 'USD') {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: currency.toUpperCase(),
    minimumFractionDigits: 2,
  }).format(cents / 100);
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

export default function BillingSuccess() {
  const [params] = useSearchParams();
  const sessionId = params.get('session_id');

  const [invoice, setInvoice] = useState<InvoiceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [fetchError, setFetchError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionId) {
      setFetchError('No session ID found in URL.');
      setLoading(false);
      return;
    }

    api.get(`/api/billing/checkout/success?session_id=${sessionId}`)
      .then((data: any) => {
        setInvoice(data);
      })
      .catch((err: any) => {
        setFetchError(err?.message ?? 'Failed to load invoice details.');
      })
      .finally(() => setLoading(false));
  }, [sessionId]);

  if (loading) {
    return (
      <div className="bs-page">
        <div className="bs-loading">
          <div className="bs-spinner" />
          <p>Loading your invoice…</p>
        </div>
      </div>
    );
  }

  if (fetchError || !invoice) {
    return (
      <div className="bs-page">
        <div className="bs-error-card">
          <div className="bs-error-icon">⚠️</div>
          <h2>Could not load invoice</h2>
          <p>{fetchError ?? 'Invoice data is unavailable.'}</p>
          <Link to="/dashboard" className="bs-btn-primary">Go to Dashboard</Link>
        </div>
      </div>
    );
  }

  const isTrial = invoice.subscription?.status === 'trialing';
  const trialEnd = invoice.subscription?.trial_end;
  const nextBilling = invoice.subscription?.current_period_end;

  return (
    <div className="bs-page">
      {/* ── Confetti dots (CSS only) ── */}
      <div className="bs-confetti" aria-hidden="true">
        {Array.from({ length: 18 }).map((_, i) => (
          <span key={i} className={`bs-dot bs-dot-${i % 6}`} />
        ))}
      </div>

      <div className="bs-card">
        {/* ── SUCCESS HEADER ── */}
        <div className="bs-header">
          <div className="bs-check-ring">
            <svg viewBox="0 0 52 52" fill="none" aria-hidden="true">
              <circle cx="26" cy="26" r="25" stroke="currentColor" strokeWidth="2" />
              <path d="M14 27l8 8 16-16" stroke="currentColor" strokeWidth="3"
                    strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </div>
          <h1 className="bs-title">Payment Successful!</h1>
          <p className="bs-subtitle">
            {isTrial
              ? `Your 14-day free trial has started. Enjoy MicroMove ${invoice.plan?.name ?? 'Pro'}!`
              : `Welcome to MicroMove ${invoice.plan?.name ?? ''}! Your subscription is active.`}
          </p>
        </div>

        {/* ── PLAN BADGE ── */}
        {invoice.plan && (
          <div className="bs-plan-badge">
            <span className="bs-plan-icon">⚡</span>
            <span className="bs-plan-name">{invoice.plan.name}</span>
            <span className="bs-plan-price">
              {formatCurrency(invoice.plan.price_cents, invoice.currency)} / {invoice.plan.interval}
            </span>
          </div>
        )}

        {/* ── INVOICE DETAILS ── */}
        <div className="bs-invoice-section">
          <h2 className="bs-section-title">Invoice Details</h2>
          <div className="bs-invoice-grid">

            {invoice.invoice_number && (
              <div className="bs-invoice-row">
                <span className="bs-label">Invoice Number</span>
                <span className="bs-value bs-mono">{invoice.invoice_number}</span>
              </div>
            )}

            <div className="bs-invoice-row">
              <span className="bs-label">Date</span>
              <span className="bs-value">{formatDate(invoice.paid_at)}</span>
            </div>

            {invoice.customer_email && (
              <div className="bs-invoice-row">
                <span className="bs-label">Billed To</span>
                <span className="bs-value">{invoice.customer_email}</span>
              </div>
            )}

            <div className="bs-invoice-row">
              <span className="bs-label">Status</span>
              <span className="bs-value">
                <span className="bs-badge-paid">
                  {isTrial ? '✓ Trial Active' : '✓ Paid'}
                </span>
              </span>
            </div>

            {isTrial && trialEnd && (
              <div className="bs-invoice-row">
                <span className="bs-label">Trial Ends</span>
                <span className="bs-value">{formatDate(trialEnd)}</span>
              </div>
            )}

            {nextBilling && (
              <div className="bs-invoice-row">
                <span className="bs-label">Next Billing Date</span>
                <span className="bs-value">{formatDate(nextBilling)}</span>
              </div>
            )}

            <div className="bs-invoice-divider" />

            <div className="bs-invoice-row bs-total-row">
              <span className="bs-label">Amount Charged</span>
              <span className="bs-value bs-total-value">
                {formatCurrency(invoice.amount_paid_cents, invoice.currency)}
                {isTrial && invoice.amount_paid_cents === 0 && (
                  <span className="bs-free-tag">FREE TRIAL</span>
                )}
              </span>
            </div>
          </div>
        </div>

        {/* ── INVOICE ACTIONS ── */}
        <div className="bs-actions">
          {invoice.hosted_invoice_url && (
            <a
              href={invoice.hosted_invoice_url}
              target="_blank"
              rel="noopener noreferrer"
              className="bs-btn-secondary"
              data-testid="view-invoice-btn"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8z"/>
                <polyline points="14 2 14 8 20 8"/>
                <line x1="16" y1="13" x2="8" y2="13"/>
                <line x1="16" y1="17" x2="8" y2="17"/>
                <polyline points="10 9 9 9 8 9"/>
              </svg>
              View Invoice
            </a>
          )}

          {invoice.invoice_pdf_url && (
            <a
              href={invoice.invoice_pdf_url}
              target="_blank"
              rel="noopener noreferrer"
              className="bs-btn-secondary"
              data-testid="download-pdf-btn"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                <path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" y1="15" x2="12" y2="3"/>
              </svg>
              Download PDF
            </a>
          )}

          <Link
            to="/dashboard"
            className="bs-btn-primary"
            data-testid="go-to-dashboard-btn"
          >
            Go to Dashboard →
          </Link>
        </div>

        {/* ── FOOTER NOTE ── */}
        <p className="bs-footer-note">
          A copy of this invoice has been sent to your email.
          You can always view past invoices in{' '}
          <Link to="/settings?tab=billing">Settings → Billing</Link>.
        </p>
      </div>
    </div>
  );
}
