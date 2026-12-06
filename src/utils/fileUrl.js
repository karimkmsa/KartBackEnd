// Builds a public URL for an uploaded file.
// Returns the value untouched when it is already a full URL or empty.
const fileUrl = (folder, filename) => {
  if (!filename) return filename
  if (/^https?:\/\//i.test(filename)) return filename
  const base = (process.env.BASE_URL || '').replace(/\/?$/, '/')
  return `${base}${folder}/${filename}`
}

export default fileUrl
