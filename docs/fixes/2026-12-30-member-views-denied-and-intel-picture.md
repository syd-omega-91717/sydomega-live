# Two member views refused every member; the phone menu asked for a missing picture

- Production logs, 2026-12-29 10:48: `403` on `omega_member_life_surface` and `omega_member_product_reality`, with `permission denied for table ai_memory_embeddings` and `project_members`. A catalogue query found four tables they read without a SELECT grant. Not fixed yet: it needs a grant on the production database, which waits for the owner.
- A render of the released menu: `/assets/nav/intel.webp` returned 404 on the phone drawer. It now asks for `intel.svg`.
