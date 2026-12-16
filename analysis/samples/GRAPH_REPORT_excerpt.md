# Graph Report - corpus  (2026-12-16)

## Corpus Check
- 114 files · ~815,041 words
- Verdict: corpus is large enough that graph structure adds value.

## Summary
- 5312 nodes · 13452 edges · 184 communities (164 shown, 20 thin omitted)
- Extraction: 98% EXTRACTED · 2% INFERRED · 0% AMBIGUOUS · INFERRED: 261 edges (avg confidence: 0.86)
- Token cost: 0 input · 0 output
  graphify/llm.py → graphify/file_slice.py
- `_read_files()` --uses--> `FileSlice`  [INFERRED]
  graphify/llm.py → graphify/file_slice.py

## Import Cycles
- None detected.

## Communities (184 total, 20 thin omitted)

### Community 0 - "watch.py"
Cohesion: 0.02
Nodes (77): dedupe_nodes(), _grammar_fingerprint(), community_member_sigs(), label_still_applies(), members_by_community(), remap_communities_to_previous(), _cpp_reconciliation_paths(), refresh_terraform_paths() (+69 more)

### Community 1 - "build.py"
Cohesion: 0.03
Nodes (74): _abs_identity(), _alias_index(), _alias_lang_compatible(), _backfill_origin(), build(), build_from_json(), _resolve_endpoint(), build_merge() (+66 more)

### Community 2 - "_make_id"
Cohesion: 0.05
Nodes (12): _read_source_bytes(), extract_bash(), _parse_dart_type_params(), _atom(), _descendants(), extract_erlang(), extract_sln(), prepare_terraform() (+4 more)

### Community 3 - "extract.py"
Cohesion: 0.02
Nodes (87): _augment_cpp_string_tests(), _blank_cpp_comment_keeping_splices(), _blank_keeping_newlines(), _cpp_conditional_groups(), _cpp_conditional_tokens(), _cpp_expression_conditional_groups(), _csharp_contextual_name_offsets(), _csharp_used_as_name() (+79 more)

### Community 4 - "serve.py"
Cohesion: 0.06
Nodes (44): _complete_induced_edges(), _compute_idf(), _enclosed_by(), _find_node(), find_node_ambiguity(), _find_node_tiers(), _flatten_attr_text(), _get_trigram_index() (+36 more)

### Community 5 - "_normalize_ts_import_types"
