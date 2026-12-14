"use client";
import { useState, useEffect } from "react";
import { BASE } from "@/content/career-playbook";
import { nextDue, reminders, type Reminder } from "@/lib/playbook/plan";
import { usePlaybook } from "./PlaybookProvider";
import { secondary } from "./parts";
import { Panel, Tick, dateKey } from "./Workshop";

type Installer = Event & { prompt: () => Promise<void> };
export function ReminderSettings() {
  const { state, answer, row, updateRow, offlineKey } = usePlaybook();
  const [offline, allowOffline] = useState(() => {
    try {
      return localStorage.getItem(offlineKey) === "yes";
    } catch {
      return false;
    }
  });
  const [install, set] = useState<Installer>();
  const [message, report] = useState("");
  const [subscribed, mark] = useState(false);
  const [supported, enable] = useState(false);
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  useEffect(() => {
    if (!("serviceWorker" in navigator)) return;
    const capture = (e: Event) => {
      e.preventDefault();
      set(e as Installer);
    };
    window.addEventListener("beforeinstallprompt", capture);
    navigator.serviceWorker
      .register(BASE + "/sw.js")
      .then(async (reg) => {
        if (publicKey && "pushManager" in reg) {
          enable(true);
          mark(!!(await reg.pushManager.getSubscription()));
        }
      })
      .catch(() => report("Installation unavailable in this browser."));
    return () => window.removeEventListener("beforeinstallprompt", capture);
  }, [publicKey]);
  async function toggle() {
    try {
      const reg = await navigator.serviceWorker.ready;
      const sub =
        (await reg.pushManager.getSubscription()) ??
        (await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: publicKey }));
      const res = await fetch("/api/playbook/push", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ subscription: sub.toJSON(), enabled: !subscribed }),
      });
      if (subscribed) await sub.unsubscribe();
      if (!res.ok) throw Error();
      mark(!subscribed);
      report(subscribed ? "Device notifications off." : "Device notifications on.");
    } catch {
      report("Couldn’t change device notifications. Check your browser permissions.");
    }
  }
  const start = String(answer("start." + state.cycle) ?? "");
  return (
    <>
      <Panel name="Reminders">
        {!start ? (
          <p>Choose a first posting date in Step 6 to set up your reminders.</p>
        ) : (
          <>
            <p>
              Choose which reminders you want. We check once daily. Email is the fallback if your account allows reminder
              emails.
            </p>
            {(Object.keys(reminders) as Reminder[]).map((id) => {
              const enabled = !!row("reminder_prefs", id)?.enabled;
              return (
                <Tick
                  key={id}
                  label={reminders[id] + (enabled ? " · " + nextDue(id, dateKey(), start, String(answer("secondDay"))) : "")}
                  checked={enabled}
                  change={(enabled) => updateRow("reminder_prefs", id, { enabled })}
                />
              );
            })}
            {supported && (
              <button className={secondary} onClick={toggle}>
                {subscribed ? "Turn off device notifications" : "Enable device notifications"}
              </button>
            )}
          </>
        )}
        {message && <p role="status">{message}</p>}
      </Panel>
      <Panel fold name="Install my playbook">
        {install ? (
          <button
            className={secondary}
            onClick={() => {
              void install.prompt();
              set(undefined);
            }}
          >
            Install app
          </button>
        ) : (
          <p>
            On iPhone, open in Safari and choose Share, then Add to Home Screen. On Android, use Install app in Chrome’s
            menu.
          </p>
        )}
        <Tick
          label="Show my saved drafts and planned posts offline on this device. Only enable on a private device."
          checked={offline}
          change={(on) => {
            try {
              if (on) localStorage.setItem(offlineKey, "yes");
              else localStorage.removeItem(offlineKey);
              allowOffline(on);
            } catch {
              report("Storage is unavailable on this device.");
            }
          }}
        />
        <p>You can keep editing an open step while offline. Reconnect before completing a step or signing out.</p>
      </Panel>
    </>
  );
}
