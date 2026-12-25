import { useState } from 'react';
import { Check, Copy, ExternalLink, MessageCircle, X } from 'lucide-react';
import { buildWhatsAppMessage } from '../lib/branding';
import { AgencyConfig, TicketData } from '../types/ticket';

interface WhatsAppModalProps {
  open: boolean;
  onClose: () => void;
  ticket: TicketData;
  agency: AgencyConfig;
}

export function WhatsAppModal({ open, onClose, ticket, agency }: WhatsAppModalProps) {
  const [phone, setPhone] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const message = buildWhatsAppMessage(ticket, agency);
  const digitsOnly = phone.replace(/[^\d]/g, '');
  const waHref = digitsOnly
    ? `https://wa.me/${digitsOnly}?text=${encodeURIComponent(message)}`
    : `https://wa.me/?text=${encodeURIComponent(message)}`;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-center justify-center bg-[#061428]/55 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="wa-modal-title"
    >
      <div className="w-full max-w-lg overflow-hidden rounded-lg border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between bg-[#0B1F3A] px-5 py-3.5 text-white">
          <div className="flex items-center gap-2">
            <MessageCircle className="h-4 w-4 text-[#E2C47F]" />
            <h3 id="wa-modal-title" className="font-display text-sm font-bold">
              Share Itinerary via WhatsApp
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded p-1 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4 p-5">
          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Recipient WhatsApp Number (optional, with country code)
            </label>
            <input
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="e.g. 919840000000"
              className="w-full rounded-md border border-slate-300 px-3 py-2 font-mono text-xs text-[#0F1E33] focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>

          <div>
            <label className="mb-1 block text-xs font-semibold text-slate-700">
              Formatted Message Preview
            </label>
            <textarea
              readOnly
              rows={10}
              value={message}
              className="clean-scroll w-full rounded-md border border-slate-200 bg-[#F8FAFC] p-3 font-mono text-[11px] leading-relaxed text-slate-800"
            />
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              {copied ? <Check className="h-3.5 w-3.5 text-emerald-700" /> : <Copy className="h-3.5 w-3.5" />}
              <span>{copied ? 'Copied' : 'Copy Message'}</span>
            </button>

            <a
              href={waHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 rounded-md bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800 whitespace-nowrap shrink-0"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>Open in WhatsApp</span>
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
