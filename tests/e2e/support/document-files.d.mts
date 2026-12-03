import type { Locator } from '@playwright/test'

export function readText(path: string): Promise<string>
export function readBytes(path: string): Promise<number[]>
export function upload(name: string, mimeType: string, data: string | number[]):
  Extract<Parameters<Locator['setInputFiles']>[0], { name: string }>
