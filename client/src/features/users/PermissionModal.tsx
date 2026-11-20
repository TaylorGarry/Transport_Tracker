import { Check, ShieldCheck, X } from "lucide-react";
import { useState } from "react";
import { PERMISSION_LABELS, PERMISSIONS, ROLE_LABELS, type Permission } from "../../constants/access";
import type { AuthUser } from "../../types/api";

interface PermissionModalProps {
  user: AuthUser;
  onClose: () => void;
  onSubmit: (permissions: Permission[]) => Promise<void>;
}

export const PermissionModal = ({ user, onClose, onSubmit }: PermissionModalProps) => {
  const [selected, setSelected] = useState<Permission[]>(user.permissions);
  const [saving, setSaving] = useState(false);

  const toggle = (permission: Permission) => {
    setSelected((current) =>
      current.includes(permission) ? current.filter((item) => item !== permission) : [...current, permission],
    );
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-slate-900/60 p-4 backdrop-blur-sm sm:p-6"
      role="dialog"
      aria-modal="true"
      aria-labelledby="permission-modal-title"
    >
      <div className="my-4 w-full max-w-2xl overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-2xl shadow-slate-900/20 sm:my-8">
        {/* Header — gradient banner */}
        <div className="relative overflow-hidden bg-gradient-to-br from-blue-600 to-blue-700 px-5 py-5 text-white sm:px-6 sm:py-6">
          <div className="pointer-events-none absolute -right-12 -top-12 h-32 w-32 rounded-full bg-white/10 blur-2xl" />
          <div className="pointer-events-none absolute -bottom-16 -left-8 h-32 w-32 rounded-full bg-white/5 blur-2xl" />

          <div className="relative flex items-start justify-between gap-3">
            <div className="min-w-0">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.16em] text-white ring-1 ring-inset ring-white/25 sm:text-[11px]">
                <ShieldCheck size={11} className="shrink-0" />
                Permissions
              </span>
              <h2
                id="permission-modal-title"
                className="mt-2 break-words text-xl font-bold tracking-tight sm:text-2xl"
              >
                {user.name}
              </h2>
              <p className="mt-0.5 text-xs font-medium text-blue-100 sm:text-sm">
                {ROLE_LABELS[user.role]}
              </p>
            </div>
            <button
              className="shrink-0 rounded-lg border border-white/20 bg-white/10 p-2 text-white transition hover:bg-white/20 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              onClick={onClose}
              aria-label="Close"
            >
              <X size={17} />
            </button>
          </div>
        </div>

        {/* Body — permission cards */}
        <div className="space-y-2.5 bg-slate-50 p-4 sm:space-y-3 sm:p-6">
          <div className="mb-1 flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Assign permissions
            </p>
            <span className="inline-flex items-center rounded-full bg-blue-100 px-2.5 py-0.5 text-[10px] font-bold text-blue-700 ring-1 ring-inset ring-blue-200 sm:text-[11px]">
              {selected.length} selected
            </span>
          </div>

          {Object.values(PERMISSIONS).map((permission) => {
            const isChecked = selected.includes(permission);
            return (
              <label
                key={permission}
                className={`group flex cursor-pointer items-center gap-3 rounded-xl border p-3.5 text-sm font-semibold transition sm:p-4 ${
                  isChecked
                    ? "border-blue-400 bg-blue-50 text-blue-900 shadow-sm"
                    : "border-slate-200 bg-white text-slate-700 hover:border-blue-300 hover:bg-blue-50/40"
                }`}
              >
                <span
                  className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-md border transition ${
                    isChecked
                      ? "border-blue-600 bg-blue-600 text-white"
                      : "border-slate-300 bg-white text-transparent group-hover:border-blue-400"
                  }`}
                >
                  <Check size={13} strokeWidth={3} />
                </span>
                <input
                  type="checkbox"
                  className="sr-only"
                  checked={isChecked}
                  onChange={() => toggle(permission)}
                />
                <span className="break-words">{PERMISSION_LABELS[permission]}</span>
              </label>
            );
          })}
        </div>

        {/* Footer */}
        <div className="flex flex-col-reverse gap-2.5 border-t border-slate-200 bg-white p-4 sm:flex-row sm:justify-end sm:gap-3 sm:p-5">
          <button
            type="button"
            className="btn-secondary w-full justify-center px-4 py-2.5 text-sm font-semibold sm:w-auto"
            onClick={onClose}
          >
            Cancel
          </button>
          <button
            type="button"
            className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-5 py-2.5 text-sm font-bold text-white shadow-md shadow-blue-500/25 transition hover:bg-blue-700 hover:shadow-lg hover:shadow-blue-500/30 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600 disabled:opacity-70 sm:w-auto"
            disabled={saving}
            onClick={() => {
              setSaving(true);
              void onSubmit(selected).finally(() => setSaving(false));
            }}
          >
            {saving ? "Saving..." : "Save permissions"}
          </button>
        </div>
      </div>
    </div>
  );
};