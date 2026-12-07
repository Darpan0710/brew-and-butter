import React, { useEffect, useState } from 'react';
import { api, formatINR } from '../../lib/api';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { useStore } from '../../context/StoreContext';
import { useToast } from '../../context/ToastContext';
import type { StoreSettings } from '../../types';
import {
  AnimatedPlusIcon,
  AnimatedSaveIcon,
  AnimatedTrashIcon,
} from '../../components/AnimatedIcons';

export function AdminSettingsPage() {
  const { showToast } = useToast();
  const { refreshStore } = useStore();
  const { admin, setAdmin } = useAdminAuth();

  const [settings, setSettings] = useState<StoreSettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // New delivery area draft
  const [newAreaName, setNewAreaName] = useState('');
  const [newAreaFee, setNewAreaFee] = useState(50);

  // Admin account form
  const [accountName, setAccountName] = useState(admin?.name || 'Café Manager');
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [savingAccount, setSavingAccount] = useState(false);

  useEffect(() => {
    api
      .getAdminSettings()
      .then((res) => setSettings(res.settings))
      .catch((err) => showToast(err instanceof Error ? err.message : 'Unable to load settings.', 'error'))
      .finally(() => setLoading(false));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    try {
      const res = await api.updateAdminSettings(settings);
      setSettings(res.settings);
      await refreshStore();
      showToast('Store settings saved and applied to customer website.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Failed to save settings.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingAccount(true);
    try {
      const res = await api.updateAdminAccount({
        name: accountName,
        currentPassword: newPassword ? currentPassword : undefined,
        newPassword: newPassword || undefined,
      });
      setAdmin(res.admin);
      setCurrentPassword('');
      setNewPassword('');
      showToast('Admin account settings updated.');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Unable to update admin account.', 'error');
    } finally {
      setSavingAccount(false);
    }
  };

  if (loading || !settings) {
    return <div className="h-72 bg-[#EBE4D8] animate-pulse" />;
  }

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-serif text-3xl font-medium text-[#26201B]">Settings</h1>
        <p className="text-xs text-[#6E6359] mt-1">
          Configure café details, pickup &amp; delivery fulfilment, delivery zones, payment availability, and admin account credentials.
        </p>
      </div>

      <form onSubmit={handleSaveSettings} className="space-y-6">
        {/* Café Information */}
        <section className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 space-y-4">
          <h2 className="font-serif text-xl font-medium text-[#26201B]">Café Profile &amp; Hours</h2>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Café Name</label>
              <input
                type="text"
                value={settings.cafeName}
                onChange={(e) => setSettings({ ...settings, cafeName: e.target.value })}
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Contact Phone</label>
              <input
                type="text"
                value={settings.phone}
                onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm font-mono"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium mb-1">Street Address</label>
              <input
                type="text"
                value={settings.address}
                onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Weekday Hours</label>
              <input
                type="text"
                value={settings.openingHours.weekdays}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    openingHours: { ...settings.openingHours, weekdays: e.target.value },
                  })
                }
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Weekend Hours</label>
              <input
                type="text"
                value={settings.openingHours.weekends}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    openingHours: { ...settings.openingHours, weekends: e.target.value },
                  })
                }
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
              />
            </div>
          </div>
        </section>

        {/* Fulfilment: Pickup & Delivery */}
        <section className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 space-y-5">
          <h2 className="font-serif text-xl font-medium text-[#26201B]">
            Pickup, Delivery &amp; Kitchen Preparation
          </h2>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium mb-1">Preparation Time (Minutes)</label>
              <input
                type="number"
                min={5}
                max={120}
                value={settings.prepTimeMinutes}
                onChange={(e) =>
                  setSettings({ ...settings, prepTimeMinutes: Math.max(5, Number(e.target.value)) })
                }
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">GST Tax Rate (%)</label>
              <input
                type="number"
                min={0}
                max={28}
                value={settings.taxRatePercent}
                onChange={(e) =>
                  setSettings({ ...settings, taxRatePercent: Math.max(0, Number(e.target.value)) })
                }
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
            <div>
              <label className="block text-xs font-medium mb-1">Default Delivery Fee (INR)</label>
              <input
                type="number"
                min={0}
                value={settings.deliveryFeeDefault}
                onChange={(e) =>
                  setSettings({ ...settings, deliveryFeeDefault: Math.max(0, Number(e.target.value)) })
                }
                className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm font-mono tabular-nums"
              />
            </div>
          </div>

          <div className="flex flex-wrap gap-6 pt-2 text-sm">
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.pickupEnabled}
                onChange={(e) => setSettings({ ...settings, pickupEnabled: e.target.checked })}
                className="accent-[#3B2E26]"
              />
              <span>Enable Café Pickup (Default)</span>
            </label>
            <label className="inline-flex items-center gap-2.5 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.deliveryEnabled}
                onChange={(e) => setSettings({ ...settings, deliveryEnabled: e.target.checked })}
                className="accent-[#3B2E26]"
              />
              <span className="font-medium text-[#3B2E26]">
                Enable Local Delivery on Customer Checkout
              </span>
            </label>
          </div>

          {/* Delivery Areas Manager */}
          <div className="pt-4 border-t border-[#26201B]/10 space-y-3">
            <p className="text-xs font-semibold uppercase tracking-wider text-[#6E6359]">
              Configured Delivery Areas &amp; Charges
            </p>
            <div className="flex flex-col sm:flex-row gap-2 max-w-lg">
              <input
                type="text"
                value={newAreaName}
                onChange={(e) => setNewAreaName(e.target.value)}
                placeholder="Neighbourhood name (e.g. Navrangpura)"
                className="flex-1 bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-xs"
              />
              <input
                type="number"
                min={0}
                value={newAreaFee}
                onChange={(e) => setNewAreaFee(Number(e.target.value))}
                className="w-24 bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-xs font-mono"
              />
              <button
                type="button"
                onClick={() => {
                  const name = newAreaName.trim();
                  if (!name) return;
                  setSettings({
                    ...settings,
                    deliveryAreas: [...settings.deliveryAreas, { name, fee: Math.max(0, newAreaFee) }],
                  });
                  setNewAreaName('');
                }}
                className="bg-[#26201B] text-[#F5F0E8] px-3 py-2 text-xs inline-flex items-center justify-center gap-1"
              >
                <AnimatedPlusIcon className="w-3.5 h-3.5" /> Add Area
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
              {settings.deliveryAreas.map((a) => (
                <div
                  key={a.name}
                  className="flex items-center justify-between bg-[#F5F0E8] border border-[#26201B]/12 px-3.5 py-2 text-xs"
                >
                  <span>
                    {a.name} · <strong className="font-mono text-[#3B2E26]">{formatINR(a.fee)}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setSettings({
                        ...settings,
                        deliveryAreas: settings.deliveryAreas.filter((x) => x.name !== a.name),
                      })
                    }
                    className="text-[#6E6359] hover:text-[#8C3B32]"
                  >
                    <AnimatedTrashIcon className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Payment Method Availability */}
        <section className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 space-y-4">
          <h2 className="font-serif text-xl font-medium text-[#26201B]">Payment Method Availability</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
            <label className="flex items-center gap-2.5 p-3 bg-[#F5F0E8] border border-[#26201B]/10 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.paymentMethods.onlineDemo}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    paymentMethods: { ...settings.paymentMethods, onlineDemo: e.target.checked },
                  })
                }
                className="accent-[#3B2E26]"
              />
              <span>Online Payment (Demo Simulation Only)</span>
            </label>
            <label className="flex items-center gap-2.5 p-3 bg-[#F5F0E8] border border-[#26201B]/10 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.paymentMethods.cashPickup}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    paymentMethods: { ...settings.paymentMethods, cashPickup: e.target.checked },
                  })
                }
                className="accent-[#3B2E26]"
              />
              <span>Cash at Pickup</span>
            </label>
            <label className="flex items-center gap-2.5 p-3 bg-[#F5F0E8] border border-[#26201B]/10 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.paymentMethods.upiCafe}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    paymentMethods: { ...settings.paymentMethods, upiCafe: e.target.checked },
                  })
                }
                className="accent-[#3B2E26]"
              />
              <span>UPI at Café Counter</span>
            </label>
            <label className="flex items-center gap-2.5 p-3 bg-[#F5F0E8] border border-[#26201B]/10 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.paymentMethods.cashDelivery}
                onChange={(e) =>
                  setSettings({
                    ...settings,
                    paymentMethods: { ...settings.paymentMethods, cashDelivery: e.target.checked },
                  })
                }
                className="accent-[#3B2E26]"
              />
              <span>Cash on Delivery (Requires Delivery Enabled)</span>
            </label>
          </div>

          <div className="pt-3 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 bg-[#3B2E26] text-[#F5F0E8] hover:bg-[#26201B] px-6 py-2.5 text-sm font-medium"
            >
              <AnimatedSaveIcon className="w-4 h-4" />
              {saving ? 'Saving Settings...' : 'Save Café Settings'}
            </button>
          </div>
        </section>
      </form>

      {/* Admin Account Settings */}
      <form
        onSubmit={handleSaveAccount}
        className="bg-[#FAF7F2] border border-[#26201B]/12 p-6 space-y-4"
      >
        <h2 className="font-serif text-xl font-medium text-[#26201B]">Admin Account Settings</h2>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-medium mb-1">Display Name</label>
            <input
              type="text"
              required
              value={accountName}
              onChange={(e) => setAccountName(e.target.value)}
              className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">Current Password (for change)</label>
            <input
              type="password"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              placeholder="Leave blank to keep current"
              className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-medium mb-1">New Password (8+ chars)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Optional new password"
              className="w-full bg-[#F5F0E8] border border-[#26201B]/20 px-3 py-2 text-sm"
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="submit"
            disabled={savingAccount}
            className="border border-[#26201B]/25 px-5 py-2 text-xs font-medium hover:bg-[#EBE4D8]"
          >
            {savingAccount ? 'Updating...' : 'Update Admin Account'}
          </button>
        </div>
      </form>
    </div>
  );
}
