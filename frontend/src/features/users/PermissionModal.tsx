import { X } from "lucide-react";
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
    <div className="fixed inset-0 z-50 overflow-y-auto bg-ink/45 p-4">
      <div className="mx-auto max-w-2xl rounded-md bg-white shadow-panel">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <div>
            <h2 className="text-lg font-bold text-ink">{user.name}</h2>
            <p className="text-sm text-steel">{ROLE_LABELS[user.role]}</p>
          </div>
          <button className="btn-secondary px-2" onClick={onClose} aria-label="Close">
            <X size={17} />
          </button>
        </div>
        <div className="space-y-3 p-5">
          {Object.values(PERMISSIONS).map((permission) => (
            <label key={permission} className="flex items-center gap-3 rounded-md border border-line p-3 text-sm text-rail">
              <input
                type="checkbox"
                className="h-4 w-4 accent-cargo"
                checked={selected.includes(permission)}
                onChange={() => toggle(permission)}
              />
              {PERMISSION_LABELS[permission]}
            </label>
          ))}
        </div>
        <div className="flex justify-end gap-3 border-t border-line p-5">
          <button className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button
            className="btn-primary"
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
