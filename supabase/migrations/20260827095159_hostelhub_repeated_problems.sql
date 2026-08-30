/*
# HostelHub — Most Repeated Problems function

1. Purpose
   Provides real PostgreSQL aggregation for the admin "Most Repeated Problems" section.
   Groups complaints by category and counts occurrences, returning the top categories
   with their counts and the most common priority within each category.

2. New functions
   - `most_repeated_problems()`: SECURITY DEFINER, callable by staff only. Returns
     rows of (category, count, top_priority) ordered by count descending, limited to 10.

3. Security
   - Checks is_staff() at runtime; raises exception if caller is not staff.
*/

CREATE OR REPLACE FUNCTION most_repeated_problems()
RETURNS TABLE (
  category text,
  complaint_count bigint,
  top_priority text
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF NOT is_staff() THEN
    RAISE EXCEPTION 'Only staff can view repeated problems';
  END IF;

  RETURN QUERY
  SELECT
    c.category,
    COUNT(*)::bigint AS complaint_count,
    (MODE() WITHIN GROUP (ORDER BY c.priority))::text AS top_priority
  FROM complaints c
  GROUP BY c.category
  ORDER BY complaint_count DESC
  LIMIT 10;
END;
$$;

REVOKE ALL ON FUNCTION most_repeated_problems() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION most_repeated_problems() TO authenticated;