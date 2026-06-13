import type { Student, StudentGroup } from "./types";

export const UNGROUPED_STUDENTS: Array<Student> = [
  { id: "1", name: "Ryan" },
  { id: "2", name: "Adrian" },
  { id: "3", name: "Katherine" }
];

export const STUDENT_GROUPS: Array<StudentGroup> = [
  {
    id: "b1",
    name: "Group B1",
    students: [
      { id: "4", name: "Jameson" },
      { id: "5", name: "Sophia" },
      { id: "6", name: "Rick" },
      { id: "7", name: "Liam" }
    ]
  },
  {
    id: "a2",
    name: "Group A2",
    students: [
      { id: "8", name: "Christopher" },
      { id: "9", name: "Jack" },
      { id: "10", name: "Jade" }
    ]
  }
];
