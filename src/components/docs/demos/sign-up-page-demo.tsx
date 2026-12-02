"use client";

import {useEffect, useRef, useState} from "react";
import {SignUpPage, CodePanel, EMPTY_VALUES} from "@/registry/veyl/sign-up-page";
import type {SignUpConfig, SignUpField, SignUpLogEvent, SignUpValues} from "@/registry/veyl/sign-up-page";

/** The site's current theme: dark when the page has a .dark class on <html>. */
const siteTheme = (): "light" | "dark" => (document.documentElement.classList.contains("dark") ? "dark" : "light");

export default function SignUpPageDemo() {
  const [config, setConfig] = useState<SignUpConfig>({theme: "light", accent: "ink", radius: "soft", providers: true, sound: false});
  const [values, setValues] = useState<SignUpValues>(EMPTY_VALUES);
  const [focused, setFocused] = useState<SignUpField | null>(null);
  const [events, setEvents] = useState<SignUpLogEvent[]>([]);
  const start = useRef(0);
  const id = useRef(0);

  useEffect(() => {
    start.current = Date.now();
  }, []);

  // Follow the site's theme toggle: take its theme now, and again every time it changes.
  useEffect(() => {
    const sync = () => setConfig((c) => (c.theme === siteTheme() ? c : {...c, theme: siteTheme()}));
    sync();
    const watcher = new MutationObserver(sync);
    watcher.observe(document.documentElement, {attributes: true, attributeFilter: ["class"]});
    return () => watcher.disconnect();
  }, []);

  const log = (label: string, value?: string) => setEvents((e) => [{id: ++id.current, at: Date.now() - start.current, label, value}, ...e].slice(0, 9));

  return (
    <SignUpPage
      theme={config.theme}
      accent={config.accent}
      radius={config.radius}
      providers={config.providers ? ["google", "github"] : []}
      sound={config.sound}
      onProvider={() => ({name: "Grace Hopper", email: "grace@navy.mil"})}
      onSubmit={() => true}
      onValuesChange={setValues}
      onFocusField={setFocused}
      onEvent={(e) => log(e.label, e.value)}
      aside={
        <CodePanel
          config={config}
          values={values}
          focused={focused}
          events={events}
          onConfigChange={(next) => {
            const key = (Object.keys(next) as (keyof SignUpConfig)[]).find((k) => next[k] !== config[k]);
            if (key) log(key, JSON.stringify(next[key]));
            setConfig(next);
          }}
        />
      }
    />
  );
}