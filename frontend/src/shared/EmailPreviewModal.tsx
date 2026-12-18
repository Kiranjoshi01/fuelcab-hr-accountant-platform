import { Paperclip, X } from 'lucide-react';
import { EmailLog } from './types';

export function EmailPreviewModal({
  email,
  onClose,
}: {
  email: EmailLog | null;
  onClose: () => void;
}) {
  if (!email) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="flex max-h-[90vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-2xl dark:border-[#1f3d30] dark:bg-[#0b1b14]">
        <div className="flex items-center justify-between border-b border-gray-200 px-5 py-4 dark:border-[#1f3d30]">
          <div>
            <h3 className="text-base font-bold text-gray-900 dark:text-emerald-50">
              {email.subject}
            </h3>
            <p className="mt-0.5 text-xs text-gray-500 dark:text-emerald-200/70">
              To: {email.recipientName} &lt;{email.recipientEmail}&gt; &bull; Status:{' '}
              <span className="font-semibold">{email.status}</span>
            </p>
            {email.attachmentName && (
              <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md bg-emerald-50 px-2 py-0.5 text-xs font-medium text-[#1D523B] dark:bg-emerald-950/60 dark:text-emerald-300">
                <Paperclip className="h-3.5 w-3.5" />
                Attachment: {email.attachmentName}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-gray-500 hover:bg-gray-100 dark:text-emerald-200 dark:hover:bg-[#163427]"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-auto bg-gray-100 p-4 dark:bg-[#07110d]">
          <iframe
            title="Email Preview"
            srcDoc={email.htmlBody}
            className="h-[520px] w-full rounded-lg border border-gray-200 bg-white"
          />
        </div>
      </div>
    </div>
  );
}
