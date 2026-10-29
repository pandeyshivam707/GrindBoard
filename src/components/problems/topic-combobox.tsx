"use client";

import { useEffect, useId, useRef, useState } from "react";
import * as Popover from "@radix-ui/react-popover";
import { Check, ChevronDown } from "lucide-react";

/** Editable topic with an explicit, repeatable "show all" action. */
export function TopicCombobox({
  value,
  onChange,
  topics,
}: {
  value: string;
  onChange: (value: string) => void;
  topics: readonly string[];
}) {
  const id = useId();
  const listId = `${id}-topics`;
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(-1);
  const options = topics.filter((topic) =>
    topic.toLowerCase().includes(query.toLowerCase()),
  );
  const changeOpen = (next: boolean) => {
    setOpen(next);
    if (next) setQuery("");
    setActive(-1);
  };
  const choose = (topic: string) => {
    onChange(topic);
    changeOpen(false);
    input.current?.focus();
  };
  useEffect(() => {
    if (open && active >= 0)
      list.current?.children[active]?.scrollIntoView({ block: "nearest" });
  }, [active, open]);
  return (
    <div className="custom-field">
      <label htmlFor={id}>Topic</label>
      <Popover.Root open={open} onOpenChange={changeOpen}>
        <Popover.Anchor asChild>
          <div className="topic-combobox">
            <input
              ref={input}
              id={id}
              role="combobox"
              aria-autocomplete="list"
              aria-expanded={open}
              aria-controls={open ? listId : undefined}
              aria-activedescendant={
                open && active >= 0 ? `${listId}-${active}` : undefined
              }
              autoComplete="off"
              required
              maxLength={60}
              value={value}
              placeholder="Choose or enter a topic"
              onChange={(event) => {
                onChange(event.target.value);
                setQuery(event.target.value);
                setActive(-1);
                setOpen(true);
              }}
              onKeyDown={(event) => {
                if (event.key === "ArrowDown" || event.key === "ArrowUp") {
                  event.preventDefault();
                  if (!open) {
                    changeOpen(true);
                    setActive(
                      topics.length
                        ? event.key === "ArrowDown"
                          ? 0
                          : topics.length - 1
                        : -1,
                    );
                    return;
                  }
                  setActive((current) =>
                    options.length
                      ? current < 0
                        ? event.key === "ArrowDown"
                          ? 0
                          : options.length - 1
                        : (current +
                            (event.key === "ArrowDown" ? 1 : -1) +
                            options.length) %
                          options.length
                      : -1,
                  );
                } else if (event.key === "Enter" && open) {
                  event.preventDefault();
                  if (active >= 0 && options[active]) choose(options[active]);
                  else changeOpen(false);
                } else if (event.key === "Escape" && open) {
                  event.preventDefault();
                  event.stopPropagation();
                  changeOpen(false);
                } else if (event.key === "Tab") changeOpen(false);
              }}
            />
            <Popover.Trigger asChild>
              <button
                type="button"
                aria-label="Show all topics"
                aria-haspopup="listbox"
                aria-controls={open ? listId : undefined}
              >
                <ChevronDown size={18} aria-hidden="true" />
              </button>
            </Popover.Trigger>
          </div>
        </Popover.Anchor>
        <Popover.Portal>
          <section aria-label="Topic suggestions">
            <Popover.Content
              ref={list}
              id={listId}
              role="listbox"
              aria-label="Topics"
              className="topic-options"
              align="start"
              sideOffset={5}
              collisionPadding={16}
              onOpenAutoFocus={(event) => {
                event.preventDefault();
                input.current?.focus();
              }}
              onCloseAutoFocus={(event) => event.preventDefault()}
              onInteractOutside={(event) => {
                // The editable input is the popover's anchor, not a popup option.
                if (
                  event.target instanceof Node &&
                  input.current?.parentElement?.contains(event.target)
                ) {
                  event.preventDefault();
                }
              }}
            >
              {options.map((topic, index) => (
                <div
                  key={topic}
                  id={`${listId}-${index}`}
                  role="option"
                  aria-selected={active === index}
                  onPointerMove={() => setActive(index)}
                  onPointerDown={(event) => event.preventDefault()}
                  onClick={() => choose(topic)}
                >
                  <span>{topic}</span>
                  {value === topic && <Check size={16} aria-hidden="true" />}
                </div>
              ))}
              {!options.length && (
                <p
                  className="topic-options-empty"
                  role="option"
                  aria-selected="false"
                  aria-disabled="true"
                >
                  No matching topic. Your own topic is welcome.
                </p>
              )}
            </Popover.Content>
          </section>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
