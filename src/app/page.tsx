import { cookies } from "next/headers";
import ReserveWidget from "@/components/ReserveWidget";
import Contact from "@/components/site/Contact";
import Dock from "@/components/site/Dock";
import Footer from "@/components/site/Footer";
import Gate from "@/components/site/Gate";
import Hero from "@/components/site/Hero";
import Hunger from "@/components/site/Hunger";
import MenuSection from "@/components/site/MenuSection";
import Stage from "@/components/site/Stage";
import Story from "@/components/site/Story";
import Where from "@/components/site/Where";
import { GATE_COOKIE, gateCookieOk, loadSite } from "@/lib/siteServer";
import { PREVIEW } from "@/lib/supabaseConfig";

export default async function Home() {
  if (!PREVIEW) {
    const [site, jar] = await Promise.all([loadSite(), cookies()]);
    if (site.gate && !gateCookieOk(jar.get(GATE_COOKIE)?.value)) return <Gate />;
  }
  return (
    <Stage>
      <Dock />
      <main>
        <Hero />
        <Story />
        <Hunger />
        <MenuSection />
        <ReserveWidget />
        <Where />
        <Contact />
      </main>
      <Footer />
    </Stage>
  );
}
