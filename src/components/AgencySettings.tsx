import { RotateCcw, Save } from 'lucide-react';
import { useState } from 'react';
import { DEFAULT_AGENCY_CONFIG } from '../lib/branding';
import { AgencyConfig } from '../types/ticket';

interface AgencySettingsProps {
  agency: AgencyConfig;
  onSave: (next: AgencyConfig) => void;
}

const inputCls =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm text-[#0F1E33] placeholder:text-slate-400 focus:border-[#0B1F3A] focus:outline-none focus:ring-1 focus:ring-[#0B1F3A]/20';
const labelCls = 'mb-1 block text-xs font-semibold text-slate-700';

export function AgencySettings({ agency, onSave }: AgencySettingsProps) {
  const [draft, setDraft] = useState<AgencyConfig>(agency);
  const [termsText, setTermsText] = useState(agency.terms.join('\n'));
  const [savedMsg, setSavedMsg] = useState('');

  const handleSave = () => {
    const cleaned: AgencyConfig = {
      ...draft,
      terms: termsText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean),
    };
    onSave(cleaned);
    setSavedMsg('Agency branding saved locally and applied to ticket previews and PDFs.');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  const handleReset = () => {
    setDraft(DEFAULT_AGENCY_CONFIG);
    setTermsText(DEFAULT_AGENCY_CONFIG.terms.join('\n'));
    onSave(DEFAULT_AGENCY_CONFIG);
    setSavedMsg('Restored default MMS AIR TRAVELS settings.');
    setTimeout(() => setSavedMsg(''), 3000);
  };

  return (
    <div className="mx-auto max-w-3xl rounded-lg border border-slate-200 bg-white p-6">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-200 pb-4">
        <div>
          <h2 className="font-display text-lg font-bold text-[#0B1F3A]">
            MMS AIR TRAVELS Branding & Contact Details
          </h2>
          <p className="mt-1 text-xs text-slate-600">
            Customize the contact details, address, and terms printed on every generated itinerary and A4 PDF. Saved in your browser.
          </p>
        </div>
        <button
          type="button"
          onClick={handleReset}
          className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 whitespace-nowrap shrink-0"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span>Restore Defaults</span>
        </button>
      </div>

      <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div>
          <label className={labelCls}>Agency Name</label>
          <input
            type="text"
            value={draft.name}
            onChange={(e) => setDraft({ ...draft, name: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Tagline / Services</label>
          <input
            type="text"
            value={draft.tagline}
            onChange={(e) => setDraft({ ...draft, tagline: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Phone Number</label>
          <input
            type="text"
            value={draft.phone}
            onChange={(e) => setDraft({ ...draft, phone: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>WhatsApp Number</label>
          <input
            type="text"
            value={draft.whatsapp}
            onChange={(e) => setDraft({ ...draft, whatsapp: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Email Address</label>
          <input
            type="email"
            value={draft.email}
            onChange={(e) => setDraft({ ...draft, email: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Website</label>
          <input
            type="text"
            value={draft.website}
            onChange={(e) => setDraft({ ...draft, website: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Office Address</label>
          <input
            type="text"
            value={draft.address}
            onChange={(e) => setDraft({ ...draft, address: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>Accreditation / Subtitle</label>
          <input
            type="text"
            value={draft.iataRef}
            onChange={(e) => setDraft({ ...draft, iataRef: e.target.value })}
            className={inputCls}
          />
        </div>
        <div>
          <label className={labelCls}>24/7 Support Phone</label>
          <input
            type="text"
            value={draft.emergencyPhone}
            onChange={(e) => setDraft({ ...draft, emergencyPhone: e.target.value })}
            className={inputCls}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={labelCls}>Terms & Conditions (one line per point)</label>
          <textarea
            rows={6}
            value={termsText}
            onChange={(e) => setTermsText(e.target.value)}
            className={`${inputCls} text-xs leading-relaxed`}
          />
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-200 pt-4">
        <span className="text-xs font-medium text-emerald-700">{savedMsg}</span>
        <button
          type="button"
          onClick={handleSave}
          className="inline-flex items-center gap-2 rounded-md bg-[#0B1F3A] px-5 py-2.5 text-xs font-semibold text-white hover:bg-[#132D52] whitespace-nowrap shrink-0"
        >
          <Save className="h-3.5 w-3.5" />
          <span>Save Agency Details</span>
        </button>
      </div>
    </div>
  );
}
