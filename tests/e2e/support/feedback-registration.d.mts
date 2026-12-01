export function browserRegistration(title: string): {
  hold(): void
  lose(): void
  reconcile(): void
  writes(): number
  close(): void
}
