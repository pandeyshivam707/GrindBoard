"use client";

import Link from "next/link";
import * as DropdownMenu from "@radix-ui/react-dropdown-menu";
import { ArrowRight, Menu, X } from "lucide-react";
import { useRef, useState } from "react";
import { Brand } from "@/components/layout/brand";
import { useAuth } from "@/components/auth/auth-provider";

const sections = [
  { href: "#features", label: "Features" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#preview", label: "Preview" },
];

export function PublicNavigation() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const followingLink = useRef(false);
  const firstItem = useRef<HTMLAnchorElement>(null);
  return (
    <header className="public-header">
      <nav
        className="public-navigation landing-container"
        aria-label="Public navigation"
      >
        <Brand />
        <div className="public-section-links">
          {sections.map((section) => (
            <a key={section.href} href={section.href}>
              {section.label}
            </a>
          ))}
        </div>
        <div className="public-nav-actions">
          <Link
            className="public-auth-link"
            href={user ? "/account" : "/login"}
          >
            {user ? "Account" : "Sign in"}
          </Link>
          <Link href="/dashboard" className="button button-dark">
            Open Workspace <ArrowRight size={15} />
          </Link>
          <DropdownMenu.Root open={open} onOpenChange={setOpen} modal={false}>
            <DropdownMenu.Trigger
              className="public-menu-trigger"
              aria-label="Page navigation"
              aria-expanded={open}
            >
              {open ? <X size={21} /> : <Menu size={21} />}
            </DropdownMenu.Trigger>
            <DropdownMenu.Portal>
              <nav aria-label="Mobile public navigation">
                <DropdownMenu.Content
                  className="public-mobile-menu"
                  align="end"
                  sideOffset={14}
                  onFocusCapture={(event) => {
                    if (event.target === event.currentTarget) {
                      requestAnimationFrame(() => firstItem.current?.focus());
                    }
                  }}
                  onCloseAutoFocus={(event) => {
                    if (followingLink.current) {
                      event.preventDefault();
                      followingLink.current = false;
                    }
                  }}
                >
                  <DropdownMenu.Label>Explore Grindboard</DropdownMenu.Label>
                  {sections.map((section, index) => (
                    <DropdownMenu.Item
                      key={section.href}
                      asChild
                      onSelect={() => {
                        followingLink.current = true;
                      }}
                    >
                      <a
                        href={section.href}
                        ref={index === 0 ? firstItem : undefined}
                      >
                        {section.label}
                        <ArrowRight size={15} />
                      </a>
                    </DropdownMenu.Item>
                  ))}
                  <DropdownMenu.Item asChild>
                    <Link href={user ? "/account" : "/login"}>
                      {user ? "Account" : "Sign in"}
                      <ArrowRight size={15} />
                    </Link>
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </nav>
            </DropdownMenu.Portal>
          </DropdownMenu.Root>
        </div>
      </nav>
    </header>
  );
}
