import { Header } from "@/components/storefront/Header";
import { Footer } from "@/components/storefront/Footer";
import { CartDrawer } from "@/components/storefront/CartDrawer";
import { FloatingCartTab } from "@/components/storefront/FloatingCartTab";
import { MobileBottomNav } from "@/components/storefront/MobileBottomNav";
import { ScrollToTopButton } from "@/components/storefront/ScrollToTopButton";
import { CartFeedbackOverlay } from "@/components/storefront/CartFeedbackOverlay";
import { TrackingScripts, type TrackingConfig } from "@/components/storefront/TrackingScripts";
import { WhatsAppFloatingButton, type WhatsAppWidgetConfig } from "@/components/storefront/WhatsAppFloatingButton";
import { API_BASE_URL } from "@/lib/api";

interface NavMenuItem {
  id: number;
  label: string;
  href: string;
  slug: string;
  sort_order: number;
  is_active: boolean;
  has_dropdown: boolean;
}

async function getStoreSettings(): Promise<{
  navMenus: NavMenuItem[];
  logoUrl?: string;
  siteName?: string;
  tracking?: TrackingConfig;
  whatsappWidget?: WhatsAppWidgetConfig;
}> {
  try {
    const res = await fetch(`${API_BASE_URL}/settings`, {
      cache: "no-store",
    });
    if (!res.ok) return { navMenus: [] };
    const json = await res.json();
    return {
      navMenus: (json.data?.nav_menus ?? []).filter((m: NavMenuItem) => m.is_active),
      logoUrl: json.data?.logo_url,
      siteName: json.data?.site_name,
      tracking: json.data?.tracking,
      whatsappWidget: json.data?.whatsapp_widget,
    };
  } catch {
    return { navMenus: [] };
  }
}

export default async function StorefrontLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const { navMenus, logoUrl, siteName, tracking, whatsappWidget } = await getStoreSettings();

  return (
    <div className="min-h-screen flex flex-col bg-white pb-14 md:pb-0 overflow-x-hidden">
      <TrackingScripts tracking={tracking} />
      <Header navMenus={navMenus} logoUrl={logoUrl} siteName={siteName} />
      <main className="flex-1">{children}</main>
      <Footer />
      <WhatsAppFloatingButton config={whatsappWidget} />
      <FloatingCartTab />
      <ScrollToTopButton />
      <CartFeedbackOverlay />
      <CartDrawer />
      <MobileBottomNav />
    </div>
  );
}
