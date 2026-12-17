export function headerTokens(value) {
  return (value ?? "").split(/[,\s]+/).map((token) => token.trim()).filter(Boolean);
}
