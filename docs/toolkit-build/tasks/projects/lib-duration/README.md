# tiny-duration

Parse and format durations (`1h 30m`, `PT1H30M`). No dependencies.

```ts
import { parse, format } from 'tiny-duration';
format(parse('90m')) // '1h 30m'
```
