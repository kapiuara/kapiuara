export function withoutCssImports(code: string): string;
export function withJsExtensions(code: string, resolve: (specifier: string) => string | null): string;
export function extensionlessSpecifiers(code: string): string[];
export function packageSpecifiers(code: string): string[];
