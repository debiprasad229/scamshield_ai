import assert from "node:assert/strict";
import { describe, it } from "node:test";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { AuthProvider } from "../src/contexts/AuthContext.js";
import { ForgotPasswordPage } from "../src/pages/ForgotPasswordPage.js";
import { LoginPage } from "../src/pages/LoginPage.js";
import { RegisterPage } from "../src/pages/RegisterPage.js";

describe("Frontend Firebase Auth UI Tests", () => {
  it("renders Login, Register, and ForgotPassword pages cleanly", () => {
    const loginHtml = renderToStaticMarkup(
      React.createElement(
        AuthProvider,
        null,
        React.createElement(MemoryRouter, null, React.createElement(LoginPage)),
      ),
    );
    assert.ok(loginHtml.includes("Sign in to ScamShield AI"));
    assert.ok(loginHtml.includes("Continue with Google"));

    const registerHtml = renderToStaticMarkup(
      React.createElement(
        AuthProvider,
        null,
        React.createElement(MemoryRouter, null, React.createElement(RegisterPage)),
      ),
    );
    assert.ok(registerHtml.includes("Create your ScamShield AI account"));

    const resetHtml = renderToStaticMarkup(
      React.createElement(
        AuthProvider,
        null,
        React.createElement(MemoryRouter, null, React.createElement(ForgotPasswordPage)),
      ),
    );
    assert.ok(resetHtml.includes("Reset your password"));
  });
});
