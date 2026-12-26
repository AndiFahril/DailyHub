export async function photo(file: FormDataEntryValue | null, old: string) {
  if (!(file instanceof File) || !file.size) return old
  if (file.size > 5_000_000 || !['image/png', 'image/jpeg', 'image/webp'].includes(file.type))
    throw Error('Pilih file foto PNG, JPEG atau WebP hingga 5 MB.')
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(Error('Foto tidak terbaca'))
    reader.readAsDataURL(file)
  })
}
