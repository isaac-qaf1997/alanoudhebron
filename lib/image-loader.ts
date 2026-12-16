// next/image loader: Cloudinary resizes its own photos and our own files are already small webp,
// so the site never uses Vercel's image optimizer (the Hobby plan's monthly quota ran out and
// new images answered 402).
const TRANSFORM = /^(?:[a-z]{1,3}_[^/]+)$/ // a Cloudinary transformation segment, e.g. f_auto,q_auto:good,w_900,c_limit

export default function imageLoader({ src, width }: { src: string; width: number; quality?: number }) {
  const marker = '/image/upload/'
  if (src.startsWith('https://res.cloudinary.com/') && src.includes(marker)) {
    const [base, rest] = src.split(marker)
    const parts = rest.split('/')
    if (TRANSFORM.test(parts[0]) && !/^v\d+$/.test(parts[0])) parts.shift()
    return `${base}${marker}f_auto,q_auto:good,w_${width},c_limit/${parts.join('/')}`
  }
  return `${src}${src.includes('?') ? '&' : '?'}w=${width}`
}
