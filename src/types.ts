export interface TreeNode {
  id: string;
  parentId: string | null;
  role: "user" | "model";
  title?: string;
  content: string;
  status: "open" | "solved";
  createdAt: number;
}

export interface ChatResponse {
  summary: string;
  branches: {
    title: string;
    content: string;
  }[];
}
