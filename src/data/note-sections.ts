export const noteSections = [
  {
    id: "course",
    title: "Course Notes",
    description: "Notes from coursework and foundational study.",
  },
  {
    id: "algorithm",
    title: "Algorithm Notes",
    description: "Core algorithms, models, and implementation ideas.",
  },
  {
    id: "paper",
    title: "Paper Notes",
    description: "Reading notes on video generation and inference.",
  },
  {
    id: "fragment",
    title: "Fragments",
    description: "Short observations and unfinished thoughts.",
  },
] as const;

export const noteSectionPath = (id: (typeof noteSections)[number]["id"]) => `/notes/sections/${id}/`;
