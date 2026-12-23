export interface AssistantRecommendation {
  id: string;
  title?: string;
  description?: string;
  price?: number | null;
  condition?: string | null;
  location?: string | null;
  category?: string | null;
  image?: string | null;
  quantity?: number | null;
  currency?: string | null;
}

export interface AssistantChatResponse {
  success: true;
  data: {
    message: string;
    recommendations: AssistantRecommendation[];
  };
}