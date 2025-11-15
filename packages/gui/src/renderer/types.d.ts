interface RiprAPI {
  download: {
    add: (options: any) => Promise<{ success: boolean; id?: string; error?: string }>;
    cancel: (id: string) => Promise<{ success: boolean; error?: string }>;
    getAll: () => Promise<any[]>;
    getStats: () => Promise<any>;
    clearCompleted: () => Promise<{ success: boolean }>;
  };
  media: {
    extract: (options: any) => Promise<{ success: boolean; mediaItems?: any[]; error?: string }>;
  };
  on: (channel: string, callback: (...args: any[]) => void) => (() => void) | undefined;
}

declare global {
  interface Window {
    ripr: RiprAPI;
  }
}

export {};
