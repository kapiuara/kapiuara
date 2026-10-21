export declare const USE_CLIENT: '"use client";';
export declare const needsUseClient: (imports: readonly string[]) => boolean;
export declare const missingUseClient: (files: Record<string, string>) => string[];
