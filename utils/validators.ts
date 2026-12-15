export interface LinkValidationResult {
  isValid: boolean;
  error?: string;
  normalizedUrl?: string;
}

export function validateProofLink(rawUrl: string): LinkValidationResult {
  const trimmed = rawUrl.trim();

  if (!trimmed) {
    return {
      isValid: false,
      error: 'Proof link is required before marking this step completed.',
    };
  }

  if (!/^https?:\/\//i.test(trimmed)) {
    return {
      isValid: false,
      error: 'Link must start with https:// or http://',
    };
  }

  try {
    const parsed = new URL(trimmed);
    const hostParts = parsed.hostname.split('.');

    if (
      (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') ||
      hostParts.length < 2 ||
      hostParts[hostParts.length - 1].length < 2
    ) {
      return {
        isValid: false,
        error: 'Enter a valid full link (e.g., https://docs.google.com/...)',
      };
    }

    return {
      isValid: true,
      normalizedUrl: trimmed,
    };
  } catch {
    return {
      isValid: false,
      error: 'Invalid URL format. Paste a complete link starting with https://',
    };
  }
}