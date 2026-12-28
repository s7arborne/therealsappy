/** Default share image. It lives in Blob but no database row points to it, so clean-up must skip it. */
export const DEFAULT_OG_IMAGE =
  "https://ob9yjbmfuxrcmnyz.public.blob.vercel-storage.com/uploads/Drive-movie-guide-sbK7Z6UEDADAhRDIV5hECchaTUNDYi.jpeg";

/** The site's own address, without a slash at the end. */
export const siteUrl = () => (process.env.SITE_URL ?? "http://localhost:3000").replace(/\/+$/, "");
