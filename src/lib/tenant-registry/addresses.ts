export function parseStudioAddresses(value: unknown): {
  addresses: string[] | null;
  error: string | null;
} {
  if (value === null) {
    return { addresses: null, error: null };
  }

  if (typeof value !== "string") {
    return { addresses: null, error: "Invalid studio addresses" };
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(value);
  } catch {
    return { addresses: null, error: "Invalid studio addresses" };
  }

  if (!Array.isArray(parsed) || !parsed.every((address) => typeof address === "string")) {
    return { addresses: null, error: "Invalid studio addresses" };
  }

  const addresses = parsed.map((address: string) => address.trim()).filter(Boolean);
  if (addresses.some((address) => address.length > 500)) {
    return {
      addresses: null,
      error: "Each studio address must be 500 characters or fewer",
    };
  }

  return { addresses, error: null };
}
