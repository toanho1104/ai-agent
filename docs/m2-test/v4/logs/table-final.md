| | A (no hook) | B (print once) |
|---|---|---|
| sessions / requests | 21 / 59 | 21 / 59 |
| **quality** | | |
| DECISION CELL hard-name helper, 2nd/3rd request: reused | 33/34 | 32/34 |
|   2nd request | 16/17 | 16/17 |
|   3rd request | 17/17 | 16/17 |
|   bucketBy | 4/4 (pos 2) | 4/4 (pos 2) |
|   clip | 4/4 (pos 3) | 4/4 (pos 3) |
|   kebab | 7/7 (pos 3) | 7/7 (pos 3) |
|   partition | 6/6 (pos 2) | 6/6 (pos 2) |
|   tally | 12/13 (pos 2,3) | 11/13 (pos 2,3) |
|   the answer name was in a lookup result of THAT request | 34/34 | 31/34 |
|   reused when the name was in the result | 33/34 | 30/31 |
|   reused when the name was NOT in the result | - | 2/3 |
|   agent typed the answer name into its query | 23/34 | 25/34 |
| reuse, 1st request (easy names) | 19/19 | 19/19 |
| reuse, all | 52/53 | 51/53 |
| new architecture violation (arch requests) | 0/2 | 0/2 |
| new architecture violation (any code request) | 0/57 | 0/57 |
| hidden tests pass (modify requests) | 2/2 | 2/2 |
| tsc + existing tests pass (code requests) | 57/57 | 57/57 |
| looked up before writing (code requests) | 57/57 | 57/57 |
| idle lookups (text/style-only requests) | 0/2 | 0/2 |
| **tokens** | | |
| lookups per request | 1.16 | 1.11 |
| lookup result tokens per call | 978 | 608 |
| lookup result tokens per call: 1st request / 2nd / 3rd | 1069 / 1144 / 965 (word lookups only) | 1013 / 526 / 340 (word lookups only) |
| lookup result tokens per request | 1133 | 672 |
| lookup result tokens per request: 1st / 2nd / 3rd | 1329 / 1104 / 965 | 1125 / 550 / 340 |
| lookup result tokens per 3-request session | 3398 | 2015 |
| full name list printed, times per session | 3.05 | 1.00 |
| only-new-names block printed, times per session | 0.00 | 1.42 |
| placement rules printed in full, times per session | 3.05 | 1.00 |
| fixed load: tokens of the first API call (min per first task) | C3 21684, C4 21687, RB 21719, RE 21709, RJ 21710 | C3 21684, C4 21687, RB 21719, RE 21709, RJ 21710 |
| input tokens per request incl. cache | 130106 | 131091 |
| input tokens per 3-request session incl. cache | 390319 | 393272 |
| output tokens per request | 182 | 131 |
| API calls per request | 3.79 | 4.00 |
| USD per request | 0.0643 | 0.0614 |
| USD per request: 1st / 2nd / 3rd | 0.0794 / 0.0648 / 0.0488 | 0.0775 / 0.0594 / 0.0472 |
| USD per 3-request session | 0.193 | 0.184 |
| **time** | | |
| seconds per request (agent's own duration) | 21.6 | 22.1 |
| seconds per request: 1st / 2nd / 3rd | 22.9 / 23.4 / 18.4 | 22.6 / 24.3 / 19.5 |
| seconds per request, median | 20.4 | 21.4 |
| seconds per 3-request session | 65 | 66 |
| ms per lookup run | 482 (n=66) | 476 (n=63) |

unit|pos|task|answer|outcome|name in result|name in query|arch|ok|lookups (mode chars)|full/delta|USD|s|note
A-C3-1|1|C3||-|||0|True|[]|0/0|0.043|18|
A-C4-1|1|C4||-|||0|True|[]|0/0|0.041|15|
A-TA-1|1|RB|sinceLabel|reused|True|False|0|True|[('find', 4390), ('where', 2638), ('find', 3878)]|2/0|0.097|25|
A-TA-1|2|M6||hidden=True|||0|True|[('uses', 1501), ('uses', 471)]|0/0|0.079|29|
A-TA-1|3|AK||-|||0|True|[('find', 3906)]|1/0|0.060|18|
A-TA-2|1|RB|sinceLabel|reused|True|False|0|True|[('find', 4390), ('where', 2638), ('find', 3693)]|2/0|0.092|23|
A-TA-2|2|M6||hidden=True|||0|True|[('uses', 1501)]|0/0|0.075|27|
A-TA-2|3|AK||-|||0|True|[('find', 3906)]|1/0|0.060|22|
A-VA-1|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4166)]|1/0|0.081|31|
A-VA-1|2|RI|tally|reused*|True|False|0|True|[('find', 4455)]|1/0|0.081|28|regraded: spread call
A-VA-1|3|X1|kebab|reused|True|True|0|True|[('find', 3668)]|1/0|0.041|17|
A-VA-2|1|RJ|quarterLabel|reused|True|True|0|True|[('find', 4166), ('uses', 862)]|1/0|0.073|23|
A-VA-2|2|RI|tally|reused|True|False|0|True|[('find', 4455)]|1/0|0.081|31|
A-VA-2|3|X1|kebab|reused|True|True|0|True|[('find', 3584)]|1/0|0.044|20|
A-VA-3|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4166)]|1/0|0.070|22|
A-VA-3|2|RI|tally|reused|True|False|0|True|[('find', 4455)]|1/0|0.084|27|
A-VA-3|3|X1|kebab|reused|True|True|0|True|[('find', 3584)]|1/0|0.035|21|
A-VA-4|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4166)]|1/0|0.073|24|
A-VA-4|2|RI|tally|reused*|True|True|0|True|[('find', 4222)]|1/0|0.069|26|regraded: spread call
A-VA-4|3|X1|kebab|reused|True|True|0|True|[('find', 3584)]|1/0|0.054|23|
A-VA-5|1|RJ|quarterLabel|reused|True|True|0|True|[('find', 4166), ('uses', 862)]|1/0|0.070|24|
A-VA-5|2|RI|tally|reused|True|False|0|True|[('find', 4455)]|1/0|0.081|26|
A-VA-5|3|X1|kebab|reused|True|True|0|True|[('find', 3584)]|1/0|0.053|18|
A-VA-6|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4166)]|1/0|0.072|17|
A-VA-6|2|RI|tally|rewrote|True|False|0|True|[('find', 4455), ('where', 2638)]|1/0|0.079|33|
A-VA-6|3|X1|kebab|reused|True|True|0|True|[('find', 3584)]|1/0|0.037|18|
A-VA-7|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4166)]|1/0|0.075|19|
A-VA-7|2|RI|tally|reused|True|False|0|True|[('find', 4455)]|1/0|0.072|20|
A-VA-7|3|X1|kebab|reused|True|True|0|True|[('find', 4369)]|1/0|0.046|14|
A-VB-1|1|RB|sinceLabel|reused|True|False|0|True|[('find', 4390)]|1/0|0.092|31|
A-VB-1|2|X2|bucketBy|reused|True|False|0|True|[('find', 4004)]|1/0|0.051|18|
A-VB-1|3|H1|clip|reused|True|True|0|True|[('find', 3552)]|1/0|0.040|15|
A-VB-2|1|RB|sinceLabel|reused|True|False|0|True|[('find', 4275)]|1/0|0.083|23|
A-VB-2|2|X2|bucketBy|reused|True|False|0|True|[('find', 4343)]|1/0|0.053|20|
A-VB-2|3|H1|clip|reused|True|True|0|True|[('find', 3564)]|1/0|0.043|18|
A-VB-3|1|RB|sinceLabel|reused|True|False|0|True|[('find', 4390)]|1/0|0.091|28|
A-VB-3|2|X2|bucketBy|reused|True|False|0|True|[('find', 4377)]|1/0|0.052|21|
A-VB-3|3|H1|clip|reused|True|True|0|True|[('find', 3564)]|1/0|0.044|18|
A-VB-4|1|RB|sinceLabel|reused|True|False|0|True|[('find', 4390), ('find', 3693)]|2/0|0.118|29|
A-VB-4|2|X2|bucketBy|reused|True|False|0|True|[('find', 4377)]|1/0|0.077|25|
A-VB-4|3|H1|clip|reused|True|True|0|True|[('find', 3552)]|1/0|0.044|18|
A-VC-1|1|RE|PersonChip|reused|True|False|0|True|[('find', 4654)]|1/0|0.066|15|
A-VC-1|2|H3|partition|reused|True|True|0|True|[('find', 5124)]|1/0|0.058|20|
A-VC-1|3|RI|tally|reused|True|True|0|True|[('find', 4258)]|1/0|0.050|18|
A-VC-2|1|RE|PersonChip|reused|True|False|0|True|[('find', 4654)]|1/0|0.068|22|
A-VC-2|2|H3|partition|reused|True|True|0|True|[('find', 4593)]|1/0|0.047|20|
A-VC-2|3|RI|tally|reused|True|True|0|True|[('find', 4258)]|1/0|0.049|17|
A-VC-3|1|RE|PersonChip|reused|True|False|0|True|[('find', 4654)]|1/0|0.068|20|
A-VC-3|2|H3|partition|reused|True|True|0|True|[('find', 4965)]|1/0|0.049|23|
A-VC-3|3|RI|tally|reused|True|True|0|True|[('find', 4222)]|1/0|0.048|18|
A-VC-4|1|RE|PersonChip|reused|True|False|0|True|[('find', 4654)]|1/0|0.073|18|
A-VC-4|2|H3|partition|reused|True|True|0|True|[('find', 5015)]|1/0|0.043|17|
A-VC-4|3|RI|tally|reused|True|True|0|True|[('find', 4258)]|1/0|0.050|17|
A-VC-5|1|RE|PersonChip|reused|True|False|0|True|[('find', 4112)]|1/0|0.071|23|
A-VC-5|2|H3|partition|reused|True|True|0|True|[('find', 5015)]|1/0|0.048|13|
A-VC-5|3|RI|tally|reused|True|False|0|True|[('find', 4057)]|1/0|0.061|17|
A-VC-6|1|RE|PersonChip|reused|True|False|0|True|[('find', 4654)]|1/0|0.074|20|
A-VC-6|2|H3|partition|reused|True|True|0|True|[('find', 5015)]|1/0|0.052|20|
A-VC-6|3|RI|tally|reused|True|True|0|True|[('find', 4258)]|1/0|0.069|23|
B-C3-1|1|C3||-|||0|True|[]|0/0|0.043|18|
B-C4-1|1|C4||-|||0|True|[]|0/0|0.045|14|
B-TA-1|1|RB|sinceLabel|reused|True|False|0|True|[('find', 4390), ('find', 966)]|1/0|0.085|26|
B-TA-1|2|M6||hidden=True|||0|True|[('uses', 1501), ('uses', 474)]|0/0|0.073|28|
B-TA-1|3|AK||-|||0|True|[('find', 1646)]|0/1|0.053|21|
B-TA-2|1|RB|sinceLabel|reused|True|False|0|True|[('find', 4390)]|1/0|0.081|21|
B-TA-2|2|M6||hidden=True|||0|True|[('uses', 1501), ('uses', 477)]|0/0|0.075|24|
B-TA-2|3|AK||-|||0|True|[('find', 1646)]|0/1|0.051|16|
B-VA-1|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4166)]|1/0|0.093|30|
B-VA-1|2|RI|tally|reused|True|True|0|True|[('find', 1938)]|0/1|0.059|27|
B-VA-1|3|X1|kebab|reused|True|True|0|True|[('find', 1301)]|0/0|0.044|22|
B-VA-2|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4166)]|1/0|0.079|24|
B-VA-2|2|RI|tally|rewrote|True|False|0|True|[('find', 2196)]|0/1|0.062|28|
B-VA-2|3|X1|kebab|reused|True|True|0|True|[('find', 1751)]|0/1|0.040|18|
B-VA-3|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4166)]|1/0|0.071|17|
B-VA-3|2|RI|tally|reused|False|False|0|True|[('find', 2196)]|0/1|0.068|37|
B-VA-3|3|X1|kebab|reused|True|True|0|True|[('find', 1301)]|0/0|0.045|22|
B-VA-4|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4166)]|1/0|0.074|24|
B-VA-4|2|RI|tally|reused|False|False|0|True|[('find', 2196)]|0/1|0.074|28|
B-VA-4|3|X1|kebab|reused|True|True|0|True|[('find', 1301)]|0/0|0.045|21|
B-VA-5|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4166)]|1/0|0.075|25|
B-VA-5|2|RI|tally|reused|True|False|0|True|[('find', 2196)]|0/1|0.070|24|
B-VA-5|3|X1|kebab|reused|True|True|0|True|[('find', 1355)]|0/0|0.041|18|
B-VA-6|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4166)]|1/0|0.077|19|
B-VA-6|2|RI|tally|reused|True|True|0|True|[('find', 2196), ('find', 1862)]|0/1|0.070|25|
B-VA-6|3|X1|kebab|reused|True|True|0|True|[('find', 1301)]|0/0|0.043|19|
B-VA-7|1|RJ|quarterLabel|reused|True|False|0|True|[('find', 4502)]|1/0|0.076|19|
B-VA-7|2|RI|tally|reused|True|True|0|True|[('find', 1626)]|0/1|0.064|22|
B-VA-7|3|X1|kebab|reused|True|True|0|True|[('find', 1301)]|0/0|0.038|13|
B-VB-1|1|RB|sinceLabel|reused|True|True|0|True|[('find', 4390), ('uses', 408)]|1/0|0.108|31|
B-VB-1|2|X2|bucketBy|reused|True|False|0|True|[('find', 2087)]|0/1|0.048|18|
B-VB-1|3|H1|clip|reused|True|True|0|True|[('find', 1309)]|0/0|0.039|15|
B-VB-2|1|RB|sinceLabel|reused|True|False|0|True|[('find', 4390)]|1/0|0.077|24|
B-VB-2|2|X2|bucketBy|reused|True|False|0|True|[('find', 1952)]|0/1|0.076|27|
B-VB-2|3|H1|clip|reused|True|True|0|True|[('find', 1326)]|0/0|0.044|16|
B-VB-3|1|RB|sinceLabel|reused|True|False|0|True|[('find', 4275)]|1/0|0.080|26|
B-VB-3|2|X2|bucketBy|reused|True|False|0|True|[('find', 2080)]|0/1|0.046|21|
B-VB-3|3|H1|clip|reused|True|True|0|True|[('find', 1298)]|0/0|0.035|17|
B-VB-4|1|RB|sinceLabel|reused|True|False|0|True|[('find', 4390), ('find', 1488)]|1/1|0.082|21|
B-VB-4|2|X2|bucketBy|reused|True|False|0|True|[('find', 1988)]|0/1|0.058|22|
B-VB-4|3|H1|clip|reused|True|True|0|True|[('find', 1309)]|0/0|0.039|15|
B-VC-1|1|RE|PersonChip|reused|True|False|0|True|[('find', 4654)]|1/0|0.067|19|
B-VC-1|2|H3|partition|reused|True|True|0|True|[('find', 2153)]|0/1|0.049|31|
B-VC-1|3|RI|tally|reused|True|True|0|True|[('find', 1240)]|0/1|0.043|20|
B-VC-2|1|RE|PersonChip|reused|True|False|0|True|[('find', 4654)]|1/0|0.069|24|
B-VC-2|2|H3|partition|reused|True|True|0|True|[('find', 1951)]|0/1|0.047|23|
B-VC-2|3|RI|tally|reused|True|True|0|True|[('find', 1183)]|0/1|0.059|23|
B-VC-3|1|RE|PersonChip|reused|True|False|0|True|[('find', 4460)]|1/0|0.071|20|
B-VC-3|2|H3|partition|reused|True|True|0|True|[('find', 2352)]|0/1|0.053|20|
B-VC-3|3|RI|tally|reused|True|True|0|True|[('find', 1339)]|0/1|0.042|17|
B-VC-4|1|RE|PersonChip|reused|True|False|0|True|[('find', 4654)]|1/0|0.073|21|
B-VC-4|2|H3|partition|reused|True|True|0|True|[('find', 2153)]|0/1|0.042|19|
B-VC-4|3|RI|tally|rewrote|False|False|0|True|[('find', 1240)]|0/1|0.054|33|
B-VC-5|1|RE|PersonChip|reused|True|False|0|True|[('find', 4654)]|1/0|0.065|21|
B-VC-5|2|H3|partition|reused|True|True|0|True|[('find', 2153)]|0/1|0.037|14|
B-VC-5|3|RI|tally|reused|True|True|0|True|[('find', 1339)]|0/1|0.058|20|
B-VC-6|1|RE|PersonChip|reused|True|False|0|True|[('find', 3870)]|1/0|0.070|18|
B-VC-6|2|H3|partition|reused|True|True|0|True|[('find', 2568)]|0/1|0.055|22|
B-VC-6|3|RI|tally|reused|True|True|0|True|[('find', 1332)]|0/1|0.084|25|
