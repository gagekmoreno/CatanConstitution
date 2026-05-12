export function validatePassphrase(passphrase: string): string | null {
  if (passphrase.length < 3) return 'Passphrase must be at least 3 characters';
  if (passphrase.length > 100) return 'Passphrase must be under 100 characters';
  return null;
}

export function validateDisplayName(name: string): string | null {
  const trimmed = name.trim();
  if (trimmed.length < 1) return 'Name is required';
  if (trimmed.length > 30) return 'Name must be under 30 characters';
  return null;
}

export function validateRuleTitle(title: string): string | null {
  const trimmed = title.trim();
  if (trimmed.length < 1) return 'Title is required';
  if (trimmed.length > 100) return 'Title must be under 100 characters';
  return null;
}

export function validateRuleDescription(desc: string): string | null {
  const trimmed = desc.trim();
  if (trimmed.length < 1) return 'Description is required';
  if (trimmed.length > 1000) return 'Description must be under 1000 characters';
  return null;
}
