import { authedRequest } from "./httpClient";

type ApiEnvelope<T> = { success: boolean; message: string; data: T; meta?: PaginationMeta };
type PaginationMeta = { page: number; limit: number; total: number; totalPages: number };

export type ContentType = "BLOG" | "VIDEO" | "WORKOUT_TIP" | "NUTRITION_TIP";

export type ContentCategory = { id: string; name: string; slug: string; createdAt: string };

export type ContentPost = {
  id: string;
  type: ContentType;
  title: string;
  slug: string;
  summary: string | null;
  body: string | null;
  videoUrl: string | null;
  coverImageUrl: string | null;
  status: "DRAFT" | "PUBLISHED" | "ARCHIVED";
  categoryId: string | null;
  category: { id: string; name: string; slug: string } | null;
  authorId: string;
  author: { id: string; fullName: string; role: string };
  viewCount: number;
  publishedAt: string | null;
  createdAt: string;
  updatedAt: string;
};

type ListParams = { categoryId?: string; search?: string; page?: number; limit?: number };

function buildQuery(params: ListParams) {
  const query = new URLSearchParams();
  if (params.categoryId) query.set("categoryId", params.categoryId);
  if (params.search) query.set("search", params.search);
  if (params.page) query.set("page", String(params.page));
  if (params.limit) query.set("limit", String(params.limit));
  return query.toString();
}

export async function getCategories(): Promise<ContentCategory[]> {
  const response = await authedRequest<ApiEnvelope<ContentCategory[]>>({ path: "/content/categories" });
  return response.data;
}

export async function getBlogs(params: ListParams = {}) {
  const query = buildQuery(params);
  const response = await authedRequest<ApiEnvelope<ContentPost[]>>({ path: `/content/blogs${query ? `?${query}` : ""}` });
  return { items: response.data, meta: response.meta };
}

export async function getVideos(params: ListParams = {}) {
  const query = buildQuery(params);
  const response = await authedRequest<ApiEnvelope<ContentPost[]>>({ path: `/content/videos${query ? `?${query}` : ""}` });
  return { items: response.data, meta: response.meta };
}

export async function getTips(params: ListParams = {}) {
  const query = buildQuery(params);
  const response = await authedRequest<ApiEnvelope<ContentPost[]>>({ path: `/content/tips${query ? `?${query}` : ""}` });
  return { items: response.data, meta: response.meta };
}

export async function getPostBySlug(slug: string): Promise<ContentPost> {
  const response = await authedRequest<ApiEnvelope<ContentPost>>({ path: `/content/posts/${slug}` });
  return response.data;
}

