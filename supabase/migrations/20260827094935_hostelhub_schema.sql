/*
# HostelHub — Core Schema

1. Purpose
   HostelHub is an AI-powered hostel complaint management system. Students register,
   log in, and submit complaints. Each complaint is analyzed (category, priority,
   duplicate detection, department assignment) and stored. Admins log in separately
   and manage all complaints: search/filter, update status, and view analytics.

2. New Tables
   - `students`: student profile linked to auth.users, plus hostel block & room.
   - `staff`: admin/staff profile linked to auth.users, plus role.
   - `complaints`: the core complaint record with AI analysis fields.
   - `complaint_history`: append-only status-change timeline per complaint.

3. Columns of note
   - `students.user_id` -> auth.users(id), unique. Holds `hostel_block`, `room_no`, `full_name`.
   - `staff.user_id` -> auth.users(id), unique. Holds `role` (default 'admin'), `full_name`.
   - `complaints.student_id` -> students(id). Holds title, description, category, priority,
     department, status, hostel_block, duplicate_of_id, similarity_score, ai_summary.
   - `complaint_history.complaint_id` -> complaints(id). Holds from_status, to_status, note, changed_by.

4. Security (RLS)
   - Enable RLS on all tables.
   - `students`: owner-scoped CRUD (student manages own profile row).
   - `staff`: owner-scoped SELECT (admin reads own profile row); inserts/updates only by owner.
   - `complaints`: students SELECT/INSERT only their own; admins SELECT all; admins UPDATE all.
     Students can never read another student's complaints. Inserts require student_id to match
     the authenticated student's own row (verified via the `students` table).
   - `complaint_history`: students SELECT only their own complaints' history; admins SELECT all;
     admins INSERT (status changes). Inserts are restricted to staff via a SECURITY DEFINER
     function `append_complaint_history` so students cannot forge history rows.

5. Helper functions
   - `is_staff()`: returns true if the authenticated user has a row in `staff`.
   - `append_complaint_history(...)`: SECURITY DEFINER, callable only by staff, inserts a
     history row and updates the complaint's status atomically.
   - `student_id_for_user(uid)`: resolves a student row id from an auth uid.

6. Important notes
   - `complaints.student_id` is NOT defaulted (it must be supplied by the edge function after
     it resolves the student's row), so the INSERT policy checks ownership via the students
     table rather than a simple `auth.uid()` equality.
   - Admins are identified by the presence of a row in `staff`, not by raw_user_meta_data.
*/

-- ---------- students ----------
CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  hostel_block text NOT NULL,
  room_no text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE students ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "students_select_own" ON students;
CREATE POLICY "students_select_own" ON students
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "students_insert_own" ON students;
CREATE POLICY "students_insert_own" ON students
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "students_update_own" ON students;
CREATE POLICY "students_update_own" ON students
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ---------- staff ----------
CREATE TABLE IF NOT EXISTS staff (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL,
  email text NOT NULL,
  role text NOT NULL DEFAULT 'admin',
  created_at timestamptz NOT NULL DEFAULT now()
);

ALTER TABLE staff ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "staff_select_own" ON staff;
CREATE POLICY "staff_select_own" ON staff
  FOR SELECT TO authenticated USING (auth.uid() = user_id);

DROP POLICY IF EXISTS "staff_insert_own" ON staff;
CREATE POLICY "staff_insert_own" ON staff
  FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

DROP POLICY IF EXISTS "staff_update_own" ON staff;
CREATE POLICY "staff_update_own" ON staff
  FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- ---------- helper: is_staff ----------
CREATE OR REPLACE FUNCTION is_staff()
RETURNS boolean
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (SELECT 1 FROM staff WHERE staff.user_id = auth.uid());
$$;

REVOKE ALL ON FUNCTION is_staff() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION is_staff() TO authenticated;

