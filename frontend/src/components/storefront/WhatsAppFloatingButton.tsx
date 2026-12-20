"use client";

import { MessageCircle } from "lucide-react";

export interface WhatsAppWidgetConfig {
  enabled?: boolean;
  phone?: string;
  default_message?: string;
}

export function WhatsAppFloatingButton({ config }: { config?: WhatsAppWidgetConfig }) {
  if (!config?.enabled || !config?.phone) return null;

  const digits = config.phone.replace(/[^0-9]/g, "");
  if (!digits) return null;

  const text = encodeURIComponent(config.default_message || "Hello! I have a question.");
  const href = `https://wa.me/${digits}?text=${text}`;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat on WhatsApp"
      className="fixed bottom-16 md:bottom-6 left-4 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5a] text-white shadow-lg transition-transform hover:scale-105 text-xs font-bold"
    >
      <MessageCircle className="w-4 h-4 fill-current" />
      <span className="hidden sm:inline">WhatsApp</span>
    </a>
  );
}
