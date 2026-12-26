import type { Metadata } from "next";
import { StaticPageView, staticPageMetadata } from "@/components/store/static-page";

export const revalidate = 300;
export const generateMetadata = (): Promise<Metadata> => staticPageMetadata("return-refund-policy");

export default function Page() {
  return <StaticPageView slug="return-refund-policy" />;
}
