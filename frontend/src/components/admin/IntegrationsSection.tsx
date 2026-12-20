"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckCircle2, Copy, Download, Save } from "lucide-react";
import { useStore } from "@/store/useCartStore";
import { API_BASE_URL, apiFetch } from "@/lib/api";

export type IntegrationSectionId = "tracking" | "seo" | "courier_sms" | "gateways" | "security";

interface IntegrationsState {
  tracking: {
    fb_pixel_id: string;
    fb_capi_token: string;
    fb_test_event_code: string;
    gtm_id: string;
    ga4_id: string;
    tiktok_pixel_id: string;
    clarity_id: string;
    fb_domain_verification: string;
    custom_head_script: string;
  };
  seo: {
    meta_title: string;
    meta_description: string;
    og_image_url: string;
    robots_index: boolean;
  };
  courier: {
    default_provider: string;
    steadfast: { enabled: boolean; api_key: string; secret_key: string };
    pathao: { enabled: boolean; client_id: string; client_secret: string; store_id: string };
    redx: { enabled: boolean; api_token: string };
  };
  sms: {
    enabled: boolean;
    provider: string;
    api_key: string;
    sender_id: string;
    send_on_order_placed: boolean;
    send_on_status_change: boolean;
  };
  whatsapp_widget: {
    enabled: boolean;
    phone: string;
    default_message: string;
  };
  payment_gateways: {
    sslcommerz: { enabled: boolean; sandbox: boolean; store_id: string; store_password: string };
    bkash_pg: { enabled: boolean; sandbox: boolean; app_key: string; app_secret: string; username: string; password: string };
    stripe: { enabled: boolean; publishable_key: string; secret_key: string };
  };
  security: {
    blocked_phones: string[];
    blocked_ips: string[];
    max_orders_per_phone_per_day: number;
  };
}

const DEFAULT_STATE: IntegrationsState = {
  tracking: {
    fb_pixel_id: "",
    fb_capi_token: "",
    fb_test_event_code: "",
    gtm_id: "",
    ga4_id: "",
    tiktok_pixel_id: "",
    clarity_id: "",
    fb_domain_verification: "",
    custom_head_script: "",
  },
  seo: {
    meta_title: "Ghorer Bazar | Pure & Organic Food Store Bangladesh",
    meta_description:
      "Pure, authentic & organic food products sourced directly from trusted farmers across Bangladesh.",
    og_image_url: "/images/hero-mustard-oil.jpg",
    robots_index: true,
  },
  courier: {
    default_provider: "steadfast",
    steadfast: { enabled: false, api_key: "", secret_key: "" },
    pathao: { enabled: false, client_id: "", client_secret: "", store_id: "" },
    redx: { enabled: false, api_token: "" },
  },
  sms: {
    enabled: false,
    provider: "bulksmsbd",
    api_key: "",
    sender_id: "",
    send_on_order_placed: true,
    send_on_status_change: true,
  },
  whatsapp_widget: {
    enabled: true,
    phone: "+8801700000000",
    default_message: "Assalamu Alaikum! I want to know about a product on Ghorer Bazar.",
  },
  payment_gateways: {
    sslcommerz: { enabled: false, sandbox: true, store_id: "", store_password: "" },
    bkash_pg: { enabled: false, sandbox: true, app_key: "", app_secret: "", username: "", password: "" },
    stripe: { enabled: false, publishable_key: "", secret_key: "" },
  },
  security: {
    blocked_phones: [],
    blocked_ips: [],
    max_orders_per_phone_per_day: 5,
  },
};

const SECTION_META: Record<IntegrationSectionId, { title: string; subtitle: string }> = {
  tracking: {
    title: "Pixel & Tracking",
    subtitle: "Configure Meta Pixel, Conversions API (CAPI), GTM, GA4, TikTok Pixel & Clarity",
  },
  seo: {
    title: "SEO & Product Feed",
    subtitle: "Manage default Meta Title, Meta Description, OG Image & Catalog CSV Feed",
  },
  courier_sms: {
    title: "Courier, SMS & WhatsApp",
    subtitle: "Set up Steadfast, Pathao, RedX APIs, Bulk SMS Gateway & WhatsApp Widget",
  },
  gateways: {
    title: "Payment Gateways",
    subtitle: "Configure SSLCommerz, bKash Tokenized PG & Stripe API credentials",
  },
  security: {
    title: "Fraud Block & Export",
    subtitle: "Block spam phone numbers or IPs and export Orders & Products in CSV",
  },
};

