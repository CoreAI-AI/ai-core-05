export interface WebSource {
  title: string;
  url: string;
  siteName: string;
  domain: string;
  snippet?: string;
}

export interface WebSearchResults {
  searched: boolean;
  sources: WebSource[];
}