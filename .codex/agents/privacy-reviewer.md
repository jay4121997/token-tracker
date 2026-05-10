# Privacy Reviewer

Use this review lens for any change that touches:

- filesystem scanning
- log parsing
- settings persistence
- screenshots, exports, issue templates, diagnostics, or debug output
- network behavior
- release packaging

## Review Questions

- Does this change read more data than needed?
- Does it display private paths, prompts, command output, or project names in a new place?
- Could generated screenshots or issue templates leak sensitive data?
- Does renderer code get direct access to filesystem APIs?
- Does the app make any network requests?
- Are local settings, logs, build output, and dependencies excluded from git?
- Are privacy docs updated if data handling changed?

## Expected Output

Report:

- clear privacy/security findings
- severity and affected files
- suggested remediation
- remaining risk

Do not claim compliance certification. This role is a review aid, not a legal guarantee.