-- ---------- complaints ----------
CREATE TABLE IF NOT EXISTS complaints (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  title text NOT NULL,
  description text NOT NULL,
  category text NOT NULL,
  priority text NOT NULL,
  department text NOT NULL,
  status text NOT NULL DEFAULT 'Pending',
  hostel_block text NOT NULL,
  room_no text NOT NULL,
  duplicate_of_id uuid REFERENCES complaints(id) ON DELETE SET NULL,
  similarity_score numeric(5,2) DEFAULT 0,
  ai_summary text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS complaints_student_id_idx ON complaints(student_id);
CREATE INDEX IF NOT EXISTS complaints_category_idx ON complaints(category);
CREATE INDEX IF NOT EXISTS complaints_priority_idx ON complaints(priority);
CREATE INDEX IF NOT EXISTS complaints_status_idx ON complaints(status);
CREATE INDEX IF NOT EXISTS complaints_hostel_block_idx ON complaints(hostel_block);
CREATE INDEX IF NOT EXISTS complaints_created_at_idx ON complaints(created_at);

ALTER TABLE complaints ENABLE ROW LEVEL SECURITY;

-- Students can SELECT only their own complaints (via students table ownership).
DROP POLICY IF EXISTS "complaints_select_own_or_staff" ON complaints;
CREATE POLICY "complaints_select_own_or_staff" ON complaints
  FOR SELECT TO authenticated
  USING (
    is_staff()
    OR EXISTS (
      SELECT 1 FROM students s
      WHERE s.id = complaints.student_id AND s.user_id = auth.uid()
    )
  );

-- Students can INSERT only complaints tied to their own student row.
DROP POLICY IF EXISTS "complaints_insert_own_or_staff" ON complaints;
CREATE POLICY "complaints_insert_own_or_staff" ON complaints
  FOR INSERT TO authenticated
  WITH CHECK (
    is_staff()
    OR EXISTS (
      SELECT 1 FROM students s
      WHERE s.id = complaints.student_id AND s.user_id = auth.uid()
    )
  );

-- Only staff can UPDATE complaints (status changes etc.).
DROP POLICY IF EXISTS "complaints_update_staff" ON complaints;
CREATE POLICY "complaints_update_staff" ON complaints
  FOR UPDATE TO authenticated
  USING (is_staff())
  WITH CHECK (is_staff());

-- Only staff can DELETE complaints.
DROP POLICY IF EXISTS "complaints_delete_staff" ON complaints;
CREATE POLICY "complaints_delete_staff" ON complaints
  FOR DELETE TO authenticated
  USING (is_staff());

-- ---------- complaint_history ----------
CREATE TABLE IF NOT EXISTS complaint_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  complaint_id uuid NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
  from_status text,
  to_status text NOT NULL,
  note text,
  changed_by uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS complaint_history_complaint_id_idx ON complaint_history(complaint_id);

ALTER TABLE complaint_history ENABLE ROW LEVEL SECURITY;

-- Students can SELECT history of their own complaints; staff can SELECT all.
DROP POLICY IF EXISTS "history_select_own_or_staff" ON complaint_history;
CREATE POLICY "history_select_own_or_staff" ON complaint_history
  FOR SELECT TO authenticated
  USING (
    is_staff()
    OR EXISTS (
      SELECT 1 FROM complaints c
      JOIN students s ON s.id = c.student_id
      WHERE c.id = complaint_history.complaint_id AND s.user_id = auth.uid()
    )
  );

-- Only staff can INSERT history rows (status updates).
DROP POLICY IF EXISTS "history_insert_staff" ON complaint_history;
CREATE POLICY "history_insert_staff" ON complaint_history
  FOR INSERT TO authenticated
  WITH CHECK (is_staff());

-- ---------- helper: append_complaint_history (SECURITY DEFINER) ----------
-- Atomically updates complaint status and appends a history row. Callable only by staff.
CREATE OR REPLACE FUNCTION append_complaint_history(
  p_complaint_id uuid,
  p_to_status text,
  p_note text DEFAULT NULL
)
RETURNS complaint_history
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_old_status text;
  v_row complaint_history;
  v_staff_uid uuid := auth.uid();
BEGIN
  IF NOT is_staff() THEN
    RAISE EXCEPTION 'Only staff can update complaint status';
  END IF;

  SELECT status INTO v_old_status FROM complaints WHERE id = p_complaint_id;
  IF v_old_status IS NULL THEN
    RAISE EXCEPTION 'Complaint not found';
  END IF;

  UPDATE complaints
    SET status = p_to_status, updated_at = now()
    WHERE id = p_complaint_id;

  INSERT INTO complaint_history (complaint_id, from_status, to_status, note, changed_by)
  VALUES (p_complaint_id, v_old_status, p_to_status, p_note, v_staff_uid)
  RETURNING * INTO v_row;

  RETURN v_row;
END;
$$;

REVOKE ALL ON FUNCTION append_complaint_history(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION append_complaint_history(uuid, text, text) TO authenticated;

-- ---------- helper: student_id_for_user ----------
CREATE OR REPLACE FUNCTION student_id_for_user(uid uuid)
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT id FROM students WHERE user_id = uid;
$$;

REVOKE ALL ON FUNCTION student_id_for_user(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION student_id_for_user(uuid) TO authenticated;