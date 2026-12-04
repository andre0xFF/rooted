# 0010: Two people complete the same task offline

Status: proposed

Answers question Q3 of the garden-model brief (brief 0003).

## Context

Tasks can be completed, skipped and snoozed offline
([ADR 0009](0009-offline-task-actions-outbox.md)). Two people (a household that
shares a garden, or an R2 team), or one person on two devices, can act on the
same task before either device syncs. Examples:

- Ana and Rui both water Bed 2 at 08:10 and 08:40, with no signal.
- Ana skips "Feed tomatoes", and Rui completes it.
- Each device then makes the next task for the plan. Without a rule there are
  two "Water Bed 2" tasks for Thursday.

The next due date depends on when the care was done (CARE-010), so the result
must not depend on which device syncs first.

## Options

**A. Last writer wins on the task.** The later sync overwrites the earlier one.
A note or photo from the first person is lost. A late "skip" can erase care
that was really done. The result depends on sync order.

**B. First writer wins; later actions are rejected.** The second person gets
"1 change couldn't be saved" for doing the right thing, and their note is lost.
The result depends on who gets signal first, not on what happened.

**C. Ask the user to resolve the conflict.** A dialog in the garden, often for
a helper with little training. The answer is nearly always "both happened".

**D. Lock or claim a task before work.** Needs a connection, so it fails the
offline requirement.

**E. Keep every action and compute the task state from them with fixed
rules.** The state is a pure function of the set of actions, so every device
and the server get the same result in any order.

## Decision

Option E.

1. **Actions are records, not overwrites.** Complete, skip, snooze and undo each
   add a `TaskAction` with its own id, the account, `occurredAt`, and an
   optional note and photo. Nothing that a person did is dropped.
2. **Resolution rules.** `resolveTask(actions)` gives the task state:
   - An action that was undone does not count. A person can undo only their
     own action.
   - If at least one "done" counts, the task is **done**. Done beats skipped,
     because care that happened is a fact. The resolution date is the earliest
     "done" `occurredAt`: that is when the care was first done.
   - Else, if at least one "skipped" counts, the task is **skipped**, with the
     earliest skip date.
   - Else the task is **open**. Its due date is the snooze date of the snooze
     with the latest `occurredAt`, or its planned due date when there is no
     snooze. A snooze on a done or skipped task changes nothing.
3. **One id per occurrence.** A recurring task's id comes from its plan and its
   sequence number: a name-based UUID (v5) of `<carePlanId>:<n>`. A plan has at most one open task.
   When task `n` closes, every device makes task `n + 1` with the same id, so
   there are no duplicates. Its due date comes from the resolution date of
   task `n` (CARE-010, CARE-012). When a device learns of an earlier "done",
   it moves the due date of `n + 1`; the id does not change.
4. **Partial completion** (TODAY-011). A "done" action lists the plantings it
   covered. A plant-only follow-up task exists for each planting of the target
   that no counted "done" covers. Its id is
   a name-based UUID (v5) of `follow-up:<taskId>:<plantingId>`. If Ana leaves the basil out and Rui
   waters all of Bed 2, the basil is covered and no follow-up task stays open.
   If both leave it out, there is one follow-up task, not two.
5. **Notes and harvests are appended.** Each has its own id. Two harvests are
   two harvests. The person can delete a wrong one.
6. **Plan changed while offline.** If the plan was paused or deleted before the
   action syncs, the action is still stored on its task and shows in history.
   No next task is made.
7. **No conflict dialog.** History shows each action with its person and time,
   for example "Watered by Ana, 08:10" and "Watered by Rui, 08:40" (HIST-001,
   TEAM-004).

## Consequences

- The task state is derived, so `resolveTask` and the next-task rule live in
  the domain core and run on the client and the server. They are tested for
  order independence (any order of the same actions gives the same state) and
  idempotency (the same action twice changes nothing): test ids SYNC-001 to
  SYNC-008 in [spec 0003](../specs/0003-garden-model.md). Because ids are
  fixed, the create-only `PUT` of ADR 0005 also stops duplicate next tasks
  on the server.
- The due date of a task can move after a sync. The Today list then shows the
  new date. This is rare and correct.
- An account sees "done" for a task that someone else completed, with that
  person's name in history. This needs no extra screen.
- Any new offline command needs its own rule in this table before it joins the
  offline allow-list.
