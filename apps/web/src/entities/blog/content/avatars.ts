import { createAvatar } from "@dicebear/core";
import { notionists } from "@dicebear/collection";

export const createBlogAuthorAvatar = (seed: string) =>
  createAvatar(notionists, {
    seed,
    size: 96,
    radius: 50
  }).toDataUri();
