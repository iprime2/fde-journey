"use client";

// "Add topic" on /log (design spec 13.5): the button opens a short form card in its place (topic,
// first learned, linked item), as "Add application" does. The button goes once focus is in the form
// (on "Topic") and comes back when the form closes, with focus on it. Confidence and notes are on
// the topic's page. Fields are checked here first with the server's rules and words
// (lib/log-form.ts): format on blur when a field isn't empty, "required" only on save.
//
// Results go in the status line under the button (role="status", in the DOM from the first render)
// with "Add details", or the form's error line (role="alert"). A duplicate name says so under Topic
// with "Open it". After a save the page refreshes from the server (the action revalidates), so the
// new row appears in its place.
import Link from "next/link";
import { useEffect, useEffectEvent, useId, useRef, useState } from "react";
import { createTopic } from "@/app/actions/log";
import type { LogTopicRow } from "@/lib/log";
import { ADD_TOPIC_FIELDS, type AddTopicField, type AddTopicValues, type Problems, addTopicInput, addTopicProblems, emptyAddTopic, firstProblem, isFieldOf } from "@/lib/log-form";
import { LOG_COPY, addedTopicText, fixProblemsLine } from "@/lib/log-view";
import type { MarkableItem } from "@/lib/marks";
import { CARD_STYLES, CardHead } from "../Card";
import { cn } from "../cn";
import { PlusIcon } from "../icons";
import { callAction } from "../notices";
import { sameFields, useHoldRefresh } from "../refreshHold";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, buttonStyles } from "../ui";
import { ItemPicker } from "./ItemPicker";
import { LogField, TEXT_LINK } from "./parts";

interface Added {
  topic: Pick<LogTopicRow, "id" | "name" | "nextRevision">;
  today: string;
}

export function AddTopic({ atLimit, today, items }: { atLimit: boolean; today: string; items: readonly MarkableItem[] }) {
  const limitId = useId();
  const [open, setOpen] = useState(false);
  const [buttonShown, setButtonShown] = useState(true);
  const [added, setAdded] = useState<Added | null>(null);
  const addButton = useRef<HTMLButtonElement>(null);
  const focusButton = useRef(false);
  useEffect(() => {
    if (!focusButton.current || !buttonShown) return;
    focusButton.current = false;
    addButton.current?.focus();
  });

  function close(result: Added | null) {
    setOpen(false);
    setButtonShown(true);
    if (result) setAdded(result);
    focusButton.current = true;
  }

  return (
    <div className="grid gap-2">
      {buttonShown && (
        <button
          ref={addButton}
          type="button"
          onClick={() => {
            setAdded(null);
            setOpen(true);
          }}
          aria-describedby={atLimit ? limitId : undefined}
          className={cn(buttonStyles.primary, "w-fit")}
        >
          <PlusIcon size={20} />
          {LOG_COPY.add}
        </button>
      )}
      {open && <AddTopicForm today={today} items={items} onFocused={() => setButtonShown(false)} onDone={close} />}
      {atLimit && (
        <p id={limitId} className="type-small max-w-[34em] text-warn">
          {LOG_COPY.topicsLimitLine}
        </p>
      )}
      <div className="grid justify-items-start">
        <p role="status" className="type-small max-w-[34em] text-ink [overflow-wrap:anywhere] empty:sr-only">
          {added && <AddedText added={added} />}
        </p>
        {added && (
          <Link href={`/log/${added.topic.id}`} aria-label={`${LOG_COPY.addDetails}: ${added.topic.name}`} className={cn("type-small", TEXT_LINK)}>
            {LOG_COPY.addDetails}
          </Link>
        )}
      </div>
    </div>
  );
}

/** "Added {name}. First revision: Sat 12 Dec.", with the name isolated. */
function AddedText({ added }: { added: Added }) {
  const text = addedTopicText(added.topic, added.today);
  const prefix = `Added ${added.topic.name}`;
  return (
    <>
      Added <bdi>{added.topic.name}</bdi>
      {text.slice(prefix.length)}
    </>
  );
}

type FormError = { kind: "fields"; n: number } | { kind: "text"; text: string; n: number };

