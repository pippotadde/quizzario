# Architecture Decision Records

Each record explains one decision: the context, what was decided, what follows from it and what else was considered.
When a decision changes, a new record replaces the old one, which is marked as superseded.
Facts that drift, such as the Cloudflare limits in 0001, are updated in place.
Each record names the code files that implement it.

"Date" is when the decision was taken. "Recorded" is when it was written down here.

| Record | Decision | Status |
| --- | --- | --- |
| [0001](0001-cloudflare-free-plan.md) | Cloudflare free plan limits and the daily brake | accepted |
| [0002](0002-crdt-progress-merge.md) | Conflict-free merge of progress (CRDT) | accepted |
| [0003](0003-personal-code-instead-of-passwords.md) | A personal code and an invite link instead of passwords | accepted |
| [0004](0004-workers-and-d1.md) | One Cloudflare Worker with D1, in TypeScript | accepted |
| [0005](0005-content-behind-login-and-private-repo.md) | Course content behind the sign-in and in a private repository | accepted |
| [0006](0006-no-ui-framework.md) | No UI framework | accepted |
| [0007](0007-mathml-at-build-time.md) | Formulas converted to MathML at build time | accepted |
| [0008](0008-two-builds-one-codebase.md) | Two builds from one codebase | accepted |

For how the parts fit together, see the [architecture overview](../architecture.md).

## Writing a new record

Copy the structure of an existing record: a title `ADR NNNN: <decision>`, then Status, Date and Recorded, then the sections
Context, Decision, Consequences, Alternatives considered and Where it lives in the code.
Use the next free number and add a row to the table above.
