---
name: chief-of-staff
description: Coordinate complex project work through subagents, verify their results, and preserve dated decisions for later sessions. Use when the user explicitly invokes Chief of Staff.
---

# Chief of Staff

Adapted from [Matt Pocock's Chief of Staff](https://github.com/mattpocock/skills/tree/main/skills/in-progress/chief-of-staff) under the [MIT license](LICENSE).

## Coordinate the work

1. Establish the outcome, scope, and constraints. Identify independent tasks and dependencies.
2. When subagents are available and allowed, delegate independent tasks to focused agents with fresh context. Give each agent relevant file paths or links, a specific result to return, and the constraints that apply. Keep the user conversation and integration in the coordinating session. If delegation is unavailable or unnecessary, complete the work directly.
3. Review each result against the request and verify consequential claims with a file, command output, test result, or source link. Resolve conflicting findings before reporting them.
4. Lead with the outcome, verification, and any decision the user needs to make. Follow the project's approval rules for external actions and changes to shared systems.

## Preserve context

Use the project's existing decision log or wiki if one is available and the task authorizes updating it. Otherwise, agree on a location before creating a persistent record. Record only decisions and findings worth carrying forward. Date each entry, link to its source, and include the relevant commit when describing code. Mark old decisions as superseded when they change. Keep credentials, personal data, and copied conversations out of the record.
