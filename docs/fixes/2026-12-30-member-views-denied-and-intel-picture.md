# Two member views refused every member; the phone menu asked for a missing picture

- Production logs, 2026-12-29 10:48: `403` on `omega_member_life_surface` and `omega_member_product_reality`, with `permission denied for table ai_memory_embeddings` and `project_members`. A catalogue query found four tables they read without a SELECT grant. Fixed 2026-12-30 by `20261230102852_member_view_read_grants` (column-level SELECT only), applied after the owner approved that exact call. Checked with a rolled-back block as an approved non-owner member: each view returned 1 row.
- A render of the released menu: `/assets/nav/intel.webp` returned 404 on the phone drawer. It now asks for `intel.svg`.
