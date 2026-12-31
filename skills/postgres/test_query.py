import unittest

from scripts.query import prepare_query


class QueryTests(unittest.TestCase):
    def test_utility_commands(self):
        for sql in ("SHOW server_version", "EXPLAIN SELECT 1"):
            self.assertEqual(prepare_query(sql, 10), sql)

    def test_literals(self):
        for sql in ("SELECT * FROM notes WHERE body LIKE '%;%'", "SELECT $$;$$", "SELECT 'it''s; fine'"):
            self.assertEqual(prepare_query(sql, None), sql)

    def test_rejected(self):
        for sql in ("SELECT 1; SELECT 2", "DESCRIBE notes", r"\d notes", "", "UPDATE t SET a=1"):
            with self.subTest(sql=sql), self.assertRaises(ValueError):
                prepare_query(sql, 10)

    def test_outer_limit(self):
        for sql in ("SELECT 'LIMIT 2'", "WITH t AS (SELECT 1 LIMIT 2) SELECT * FROM t"):
            self.assertEqual(prepare_query(sql, 10), sql + "\nLIMIT 10")
        self.assertEqual(prepare_query("SELECT 'é'; -- note", 10), "SELECT 'é'\nLIMIT 10")
        self.assertEqual(prepare_query("SELECT 1 -- note", 10), "SELECT 1 -- note\nLIMIT 10")
        for sql in ("SELECT 1 LIMIT 2", "SELECT 1 FETCH FIRST ROW ONLY"):
            self.assertEqual(prepare_query(sql, 10), sql)
