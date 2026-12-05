"use client";

// Settings: "Notifications on this device" (M6b, design spec 11.13). The head and intro render on
// the server; the state needs the browser, so it starts as a skeleton (F1) and fills in after the
// first check, which runs again when the tab comes back into view and when the browser's
// permission changes. Which state shows, the chips and every line of copy: lib/push-card.ts.
// Browser calls: lib/push-browser.ts.
//
// Results go in the card's own status line (role="status", empty until the person acts) and error
// line (role="alert"), not the page banners, which are off screen at 390 px. While an action runs,
// every button in the card is disabled and the pressed one shows its loading label; focus then
// moves as the spec's Results table says.
import Link from "next/link";
import { useCallback, useEffect, useId, useRef, useState } from "react";
import { getPushState, isThisDevice, removeDevice, sendTestPush, subscribePush, unsubscribePush } from "@/app/actions/push";
import { formatIstDateTime } from "@/lib/admin-format";
import type { PushDevice, PushState } from "@/lib/push";
import {
  PUSH_COPY,
  PUSH_INTRO,
  type PermissionState,
  type PushCardState,
  focusAfterRemove,
  keyToBytes,
  offText,
  orderDevices,
  pushCardState,
  pushChip,
  removeFailedLine,
  removedLine,
  testResultLine,
} from "@/lib/push-card";
import {
  type BrowserFacts,
  askPermission,
  browserFacts,
  currentPermission,
  dropSubscription,
  existingSubscription,
  registerWorker,
  subscribe,
} from "@/lib/push-browser";
import { CARD_STYLES } from "../Card";
import { cn } from "../cn";
import { BellIcon, BellOffIcon, MonitorSmartphoneIcon } from "../icons";
import { callAction } from "../notices";
import { useCanWrite, useSaveStatus } from "../save/SaveStatusProvider";
import { Spinner, StatusChip, buttonStyles } from "../ui";

const BODY = "grid justify-items-start gap-3 px-4 pb-4";
const INTRO = "type-small max-w-[34em] text-muted";
const STATE_TEXT = "type-small max-w-[34em] text-ink";
const PANEL = "w-full rounded-md bg-sunk px-3 py-2.5";
const SKELETON = "rounded-sm bg-sunk motion-safe:animate-skeleton";

/** What the browser told the first check (and later checks). */
interface Local {
  browser: BrowserFacts;
  permission: PermissionState;
  /** This browser's subscription endpoint (kept only in memory, to turn off). */
  endpoint: string | null;
  /** This browser's row in the list, from isThisDevice. */
  thisId: string | null;
  /** The server knows the subscription (null: couldn't ask). */
  known: boolean | null;
}

type Busy = "on" | "off" | "test" | `remove:${string}` | null;
type FocusTarget = "heading" | "devices" | "on" | "off" | "test" | { remove: string };

