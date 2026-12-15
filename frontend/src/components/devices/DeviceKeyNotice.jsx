import { useState } from 'react';
import { Copy, Check, KeyRound } from 'lucide-react';

/** Shows a freshly generated device API key once, with a copy button. */
export default function DeviceKeyNotice({ deviceId, apiKey }) {
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(apiKey);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      /* clipboard may be blocked; the key is still selectable */
    }
  };
  return (
    <div className="space-y-3">
      <div className="flex items-start gap-3 rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
        <KeyRound size={18} className="mt-0.5 shrink-0" />
        <p>
          This is the API key for <b>{deviceId}</b>. Program it into the ESP32-C3 firmware now. It is stored only as a hash and
          <b> will not be shown again</b>.
        </p>
      </div>
      <div className="flex gap-2">
        <code className="flex-1 overflow-x-auto rounded-lg bg-slate-900 px-3 py-2 font-mono text-xs break-all text-emerald-300 select-all">{apiKey}</code>
        <button type="button" className="btn-secondary" onClick={copy}>
          {copied ? <Check size={16} /> : <Copy size={16} />}
        </button>
      </div>
      <p className="text-xs text-slate-500">
        The hardware sends it in the <code className="rounded bg-slate-100 px-1">x-device-key</code> header to{' '}
        <code className="rounded bg-slate-100 px-1">POST /api/locations/update</code>.
      </p>
    </div>
  );
}
