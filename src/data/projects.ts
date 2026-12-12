export type Project = {
  title: string;
  summary: string;
  status: string;
  links: { label: string; href: string }[];
  thumbnail?: string;
};

export const projects: Project[] = [];
