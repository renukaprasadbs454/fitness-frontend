import type { MetadataRoute } from "next";
import { siteUrl } from "@/lib/site";

export default function sitemap(): MetadataRoute.Sitemap {
  return ["", "/services", "/pricing", "/about", "/contact", "/privacy", "/terms", "/refunds", "/delete-account"].map((path) => ({ url: siteUrl + path }));
}
