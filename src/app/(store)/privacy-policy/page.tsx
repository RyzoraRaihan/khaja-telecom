import type { Metadata } from "next";
import { StaticPageView, staticPageMetadata } from "@/components/store/static-page";

export const revalidate = 300;
export const generateMetadata = (): Promise<Metadata> => staticPageMetadata("privacy-policy");

export default function Page() {
  return <StaticPageView slug="privacy-policy" />;
}