function AddTopicForm({ today, items, onFocused, onDone }: { today: string; items: readonly MarkableItem[]; onFocused(): void; onDone(result: Added | null): void }) {
  const baseId = useId();
  const id = (f: string) => `${baseId}-${f}`;
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);
  const readOnly = save.signedOut;

  const [start] = useState<AddTopicValues>(() => emptyAddTopic(today));
  const [values, setValues] = useState<AddTopicValues>(start);
  // Typed and not added yet: no quiet refresh (M13), which could fail into a full page load.
  useHoldRefresh(!sameFields(values, start));
  const [errors, setErrors] = useState<Problems<AddTopicField>>({});
  // The duplicate's saved topic, for "Open it".
  const [duplicate, setDuplicate] = useState<{ id: string; name: string } | null>(null);
  const [formError, setFormError] = useState<FormError | null>(null);
  const [pending, setPending] = useState(false);

  const fieldRefs = useRef<Partial<Record<AddTopicField, HTMLElement | null>>>({});
  const saveButton = useRef<HTMLButtonElement>(null);
  const focusNext = useRef<AddTopicField | "save" | null>(null);
  useEffect(() => {
    const target = focusNext.current;
    if (!target) return;
    focusNext.current = null;
    if (target === "save") {
      const active = document.activeElement;
      if (!active || active === document.body) saveButton.current?.focus();
      return;
    }
    fieldRefs.current[target]?.focus();
  });

  const focusName = useEffectEvent(() => {
    fieldRefs.current.name?.focus();
    onFocused();
  });
  useEffect(() => focusName(), []);

  function set<K extends keyof AddTopicValues>(field: K, value: AddTopicValues[K]) {
    const next = { ...values, [field]: value };
    setValues(next);
    if (field === "name") setDuplicate(null);
    if (errors[field as AddTopicField]) {
      const problem = addTopicProblems(next, today)[field as AddTopicField];
      setErrors((e) => {
        const out = { ...e };
        if (problem) out[field as AddTopicField] = problem;
        else delete out[field as AddTopicField];
        return out;
      });
    }
  }

  function blurCheck(field: AddTopicField) {
    const problem = addTopicProblems(values, today, { required: false })[field];
    if (problem) setErrors((e) => ({ ...e, [field]: problem }));
  }

  function showProblems(problems: Problems<AddTopicField>, n: number) {
    setErrors(problems);
    setFormError({ kind: "fields", n });
    focusNext.current = firstProblem(problems, ADD_TOPIC_FIELDS);
  }

  async function submit() {
    if (pending || !canWrite) return;
    const n = (formError?.n ?? 0) + 1;
    setFormError(null);
    setDuplicate(null);
    const problems = addTopicProblems(values, today);
    if (firstProblem(problems, ADD_TOPIC_FIELDS)) return showProblems(problems, n);
    setErrors({});
    setPending(true);
    const result = await callAction(() => createTopic(addTopicInput(values)));
    setPending(false);
    if (result.ok) {
      const { topic } = result.value;
      onDone({ topic: { id: topic.id, name: topic.name, nextRevision: topic.nextRevision }, today });
      return;
    }
    const error = result.error;
    if (error.code === "signed-out") {
      save.markSignedOut();
      return;
    }
    if (error.code === "duplicate" && error.field === "name") {
      setDuplicate(error.topic);
      return showProblems({ name: error.message }, n);
    }
    if (error.code === "invalid" && isFieldOf(error.field, ADD_TOPIC_FIELDS)) return showProblems({ [error.field]: error.message }, n);
    setFormError({ kind: "text", text: error.code === "limit" ? error.message : LOG_COPY.addFailed, n });
    focusNext.current = "save";
  }

  const problemCount = Object.keys(errors).length;

  return (
    <section aria-labelledby={id("title")} className={CARD_STYLES}>
      <CardHead title={LOG_COPY.formTitle} titleId={id("title")} />
      <form
        noValidate
        className="grid gap-5 px-4 pb-4 md:grid-cols-[minmax(0,1fr)_12rem] md:gap-x-4"
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <LogField
          id={id("name")}
          label={LOG_COPY.nameLabel}
          hint={LOG_COPY.nameHint}
          value={values.name}
          error={errors.name}
          errorExtra={
            duplicate && errors.name ? (
              <Link href={`/log/${duplicate.id}`} aria-label={`Open ${duplicate.name}`} className={TEXT_LINK}>
                Open it
              </Link>
            ) : null
          }
          readOnly={readOnly}
          inputRef={(el) => {
            fieldRefs.current.name = el;
          }}
          onChange={(v) => set("name", v)}
          onBlur={() => blurCheck("name")}
        />
        <LogField
          id={id("first")}
          label={LOG_COPY.firstLearnedLabel}
          hint={LOG_COPY.firstLearnedHint}
          type="date"
          max={today}
          value={values.firstLearned}
          error={errors.firstLearned}
          readOnly={readOnly}
          inputRef={(el) => {
            fieldRefs.current.firstLearned = el;
          }}
          onChange={(v) => set("firstLearned", v)}
          onBlur={() => blurCheck("firstLearned")}
        />
        <div className="md:col-span-2">
          <ItemPicker
            items={items}
            value={values.itemId}
            error={errors.itemId}
            disabled={readOnly}
            itemRef={(el) => {
              fieldRefs.current.itemId = el;
            }}
            onChange={(v) => set("itemId", v)}
          />
        </div>

        {formError && (formError.kind === "text" || problemCount > 0) && (
          <p key={formError.n} role="alert" className="type-small max-w-[34em] text-danger md:col-span-2">
            {formError.kind === "text" ? formError.text : fixProblemsLine(problemCount)}
          </p>
        )}

        <div className="grid gap-2 md:col-span-2 md:flex">
          <button
            ref={saveButton}
            type="submit"
            disabled={!canWrite || pending}
            aria-busy={pending || undefined}
            className={cn(buttonStyles.primary, "w-full md:w-auto")}
          >
            {pending && <Spinner />}
            {pending ? LOG_COPY.saving : LOG_COPY.saveTopic}
          </button>
          <button type="button" onClick={() => onDone(null)} disabled={pending} className={cn(buttonStyles.secondary, "w-full md:w-auto")}>
            {LOG_COPY.cancel}
          </button>
        </div>
      </form>
    </section>
  );
}
