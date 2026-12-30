-- omega_member_life_surface and omega_member_product_reality are security_invoker views.
-- They read columns of four tables that authenticated had no SELECT on, so every member got 42501 (403).
-- Only those columns are granted. Row security is on for all four and is unchanged.
GRANT SELECT (user_id, status) ON public.ai_memory_embeddings TO authenticated;
GRANT SELECT (profile_id, project_id) ON public.project_members TO authenticated;
GRANT SELECT (id, owner_id) ON public.knowledge_spaces TO authenticated;
GRANT SELECT (buyer_id, seller_id) ON public.marketplace_orders TO authenticated;