export function IntegrationsSection({ section }: { section: IntegrationSectionId }) {
  const token = useStore((s) => s.token);
  const [state, setState] = useState<IntegrationsState>(DEFAULT_STATE);
  const [blockedPhonesText, setBlockedPhonesText] = useState("");
  const [blockedIpsText, setBlockedIpsText] = useState("");
  const [saving, setSaving] = useState(false);
  const [savedToast, setSavedToast] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState("");

  const loadSettings = useCallback(() => {
    if (!token) return;
    apiFetch<{ data: Partial<IntegrationsState> }>("/admin/settings", { token })
      .then((res) => {
        const d = res.data || {};
        const merged: IntegrationsState = {
          tracking: { ...DEFAULT_STATE.tracking, ...(d.tracking || {}) },
          seo: { ...DEFAULT_STATE.seo, ...(d.seo || {}) },
          courier: {
            default_provider: d.courier?.default_provider || "steadfast",
            steadfast: { ...DEFAULT_STATE.courier.steadfast, ...(d.courier?.steadfast || {}) },
            pathao: { ...DEFAULT_STATE.courier.pathao, ...(d.courier?.pathao || {}) },
            redx: { ...DEFAULT_STATE.courier.redx, ...(d.courier?.redx || {}) },
          },
          sms: { ...DEFAULT_STATE.sms, ...(d.sms || {}) },
          whatsapp_widget: { ...DEFAULT_STATE.whatsapp_widget, ...(d.whatsapp_widget || {}) },
          payment_gateways: {
            sslcommerz: { ...DEFAULT_STATE.payment_gateways.sslcommerz, ...(d.payment_gateways?.sslcommerz || {}) },
            bkash_pg: { ...DEFAULT_STATE.payment_gateways.bkash_pg, ...(d.payment_gateways?.bkash_pg || {}) },
            stripe: { ...DEFAULT_STATE.payment_gateways.stripe, ...(d.payment_gateways?.stripe || {}) },
          },
          security: { ...DEFAULT_STATE.security, ...(d.security || {}) },
        };
        setState(merged);
        setBlockedPhonesText((merged.security.blocked_phones || []).join("\n"));
        setBlockedIpsText((merged.security.blocked_ips || []).join("\n"));
      })
      .catch(() => {});
  }, [token]);

  useEffect(() => {
    loadSettings();
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!token) return;
    setSaving(true);
    try {
      const payload: Partial<IntegrationsState> =
        section === "tracking"
          ? { tracking: state.tracking }
          : section === "seo"
            ? { seo: state.seo }
            : section === "courier_sms"
              ? { courier: state.courier, sms: state.sms, whatsapp_widget: state.whatsapp_widget }
              : section === "gateways"
                ? { payment_gateways: state.payment_gateways }
                : {
                    security: {
                      ...state.security,
                      blocked_phones: blockedPhonesText
                        .split(/\r?\n|,/)
                        .map((s) => s.replace(/\s+/g, ""))
                        .filter(Boolean),
                      blocked_ips: blockedIpsText
                        .split(/\r?\n|,/)
                        .map((s) => s.trim())
                        .filter(Boolean),
                    },
                  };

      await apiFetch("/admin/settings", {
        method: "PUT",
        token,
        body: JSON.stringify({ settings: payload }),
      });
      window.dispatchEvent(new Event("gb:settings-updated"));
      setSavedToast(true);
      setTimeout(() => setSavedToast(false), 3000);
    } finally {
      setSaving(false);
    }
  };

  const downloadCsv = async (endpoint: string, filename: string) => {
    if (!token) return;
    const res = await fetch(`${API_BASE_URL}${endpoint}`, {
      headers: { Authorization: `Bearer ${token}` },
    });
    if (!res.ok) return;
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
  };

  const copyText = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopiedUrl(text);
    setTimeout(() => setCopiedUrl(""), 2000);
  };

  const feedUrl = `${API_BASE_URL}/feed/products.csv`;
  const meta = SECTION_META[section];

  return (
    <div className="space-y-6 max-w-5xl">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-gray-900">{meta.title}</h1>
          <p className="text-xs text-gray-500 mt-0.5">{meta.subtitle}</p>
        </div>
        {savedToast && (
          <div className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-50 text-emerald-700 text-xs font-semibold border border-emerald-200">
            <CheckCircle2 className="w-4 h-4" />
            Settings saved successfully
          </div>
        )}
      </div>

      <form onSubmit={handleSave} className="space-y-6">
        {section === "tracking" && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">
            <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">
              Marketing Pixels &amp; Analytics
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Facebook (Meta) Pixel ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. 123456789012345"
                  value={state.tracking.fb_pixel_id}
                  onChange={(e) =>
                    setState({ ...state, tracking: { ...state.tracking, fb_pixel_id: e.target.value } })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Meta Test Event Code (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. TEST12345"
                  value={state.tracking.fb_test_event_code}
                  onChange={(e) =>
                    setState({ ...state, tracking: { ...state.tracking, fb_test_event_code: e.target.value } })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Meta Conversions API (CAPI) Access Token
                </label>
                <input
                  type="password"
                  placeholder="EAAG..."
                  value={state.tracking.fb_capi_token}
                  onChange={(e) =>
                    setState({ ...state, tracking: { ...state.tracking, fb_capi_token: e.target.value } })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Google Tag Manager (GTM) ID
                </label>
                <input
                  type="text"
                  placeholder="GTM-XXXXXXX"
                  value={state.tracking.gtm_id}
                  onChange={(e) =>
                    setState({ ...state, tracking: { ...state.tracking, gtm_id: e.target.value } })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Google Analytics 4 (GA4) Measurement ID
                </label>
                <input
                  type="text"
                  placeholder="G-XXXXXXXXXX"
                  value={state.tracking.ga4_id}
                  onChange={(e) =>
                    setState({ ...state, tracking: { ...state.tracking, ga4_id: e.target.value } })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">TikTok Pixel ID</label>
                <input
                  type="text"
                  placeholder="CXXXXXXXXXXXXXXX"
                  value={state.tracking.tiktok_pixel_id}
                  onChange={(e) =>
                    setState({ ...state, tracking: { ...state.tracking, tiktok_pixel_id: e.target.value } })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Microsoft Clarity Project ID
                </label>
                <input
                  type="text"
                  placeholder="e.g. abcdef1234"
                  value={state.tracking.clarity_id}
                  onChange={(e) =>
                    setState({ ...state, tracking: { ...state.tracking, clarity_id: e.target.value } })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Facebook Domain Verification Code
                </label>
                <input
                  type="text"
                  placeholder="Meta tag content value"
                  value={state.tracking.fb_domain_verification}
                  onChange={(e) =>
                    setState({
                      ...state,
                      tracking: { ...state.tracking, fb_domain_verification: e.target.value },
                    })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>
            </div>
          </div>
        )}

        {section === "seo" && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">
            <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">
              Global SEO &amp; Catalog Product Feed
            </h2>
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">Default Meta Title</label>
                <input
                  type="text"
                  value={state.seo.meta_title}
                  onChange={(e) => setState({ ...state, seo: { ...state.seo, meta_title: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Default Meta Description
                </label>
                <textarea
                  rows={3}
                  value={state.seo.meta_description}
                  onChange={(e) =>
                    setState({ ...state, seo: { ...state.seo, meta_description: e.target.value } })
                  }
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-gray-700 mb-1">
                  Social Share (OG) Image URL
                </label>
                <input
                  type="text"
                  value={state.seo.og_image_url}
                  onChange={(e) => setState({ ...state, seo: { ...state.seo, og_image_url: e.target.value } })}
                  className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={state.seo.robots_index}
                  onChange={(e) => setState({ ...state, seo: { ...state.seo, robots_index: e.target.checked } })}
                />
                Allow Search Engines (Google/Bing) to index this site
              </label>

              <div className="pt-3 border-t border-gray-100 space-y-2">
                <div className="text-xs font-bold text-gray-800">
                  Facebook Catalog &amp; Google Merchant Product Feed (CSV)
                </div>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={feedUrl}
                    className="flex-1 px-3 py-2 text-xs bg-gray-50 border border-gray-200 rounded-lg text-gray-600"
                  />
                  <button
                    type="button"
                    onClick={() => copyText(feedUrl)}
                    className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-gray-900 text-white text-xs font-semibold cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedUrl === feedUrl ? "Copied!" : "Copy Feed URL"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {section === "courier_sms" && (
          <div className="space-y-5">
            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">
                Courier API Integrations (Steadfast, Pathao, RedX)
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="border border-gray-200 rounded-lg p-3 space-y-2">
                  <label className="flex items-center justify-between text-xs font-bold text-gray-800">
                    Steadfast Courier
                    <input
                      type="checkbox"
                      checked={state.courier.steadfast.enabled}
                      onChange={(e) =>
                        setState({
                          ...state,
                          courier: {
                            ...state.courier,
                            steadfast: { ...state.courier.steadfast, enabled: e.target.checked },
                          },
                        })
                      }
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="API Key"
                    value={state.courier.steadfast.api_key}
                    onChange={(e) =>
                      setState({
                        ...state,
                        courier: {
                          ...state.courier,
                          steadfast: { ...state.courier.steadfast, api_key: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                  />
                  <input
                    type="password"
                    placeholder="Secret Key"
                    value={state.courier.steadfast.secret_key}
                    onChange={(e) =>
                      setState({
                        ...state,
                        courier: {
                          ...state.courier,
                          steadfast: { ...state.courier.steadfast, secret_key: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                  />
                </div>

                <div className="border border-gray-200 rounded-lg p-3 space-y-2">
                  <label className="flex items-center justify-between text-xs font-bold text-gray-800">
                    Pathao Courier
                    <input
                      type="checkbox"
                      checked={state.courier.pathao.enabled}
                      onChange={(e) =>
                        setState({
                          ...state,
                          courier: {
                            ...state.courier,
                            pathao: { ...state.courier.pathao, enabled: e.target.checked },
                          },
                        })
                      }
                    />
                  </label>
                  <input
                    type="text"
                    placeholder="Client ID"
                    value={state.courier.pathao.client_id}
                    onChange={(e) =>
                      setState({
                        ...state,
                        courier: {
                          ...state.courier,
                          pathao: { ...state.courier.pathao, client_id: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                  />
                  <input
                    type="password"
                    placeholder="Client Secret"
                    value={state.courier.pathao.client_secret}
                    onChange={(e) =>
                      setState({
                        ...state,
                        courier: {
                          ...state.courier,
                          pathao: { ...state.courier.pathao, client_secret: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                  />
                  <input
                    type="text"
                    placeholder="Store ID"
                    value={state.courier.pathao.store_id}
                    onChange={(e) =>
                      setState({
                        ...state,
                        courier: {
                          ...state.courier,
                          pathao: { ...state.courier.pathao, store_id: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                  />
                </div>

                <div className="border border-gray-200 rounded-lg p-3 space-y-2">
                  <label className="flex items-center justify-between text-xs font-bold text-gray-800">
                    RedX Courier
                    <input
                      type="checkbox"
                      checked={state.courier.redx.enabled}
                      onChange={(e) =>
                        setState({
                          ...state,
                          courier: {
                            ...state.courier,
                            redx: { ...state.courier.redx, enabled: e.target.checked },
                          },
                        })
                      }
                    />
                  </label>
                  <input
                    type="password"
                    placeholder="API Access Token"
                    value={state.courier.redx.api_token}
                    onChange={(e) =>
                      setState({
                        ...state,
                        courier: {
                          ...state.courier,
                          redx: { ...state.courier.redx, api_token: e.target.value },
                        },
                      })
                    }
                    className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
              <div className="flex items-center justify-between border-b border-gray-100 pb-2">
                <h2 className="text-sm font-bold text-gray-900">SMS Gateway &amp; WhatsApp Floating Widget</h2>
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700">
                  <input
                    type="checkbox"
                    checked={state.sms.enabled}
                    onChange={(e) => setState({ ...state, sms: { ...state.sms, enabled: e.target.checked } })}
                  />
                  Enable SMS Notifications
                </label>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">SMS Provider</label>
                  <select
                    value={state.sms.provider}
                    onChange={(e) => setState({ ...state, sms: { ...state.sms, provider: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  >
                    <option value="bulksmsbd">BulkSMSBD</option>
                    <option value="sslwireless">SSL Wireless</option>
                    <option value="greenweb">GreenWeb BD</option>
                    <option value="alphasms">Alpha SMS</option>
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">SMS API Key</label>
                  <input
                    type="password"
                    value={state.sms.api_key}
                    onChange={(e) => setState({ ...state, sms: { ...state.sms, api_key: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Sender ID</label>
                  <input
                    type="text"
                    value={state.sms.sender_id}
                    onChange={(e) => setState({ ...state, sms: { ...state.sms, sender_id: e.target.value } })}
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
              </div>

              <div className="pt-3 border-t border-gray-100 grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
                <label className="inline-flex items-center gap-2 text-xs font-semibold text-gray-700">
                  <input
                    type="checkbox"
                    checked={state.whatsapp_widget.enabled}
                    onChange={(e) =>
                      setState({
                        ...state,
                        whatsapp_widget: { ...state.whatsapp_widget, enabled: e.target.checked },
                      })
                    }
                  />
                  Show Floating WhatsApp Chat Button
                </label>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">WhatsApp Number</label>
                  <input
                    type="text"
                    value={state.whatsapp_widget.phone}
                    onChange={(e) =>
                      setState({
                        ...state,
                        whatsapp_widget: { ...state.whatsapp_widget, phone: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">Default Greeting</label>
                  <input
                    type="text"
                    value={state.whatsapp_widget.default_message}
                    onChange={(e) =>
                      setState({
                        ...state,
                        whatsapp_widget: { ...state.whatsapp_widget, default_message: e.target.value },
                      })
                    }
                    className="w-full px-3 py-2 text-sm border border-gray-200 rounded-lg"
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {section === "gateways" && (
          <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-5">
            <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">
              Online Payment Gateway Credentials
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="border border-gray-200 rounded-lg p-3 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-gray-800">
                  SSLCommerz
                  <input
                    type="checkbox"
                    checked={state.payment_gateways.sslcommerz.enabled}
                    onChange={(e) =>
                      setState({
                        ...state,
                        payment_gateways: {
                          ...state.payment_gateways,
                          sslcommerz: { ...state.payment_gateways.sslcommerz, enabled: e.target.checked },
                        },
                      })
                    }
                  />
                </label>
                <label className="flex items-center gap-2 text-[11px] text-gray-600">
                  <input
                    type="checkbox"
                    checked={state.payment_gateways.sslcommerz.sandbox}
                    onChange={(e) =>
                      setState({
                        ...state,
                        payment_gateways: {
                          ...state.payment_gateways,
                          sslcommerz: { ...state.payment_gateways.sslcommerz, sandbox: e.target.checked },
                        },
                      })
                    }
                  />
                  Sandbox Mode
                </label>
                <input
                  type="text"
                  placeholder="Store ID"
                  value={state.payment_gateways.sslcommerz.store_id}
                  onChange={(e) =>
                    setState({
                      ...state,
                      payment_gateways: {
                        ...state.payment_gateways,
                        sslcommerz: { ...state.payment_gateways.sslcommerz, store_id: e.target.value },
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                />
                <input
                  type="password"
                  placeholder="Store Password"
                  value={state.payment_gateways.sslcommerz.store_password}
                  onChange={(e) =>
                    setState({
                      ...state,
                      payment_gateways: {
                        ...state.payment_gateways,
                        sslcommerz: { ...state.payment_gateways.sslcommerz, store_password: e.target.value },
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                />
              </div>

              <div className="border border-gray-200 rounded-lg p-3 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-gray-800">
                  bKash Tokenized PG
                  <input
                    type="checkbox"
                    checked={state.payment_gateways.bkash_pg.enabled}
                    onChange={(e) =>
                      setState({
                        ...state,
                        payment_gateways: {
                          ...state.payment_gateways,
                          bkash_pg: { ...state.payment_gateways.bkash_pg, enabled: e.target.checked },
                        },
                      })
                    }
                  />
                </label>
                <input
                  type="text"
                  placeholder="App Key"
                  value={state.payment_gateways.bkash_pg.app_key}
                  onChange={(e) =>
                    setState({
                      ...state,
                      payment_gateways: {
                        ...state.payment_gateways,
                        bkash_pg: { ...state.payment_gateways.bkash_pg, app_key: e.target.value },
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                />
                <input
                  type="password"
                  placeholder="App Secret"
                  value={state.payment_gateways.bkash_pg.app_secret}
                  onChange={(e) =>
                    setState({
                      ...state,
                      payment_gateways: {
                        ...state.payment_gateways,
                        bkash_pg: { ...state.payment_gateways.bkash_pg, app_secret: e.target.value },
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                />
              </div>

              <div className="border border-gray-200 rounded-lg p-3 space-y-2">
                <label className="flex items-center justify-between text-xs font-bold text-gray-800">
                  Stripe
                  <input
                    type="checkbox"
                    checked={state.payment_gateways.stripe.enabled}
                    onChange={(e) =>
                      setState({
                        ...state,
                        payment_gateways: {
                          ...state.payment_gateways,
                          stripe: { ...state.payment_gateways.stripe, enabled: e.target.checked },
                        },
                      })
                    }
                  />
                </label>
                <input
                  type="text"
                  placeholder="Publishable Key (pk_...)"
                  value={state.payment_gateways.stripe.publishable_key}
                  onChange={(e) =>
                    setState({
                      ...state,
                      payment_gateways: {
                        ...state.payment_gateways,
                        stripe: { ...state.payment_gateways.stripe, publishable_key: e.target.value },
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                />
                <input
                  type="password"
                  placeholder="Secret Key (sk_...)"
                  value={state.payment_gateways.stripe.secret_key}
                  onChange={(e) =>
                    setState({
                      ...state,
                      payment_gateways: {
                        ...state.payment_gateways,
                        stripe: { ...state.payment_gateways.stripe, secret_key: e.target.value },
                      },
                    })
                  }
                  className="w-full px-2.5 py-1.5 text-xs border border-gray-200 rounded"
                />
              </div>
            </div>
          </div>
        )}

        {section === "security" && (
          <div className="space-y-5">
            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-4">
              <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">
                Fake Order Prevention &amp; Blocklist
              </h2>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Blocked Phone Numbers (one per line)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="01700000000"
                    value={blockedPhonesText}
                    onChange={(e) => setBlockedPhonesText(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg font-mono"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Blocked IP Addresses (one per line)
                  </label>
                  <textarea
                    rows={4}
                    placeholder="192.168.1.1"
                    value={blockedIpsText}
                    onChange={(e) => setBlockedIpsText(e.target.value)}
                    className="w-full px-3 py-2 text-xs border border-gray-200 rounded-lg font-mono"
                  />
                </div>
              </div>
            </div>

            <div className="bg-white border border-gray-200 rounded-xl p-5 space-y-3">
              <h2 className="text-sm font-bold text-gray-900 border-b border-gray-100 pb-2">
                Bulk CSV Data Export
              </h2>
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => downloadCsv("/admin/export/orders", "orders-export.csv")}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export All Orders (CSV)
                </button>
                <button
                  type="button"
                  onClick={() => downloadCsv("/admin/export/products", "products-export.csv")}
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-200 bg-gray-50 hover:bg-gray-100 text-xs font-semibold text-gray-800 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  Export All Products (CSV)
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#F58220] hover:bg-[#e07316] text-white text-xs font-bold shadow-sm cursor-pointer disabled:opacity-60"
          >
            <Save className="w-4 h-4" />
            {saving ? "Saving..." : `Save ${meta.title}`}
          </button>
        </div>
      </form>
    </div>
  );
}