export function PushCard({ initial }: { initial: PushState }) {
  const titleId = useId();
  const root = useRef<HTMLElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const devicesHeading = useRef<HTMLHeadingElement>(null);
  const onButton = useRef<HTMLButtonElement>(null);
  const offButton = useRef<HTMLButtonElement>(null);
  const testButton = useRef<HTMLButtonElement>(null);
  const save = useSaveStatus();
  const canWrite = useCanWrite(false);

  // The server's view. A Server Action that changes devices refreshes the page, which brings new
  // props: they replace the local copy, so the list always ends up as the server has it.
  const [server, setServer] = useState(initial);
  const [seen, setSeen] = useState(initial);
  if (initial !== seen) {
    setSeen(initial);
    setServer(initial);
  }
  const { available, publicKey, devices } = server;

  const [local, setLocalState] = useState<Local | null>(null);
  const localRef = useRef<Local | null>(null);
  const setLocal = useCallback((next: Local) => {
    localRef.current = next;
    setLocalState(next);
  }, []);
  const [busy, setBusyState] = useState<Busy>(null);
  const busyRef = useRef<Busy>(null);
  const setBusy = (next: Busy) => {
    busyRef.current = next;
    setBusyState(next);
  };
  const [status, setStatus] = useState("");
  const [error, setError] = useState<string | null>(null);

  const state: PushCardState = !available ? "unavailable" : local ? pushCardState({ available, ...local.browser, permission: local.permission, subscribed: local.endpoint !== null, known: local.known }) : "checking";
  const chip = pushChip(state);
  const ordered = orderDevices(devices, local?.thisId ?? null);

  // ---- Focus: set the target, then the next commit moves it (the button may only appear then).
  const pendingFocus = useRef<FocusTarget | null>(null);
  useEffect(() => {
    const target = pendingFocus.current;
    if (!target) return;
    pendingFocus.current = null;
    const el =
      target === "heading"
        ? heading.current
        : target === "devices"
          ? devicesHeading.current
          : target === "on"
            ? onButton.current
            : target === "off"
              ? offButton.current
              : target === "test"
                ? testButton.current
                : root.current?.querySelector<HTMLElement>(`[data-push-remove="${target.remove}"]`);
    (el ?? heading.current)?.focus();
  });

  // ---- The check: works out the state from the browser and, when it can, the server.
  const check = useRef(0);
  const refresh = useCallback(async () => {
    if (busyRef.current) return;
    const run = ++check.current;
    const browser = browserFacts();
    const permission = browser.supported ? currentPermission() : "default";
    let subscription: PushSubscription | null = null;
    if (browser.supported && !(browser.ios && !browser.standalone)) subscription = await existingSubscription().catch(() => null);
    let thisId: string | null = null;
    let known: boolean | null = null;
    if (subscription) {
      const endpoint = subscription.endpoint;
      const mine = await callAction(() => isThisDevice(endpoint));
      if (mine.ok) {
        thisId = mine.value.id;
        known = thisId !== null;
      }
    }
    // A newer check or an action has started since: its answer wins.
    if (run !== check.current || busyRef.current) return;
    const before = localRef.current;
    const next: Local = { browser, permission, endpoint: subscription?.endpoint ?? null, thisId, known };
    setLocal(next);
    // Allowed again in the browser's settings while the card said Blocked.
    if (before?.permission === "denied" && permission === "granted" && next.endpoint === null) setStatus(PUSH_COPY.result.allowedAgain);
  }, [setLocal]);

  useEffect(() => {
    void refresh();
    const onVisible = () => {
      if (document.visibilityState === "visible") void refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    let permissionStatus: PermissionStatus | null = null;
    const onPermission = () => void refresh();
    navigator.permissions
      ?.query({ name: "notifications" as PermissionName })
      .then((s) => {
        permissionStatus = s;
        s.addEventListener("change", onPermission);
      })
      .catch(() => {});
    return () => {
      document.removeEventListener("visibilitychange", onVisible);
      permissionStatus?.removeEventListener("change", onPermission);
    };
  }, [refresh]);

  // ---- Actions

  function begin(kind: Exclude<Busy, null>) {
    check.current += 1; // any check in flight is now stale
    setBusy(kind);
    setStatus("");
    setError(null);
  }

  function end(focus: FocusTarget) {
    pendingFocus.current = focus;
    setBusy(null);
  }

  function updateLocal(change: Partial<Local>) {
    const base = localRef.current;
    if (base) setLocal({ ...base, ...change });
  }

  const dropRow = (id: string | null) => {
    if (id) setServer((s) => ({ ...s, devices: s.devices.filter((d) => d.id !== id) }));
  };

  /** After "not found": ask the server again (push may have been switched off), then the browser. */
  async function reload() {
    const fresh = await callAction(() => getPushState());
    if (fresh.ok) setServer(fresh.value);
  }

  function turnOn() {
    if (!publicKey || !local) return;
    // Ask first, before anything is awaited, so the browser still counts the tap.
    const asked: Promise<PermissionState> = currentPermission() === "granted" ? Promise.resolve("granted") : askPermission();
    begin("on");
    void finishTurnOn(asked, publicKey, local.browser);
  }

  async function finishTurnOn(asked: Promise<PermissionState>, key: string, browser: BrowserFacts) {
    const permission = await asked;
    if (permission === "denied") {
      updateLocal({ permission });
      setStatus(PUSH_COPY.result.blockChosen);
      end("heading");
      return;
    }
    if (permission !== "granted") {
      setStatus(PUSH_COPY.result.promptClosed);
      end("on");
      return;
    }
    let subscription: PushSubscription;
    try {
      subscription = await subscribe(await registerWorker(), keyToBytes(key));
    } catch {
      updateLocal({ permission });
      setError(PUSH_COPY.error.subscribe);
      end("on");
      return;
    }
    const saved = await callAction(() => subscribePush({ ...subscription.toJSON(), standalone: browser.standalone, isIpad: browser.ipadAsMac }));
    if (saved.ok) {
      const device = saved.value.device;
      setServer((s) => ({ ...s, devices: [device, ...s.devices.filter((d) => d.id !== device.id)] }));
      updateLocal({ permission, endpoint: subscription.endpoint, thisId: device.id, known: true });
      setStatus(PUSH_COPY.result.on);
      end("test");
      return;
    }
    // Not saved: unsubscribe here too, so the browser and the server agree.
    await dropSubscription(subscription);
    updateLocal({ permission, endpoint: null, thisId: null, known: false });
    if (saved.error.code === "signed-out") {
      save.markSignedOut();
      end("on");
      return;
    }
    if (saved.error.code === "not-found") {
      await reload();
      end("heading");
      return;
    }
    setError(saved.error.code === "device-limit" ? PUSH_COPY.error.limit : PUSH_COPY.error.save);
    end("on");
  }

  async function turnOff() {
    begin("off");
    const subscription = await existingSubscription().catch(() => null);
    const endpoint = subscription?.endpoint ?? localRef.current?.endpoint ?? null;
    // The server first: if that fails, nothing changes here, so the device never looks off while
    // it still gets notices.
    if (endpoint) {
      const removed = await callAction(() => unsubscribePush(endpoint));
      if (!removed.ok) {
        if (removed.error.code === "signed-out") save.markSignedOut();
        else setError(PUSH_COPY.error.off);
        end("off");
        return;
      }
    }
    await dropSubscription(subscription);
    dropRow(localRef.current?.thisId ?? null);
    updateLocal({ endpoint: null, thisId: null, known: false });
    setStatus(PUSH_COPY.result.off);
    end("on");
  }

  async function sendTest() {
    // Only to this browser's own device, which the server has confirmed (the button is disabled
    // until then): never to all of the person's devices.
    const thisId = localRef.current?.thisId ?? null;
    if (!thisId) return;
    begin("test");
    const result = await callAction(() => sendTestPush(thisId));
    if (result.ok) {
      const line = testResultLine(result.value.result);
      if (result.value.result === "gone") {
        // The push service said this device (the one the test went to) has gone; the server
        // deleted its row.
        await dropSubscription(await existingSubscription().catch(() => null));
        dropRow(thisId);
        updateLocal({ endpoint: null, thisId: null, known: false });
      }
      if ("status" in line) setStatus(line.status);
      else setError(line.error);
      end(result.value.result === "gone" ? "on" : "test");
      return;
    }
    if (result.error.code === "signed-out") {
      save.markSignedOut();
      end("test");
      return;
    }
    if (result.error.code === "not-found") {
      // The device was removed elsewhere (or push was switched off): it's off here now.
      dropRow(thisId);
      updateLocal({ thisId: null, known: false });
      await reload();
      setError(PUSH_COPY.error.gone);
      end("on");
      return;
    }
    setError(PUSH_COPY.error.test);
    end("test");
  }

  async function remove(device: PushDevice) {
    begin(`remove:${device.id}`);
    const isThis = device.id === localRef.current?.thisId;
    const result = await callAction(() => removeDevice(device.id));
    if (result.ok || result.error.code === "not-found") {
      const next = focusAfterRemove(
        ordered.map((d) => d.id),
        device.id,
      );
      dropRow(device.id);
      if (isThis) {
        // Removing this device's row turns notifications off here too.
        await dropSubscription(await existingSubscription().catch(() => null));
        updateLocal({ endpoint: null, thisId: null, known: false });
      }
      setStatus(isThis ? PUSH_COPY.result.removedThis : removedLine(device.label));
      end(next ? { remove: next } : "devices");
      return;
    }
    if (result.error.code === "signed-out") save.markSignedOut();
    else setError(removeFailedLine(device.label));
    end({ remove: device.id });
  }

  // ---- Rendering

  const disabled = !canWrite || busy !== null;
  const showList = available || devices.length > 0;

  return (
    <section ref={root} aria-labelledby={titleId} className={CARD_STYLES}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-3.5">
        <div className="min-w-0 flex-[1_1_220px]">
          <h2 ref={heading} id={titleId} tabIndex={-1} className="type-title w-fit [overflow-wrap:anywhere]">
            {PUSH_COPY.title}
          </h2>
        </div>
        <div className="flex items-center gap-3 self-start whitespace-nowrap">
          {chip ? <StatusChip chip={chip} /> : <span aria-hidden="true" className="block h-6 w-14 rounded-full bg-sunk motion-safe:animate-skeleton" />}
        </div>
      </div>
      <div className={BODY}>
        <p className={INTRO}>
          {PUSH_INTRO.before}
          <Link href="/notifications" className="text-accent underline underline-offset-2">
            {PUSH_INTRO.link}
          </Link>
          {PUSH_INTRO.after}
        </p>
        <div aria-busy={state === "checking" || undefined} className="grid w-full justify-items-start gap-3">
          <StateBody
            state={state}
            permission={local?.permission ?? "default"}
            busy={busy}
            disabled={disabled}
            onTurnOn={turnOn}
            onTurnOff={() => void turnOff()}
            onTest={() => void sendTest()}
            canTest={!!local?.thisId}
            refs={{ onButton, offButton, testButton }}
          />
          <div className="grid w-full gap-1">
            <p role="status" className="type-small max-w-[34em] text-ink">
              {status}
            </p>
            {error && (
              <p role="alert" className="type-small max-w-[34em] text-danger">
                {error}
              </p>
            )}
          </div>
        </div>
        {showList && (
          <div className="grid w-full gap-1 border-t border-line pt-4">
            <h3 ref={devicesHeading} tabIndex={-1} className="type-body-strong w-fit text-ink">
              {PUSH_COPY.devicesTitle}
            </h3>
            {ordered.length > 0 ? (
              <ul className="grid w-full">
                {ordered.map((device) => (
                  <DeviceRow
                    key={device.id}
                    device={device}
                    isThis={device.id === local?.thisId}
                    removing={busy === `remove:${device.id}`}
                    disabled={disabled}
                    onRemove={() => void remove(device)}
                  />
                ))}
              </ul>
            ) : (
              <p className="type-small text-muted">{PUSH_COPY.noDevices}</p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function StateBody({
  state,
  permission,
  busy,
  disabled,
  onTurnOn,
  onTurnOff,
  onTest,
  canTest,
  refs,
}: {
  state: PushCardState;
  permission: PermissionState;
  busy: Busy;
  disabled: boolean;
  onTurnOn(): void;
  onTurnOff(): void;
  onTest(): void;
  /** The server has confirmed this browser's device, so a test can go to it alone. */
  canTest: boolean;
  refs: {
    onButton: React.RefObject<HTMLButtonElement | null>;
    offButton: React.RefObject<HTMLButtonElement | null>;
    testButton: React.RefObject<HTMLButtonElement | null>;
  };
}) {
  switch (state) {
    case "checking":
      return (
        <>
          <span className="sr-only">Checking this device</span>
          <div className={cn(SKELETON, "h-4 w-[70%]")} />
          <div className={cn(SKELETON, "h-11 w-[200px] max-w-full")} />
        </>
      );
    case "unavailable":
      return <p className={STATE_TEXT}>{PUSH_COPY.state.unavailable}</p>;
    case "unsupported":
      return <p className={STATE_TEXT}>{PUSH_COPY.state.unsupported}</p>;
    case "home-screen":
      return (
        <>
          <p className={STATE_TEXT}>
            On iPhone and iPad, add FDE Journey to your Home Screen first (Share <span aria-hidden="true">→</span>
            <span className="sr-only">, then</span> Add to Home Screen).
          </p>
          <div className={PANEL}>
            <ol className="type-small grid list-decimal gap-1 pl-5 text-ink">
              {PUSH_COPY.homeScreenSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ol>
          </div>
          <p className={INTRO}>{PUSH_COPY.homeScreenNote}</p>
        </>
      );
    case "blocked":
      return (
        <>
          <p className={STATE_TEXT}>{PUSH_COPY.state.blocked}</p>
          <div className={PANEL}>
            <ul className="type-small grid list-disc gap-1 pl-5 text-ink">
              {PUSH_COPY.allowSteps.map((step) => (
                <li key={step}>{step}</li>
              ))}
            </ul>
          </div>
          <p className={INTRO}>{PUSH_COPY.allowNote}</p>
        </>
      );
    case "off":
      return (
        <>
          <p className={STATE_TEXT}>{offText(permission)}</p>
          <div className="flex flex-wrap gap-2">
            <CardButton buttonRef={refs.onButton} icon={<BellIcon size={18} />} label={PUSH_COPY.turnOn} busyLabel={PUSH_COPY.turningOn} busy={busy === "on"} disabled={disabled} onClick={onTurnOn} />
          </div>
        </>
      );
    case "on":
      return (
        <>
          <p className={STATE_TEXT}>{PUSH_COPY.state.on}</p>
          <div className="flex flex-wrap gap-2">
            <CardButton buttonRef={refs.testButton} label={PUSH_COPY.sendTest} busyLabel={PUSH_COPY.sending} busy={busy === "test"} disabled={disabled || !canTest} onClick={onTest} />
            <CardButton buttonRef={refs.offButton} icon={<BellOffIcon size={18} />} label={PUSH_COPY.turnOff} busyLabel={PUSH_COPY.turningOff} busy={busy === "off"} disabled={disabled} onClick={onTurnOff} />
          </div>
        </>
      );
  }
}

function CardButton({
  buttonRef,
  icon,
  label,
  busyLabel,
  busy,
  disabled,
  onClick,
}: {
  buttonRef: React.RefObject<HTMLButtonElement | null>;
  icon?: React.ReactElement<{ className?: string }>;
  label: string;
  busyLabel: string;
  busy: boolean;
  disabled: boolean;
  onClick(): void;
}) {
  return (
    <button ref={buttonRef} type="button" onClick={onClick} disabled={disabled} aria-busy={busy || undefined} className={cn(buttonStyles.secondary, "w-fit")}>
      {icon && <span className={cn("flex flex-none", busy && "motion-safe:hidden")}>{icon}</span>}
      {busy && <Spinner />}
      {busy ? busyLabel : label}
    </button>
  );
}

function DeviceRow({
  device,
  isThis,
  removing,
  disabled,
  onRemove,
}: {
  device: PushDevice;
  isThis: boolean;
  removing: boolean;
  disabled: boolean;
  onRemove(): void;
}) {
  const added = formatIstDateTime(device.createdAt);
  return (
    <li className="grid grid-cols-[18px_minmax(0,1fr)_auto] items-start gap-x-3 border-t border-line py-3 first:border-t-0">
      <MonitorSmartphoneIcon size={18} className="mt-0.5 text-muted" />
      <div className="grid min-w-0 gap-1">
        <p className="type-body-strong text-ink [overflow-wrap:anywhere]">{device.label}</p>
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="type-small text-muted">Added {added}</span>
          {isThis && <StatusChip chip={{ label: PUSH_COPY.thisDevice, variant: "tag" }} />}
        </div>
      </div>
      <button type="button" data-push-remove={device.id} onClick={onRemove} disabled={disabled} aria-busy={removing || undefined} className={buttonStyles.secondarySm}>
        {removing && <Spinner />}
        {removing ? PUSH_COPY.removing : PUSH_COPY.remove}
        <span className="sr-only">{isThis ? ` ${device.label}, this device` : ` ${device.label}, added ${added}`}</span>
      </button>
    </li>
  );
}
