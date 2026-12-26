import type { Metadata } from "next";
import { StaticPageView, staticPageMetadata } from "@/components/store/static-page";

export const revalidate = 300;
export const generateMetadata = (): Promise<Metadata> => staticPageMetadata("terms-and-conditions");

export default function Page() {
  return <StaticPageView slug="terms-and-conditions" />;
}
