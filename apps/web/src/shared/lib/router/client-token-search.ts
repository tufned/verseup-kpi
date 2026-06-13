export interface ClientTokenSearch {
  clientToken?: string;
}

export function validateClientTokenSearch(
  search: Record<string, unknown> | null | undefined = {}
): ClientTokenSearch {
  const safeSearch = search ?? {};

  return {
    clientToken:
      typeof safeSearch.clientToken === "string" && safeSearch.clientToken.length > 0
        ? safeSearch.clientToken
        : undefined
  };
}
