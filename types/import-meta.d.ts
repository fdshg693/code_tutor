// Global type augmentation for Vite's import.meta.glob
interface ImportMeta {
  glob(pattern: string | string[], options?: { eager?: boolean, import?: string, query?: string | Record<string, string | number | boolean> }): Record<string, unknown>
}
