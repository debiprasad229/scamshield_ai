import assert from "node:assert/strict";
import { describe, it } from "node:test";
import React from "react";
import type { AwarenessGuide, ScamReportRecord } from "@scamshield/shared";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { AwarenessCenterContent } from "../src/components/awareness/AwarenessCenterContent";
import { ReportsConsole } from "../src/components/reports/ReportsConsole";
import { AuthProvider } from "../src/contexts/AuthContext";
import { EmailAnalyzerPage } from "../src/pages/EmailAnalyzerPage";
import { MessageScannerPage } from "../src/pages/MessageScannerPage";
import { ScreenshotAnalyzerPage } from "../src/pages/ScreenshotAnalyzerPage";
import { UrlScannerPage } from "../src/pages/UrlScannerPage";

const sampleGuide: AwarenessGuide = {
  id: "guide-phishing",
  slug: "phishing-messages-and-spoofed-portals",
  category: "phishing",
  categoryLabel: "Phishing",
  title: "Recognizing Phishing Messages and Spoofed Login Portals",
  severity: "critical",
  threatOverview: "Attackers impersonate trusted brands to steal credentials.",
  warningSigns: ["Urgent account suspension threat"],
  attackerTechniques: ["Lookalike domain registration"],
  preventionSteps: ["Use saved bookmarks instead of message links"],
  recoverySteps: ["Change affected passwords immediately"],
  relatedScannerPath: "/scanner/message",
};

const sampleReport: ScamReportRecord = {
  id: "675300000000000000000001",
  referenceId: "SR-20261206-A1B2C3D4",
  userId: "uid-1",
  category: "phishing",
  title: "Spoofed bank SMS",
  description: "Received suspicious verification link.",
  suspiciousUrl: "https://phishing-test.invalid/login",
  channel: "sms",
  status: "submitted",
  createdAt: "2026-12-06T12:00:00.000Z",
  updatedAt: "2026-12-06T12:00:00.000Z",
};

describe("Phase 8 Prevention Center, Reports UI & Guest Scanner Tests", () => {
  it("renders AwarenessCenterContent with 7 categories, guide sections, and guest/auth states", () => {
    const guestHtml = renderToStaticMarkup(
      <MemoryRouter>
        <AwarenessCenterContent
          guides={[sampleGuide]}
          isLoading={false}
          isError={false}
          selectedCategory="all"
          searchQuery=""
          isAuthenticated={false}
          onSelectCategory={() => {}}
          onSearchChange={() => {}}
        />
      </MemoryRouter>,
    );

    assert.ok(guestHtml.includes("UPI &amp; Payment Fraud"));
    assert.ok(guestHtml.includes("OTP Scams"));
    assert.ok(guestHtml.includes("Warning Signs"));
    assert.ok(guestHtml.includes("Common Attacker Techniques"));
    assert.ok(guestHtml.includes("Practical Prevention Steps"));
    assert.ok(guestHtml.includes("What To Do If You Encountered or Fell Victim to This Scam"));
    assert.ok(guestHtml.includes("Sign In to Report"));

    const loadingHtml = renderToStaticMarkup(
      <MemoryRouter>
        <AwarenessCenterContent
          guides={[]}
          isLoading={true}
          isError={false}
          selectedCategory="all"
          searchQuery=""
          isAuthenticated={true}
          onSelectCategory={() => {}}
          onSearchChange={() => {}}
        />
      </MemoryRouter>,
    );
    assert.ok(loadingHtml.includes("Loading Awareness Guides"));

    const errorHtml = renderToStaticMarkup(
      <MemoryRouter>
        <AwarenessCenterContent
          guides={[]}
          isLoading={false}
          isError={true}
          errorMessage="API timeout"
          selectedCategory="all"
          searchQuery=""
          isAuthenticated={true}
          onSelectCategory={() => {}}
          onSearchChange={() => {}}
        />
      </MemoryRouter>,
    );
    assert.ok(errorHtml.includes("Unable to Load Awareness Guides"));

    const emptyHtml = renderToStaticMarkup(
      <MemoryRouter>
        <AwarenessCenterContent
          guides={[]}
          isLoading={false}
          isError={false}
          selectedCategory="all"
          searchQuery="nomatch"
          isAuthenticated={true}
          onSelectCategory={() => {}}
          onSearchChange={() => {}}
        />
      </MemoryRouter>,
    );
    assert.ok(emptyHtml.includes("No Matching Prevention Guides"));
  });

  it("renders ReportsConsole with warnings, non-clickable suspiciousUrl, and states", () => {
    const html = renderToStaticMarkup(
      <MemoryRouter>
        <ReportsConsole
          reports={[sampleReport]}
          isLoading={false}
          isError={false}
          isSubmitting={false}
          lastCreatedReport={sampleReport}
          deletingId={null}
          categoryFilter="all"
          statusFilter="all"
          onCategoryFilterChange={() => {}}
          onStatusFilterChange={() => {}}
          onPageChange={() => {}}
          onSubmitReport={() => {}}
          onDeleteReport={() => {}}
        />
      </MemoryRouter>,
    );

    assert.ok(html.includes("Do Not Submit Sensitive Credentials"));
    assert.ok(html.includes("Personal Incident Log Only"));
    assert.ok(html.includes("SR-20261206-A1B2C3D4"));
    assert.ok(html.includes("https://phishing-test.invalid/login"));
    assert.equal(html.includes('href="https://phishing-test.invalid/login"'), false);

    const emptyHtml = renderToStaticMarkup(
      <MemoryRouter>
        <ReportsConsole
          reports={[]}
          isLoading={false}
          isError={false}
          isSubmitting={false}
          lastCreatedReport={null}
          deletingId={null}
          categoryFilter="all"
          statusFilter="all"
          onCategoryFilterChange={() => {}}
          onStatusFilterChange={() => {}}
          onPageChange={() => {}}
          onSubmitReport={() => {}}
          onDeleteReport={() => {}}
        />
      </MemoryRouter>,
    );
    assert.ok(emptyHtml.includes("No Reports Found"));
  });

  it("renders all four scanner pages cleanly in guest mode without Firebase auth", () => {
    const queryClient = new QueryClient();
    const pages = [
      <MessageScannerPage key="msg" />,
      <UrlScannerPage key="url" />,
      <EmailAnalyzerPage key="email" />,
      <ScreenshotAnalyzerPage key="img" />,
    ];

    for (const page of pages) {
      const html = renderToStaticMarkup(
        <QueryClientProvider client={queryClient}>
          <AuthProvider>
            <MemoryRouter>{page}</MemoryRouter>
          </AuthProvider>
        </QueryClientProvider>,
      );
      assert.ok(html.length > 100);
    }
  });
});
