import { expect, expectTypeOf, it } from "vitest";
import { createClient, type QueryData } from "@supabase/supabase-js";
import type { Database } from "./database.generated";
import type { CustomProblem, DateKey } from "./workspace";
import type { MarkdownNote } from "./notes";

it("generated schema is compatible with the installed Supabase client and existing domain scalar types", () => {
  // Builds a typed query only: never awaited/executed, no database/network access.
  const client = createClient<Database>(
    "http://127.0.0.1:54321",
    "sb_publishable_type_contract_test_only",
    { auth: { persistSession: false, autoRefreshToken: false } },
  );
  const query = client.from("custom_problems").select("id,title,difficulty");
  expect(typeof query.then).toBe("function");
  expectTypeOf<QueryData<typeof query>>().toEqualTypeOf<
    { id: string; title: string; difficulty: string }[]
  >();
  type Tables = Database["public"]["Tables"];
  expectTypeOf<Tables["custom_problems"]["Row"]["id"]>().toEqualTypeOf<
    CustomProblem["id"]
  >();
  expectTypeOf<
    Tables["study_events"]["Row"]["date"]
  >().toEqualTypeOf<DateKey>();
  expectTypeOf<Tables["markdown_notes"]["Row"]["markdown"]>().toEqualTypeOf<
    MarkdownNote["markdown"]
  >();
  expectTypeOf<
    Tables["markdown_notes"]["Row"]["original_filename"]
  >().toEqualTypeOf<MarkdownNote["originalFilename"]>();
  expectTypeOf<
    Tables["problem_preferences"]["Insert"]["curated_problem_id"]
  >().toEqualTypeOf<undefined>();
  expectTypeOf<
    Tables["problem_preferences"]["Insert"]["custom_problem_id"]
  >().toEqualTypeOf<undefined>();
});
