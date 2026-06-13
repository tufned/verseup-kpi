-- AlterTable: add a public note for clients (visible to the client in their portal).
ALTER TABLE "Client" ADD COLUMN "publicNote" TEXT;

-- Data migration: move existing client links into the new public note as rich-text HTML.
UPDATE "Client" c
SET "publicNote" = sub.html
FROM (
  SELECT
    cc.id,
    string_agg(
      '<p><a href="' || link.url || '">' || link.url || '</a></p>',
      ''
      ORDER BY link.ord
    ) AS html
  FROM "Client" cc
  CROSS JOIN LATERAL (
    SELECT
      replace(replace(replace(elem.value, '&', '&amp;'), '<', '&lt;'), '>', '&gt;') AS url,
      elem.ord AS ord
    FROM jsonb_array_elements_text(cc."links") WITH ORDINALITY AS elem(value, ord)
  ) link
  WHERE jsonb_typeof(cc."links") = 'array' AND jsonb_array_length(cc."links") > 0
  GROUP BY cc.id
) sub
WHERE c.id = sub.id;

-- Clear the migrated links so they are no longer duplicated.
UPDATE "Client"
SET "links" = '[]'::jsonb
WHERE jsonb_typeof("links") = 'array' AND jsonb_array_length("links") > 0;
