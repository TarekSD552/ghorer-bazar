"use client";

import { useEffect, useState } from "react";
import { CheckCircle2, Eye, EyeOff, Mail, Save, Send } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { apiFetch } from "@/lib/api";

export default function AdminOrderNotificationPage() {
  const token = useStore((s) => s.token);
  const [notifEmail, setNotifEmail] = useState("");
  const [smtpEmail, setSmtpEmail] = useState("");
  const [smtpAppPassword, setSmtpAppPassword] = useState("");
  const [showSmtpPass, setShowSmtpPass] = useState(false);
  const [savingEmail, setSavingEmail] = useState(false);
  const [testingEmail, setTestingEmail] = useState(false);
  const [emailMsg, setEmailMsg] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  useEffect(() => {
    if (!token) return;
    apiFetch<{
      data: {
        order_notification_email?: string;
        smtp_email?: string;
        smtp_app_password?: string;
      };
    }>("/admin/settings", { token })
      .then((res) => {
        if (res.data?.order_notification_email) setNotifEmail(res.data.order_notification_email);
        if (res.data?.smtp_email) setSmtpEmail(res.data.smtp_email);
        if (res.data?.smtp_app_password) setSmtpAppPassword(res.data.smtp_app_password);
      })
      .catch(() => {});
  }, [token]);

  const saveEmailSettings = async () => {
    if (!token) return;
    await apiFetch("/admin/settings", {
      method: "PUT",
      token,
      body: JSON.stringify({
        settings: {
          order_notification_email: notifEmail.trim(),
          smtp_email: smtpEmail.trim(),
          smtp_app_password: smtpAppPassword.trim(),
        },
      }),
    });
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-xl font-bold text-gray-900">Order Notification</h1>
        <p className="text-xs text-gray-500">
          নতুন অর্ডার আসলেই আপনার ইমেইলে অটোমেটিক নোটিফিকেশন পাঠানোর জন্য ফ্রি Gmail সেটআপ করুন।
        </p>
      </div>

      <form
        onSubmit={async (e) => {
          e.preventDefault();
          if (!token) return;
          setSavingEmail(true);
          setEmailMsg(null);
          try {
            await saveEmailSettings();
            setEmailMsg({ type: "ok", text: "Order email notification settings saved!" });
          } catch (err) {
            setEmailMsg({
              type: "err",
              text: err instanceof Error ? err.message : "Failed to save email settings",
            });
          } finally {
            setSavingEmail(false);
          }
        }}
        className="bg-white border border-gray-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-100 pb-3">
          <h2 className="text-sm font-bold text-gray-900 flex items-center gap-2">
            <Mail className="w-4 h-4 text-[#F58220]" />
            Email Alert Settings (Free Gmail SMTP)
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={testingEmail || !notifEmail.trim()}
              onClick={async () => {
                if (!token || !notifEmail.trim()) return;
                setTestingEmail(true);
                setEmailMsg(null);
                try {
                  await saveEmailSettings();
                  const res = await apiFetch<{ message: string }>("/admin/test-email", {
                    method: "POST",
                    token,
                    body: JSON.stringify({ email: notifEmail.trim() }),
                  });
                  setEmailMsg({ type: "ok", text: res.message || "Test email sent!" });
                } catch (err) {
                  setEmailMsg({
                    type: "err",
                    text: err instanceof Error ? err.message : "Test email failed",
                  });
                } finally {
                  setTestingEmail(false);
                }
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-gray-300 bg-gray-50 hover:bg-gray-100 text-gray-700 text-xs font-semibold cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              {testingEmail ? "Sending..." : "Send Test"}
            </button>
            <button
              type="submit"
              disabled={savingEmail}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0B2D2A] hover:bg-[#13423d] text-white text-xs font-semibold cursor-pointer disabled:opacity-60"
            >
              <Save className="w-3.5 h-3.5" />
              {savingEmail ? "Saving..." : "Save Settings"}
            </button>
          </div>
        </div>

        {emailMsg && (
          <div
            className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
              emailMsg.type === "ok"
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-red-50 border-red-200 text-red-600"
            }`}
          >
            {emailMsg.type === "ok" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            {emailMsg.text}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Receive Order Alerts Email *
            </label>
            <input
              type="email"
              value={notifEmail}
              onChange={(e) => setNotifEmail(e.target.value)}
              placeholder="yourname@gmail.com"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Sender Gmail (SMTP)
            </label>
            <input
              type="email"
              value={smtpEmail}
              onChange={(e) => setSmtpEmail(e.target.value)}
              placeholder="yourname@gmail.com"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Gmail App Password (16 chars)
            </label>
            <div className="relative">
              <input
                type={showSmtpPass ? "text" : "password"}
                value={smtpAppPassword}
                onChange={(e) => setSmtpAppPassword(e.target.value)}
                placeholder="xxxx xxxx xxxx xxxx"
                className="w-full px-3 py-2 pr-9 border border-gray-300 rounded-lg text-sm"
              />
              <button
                type="button"
                onClick={() => setShowSmtpPass((s) => !s)}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700 cursor-pointer"
              >
                {showSmtpPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>
        </div>

        <div className="text-xs text-gray-600 bg-orange-50/60 p-4 rounded-xl border border-orange-100 space-y-1">
          <p className="font-bold text-gray-800">ফ্রি Gmail App Password নেওয়ার নিয়ম:</p>
          <p>১. আপনার Google Account &rarr; Security পেজে যান এবং <strong>2-Step Verification</strong> চালু করুন।</p>
          <p>২. এরপর <strong>App passwords</strong> অপশন থেকে যেকোনো নামে একটি পাসওয়ার্ড তৈরি করুন (১৬ অক্ষরের কোড পাবেন)।</p>
          <p>৩. ওই ১৬ অক্ষরের পাসওয়ার্ড ও আপনার Gmail এখানে বসিয়ে <strong>Save Settings</strong> ও <strong>Send Test</strong> চাপুন।</p>
        </div>
      </form>
    </div>
  );
}
