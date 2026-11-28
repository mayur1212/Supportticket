# Relay Desk

A React and TypeScript support ticket dashboard with a mock asynchronous API and original SVG graphics.

## Run locally

Use Node.js 24 and run these commands from the repository directory.

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. The queue shows a brief loading state before the three sample tickets appear.

## Reproduce the failed save and retry

1. Refresh the page to restore the sample tickets and reset the first-save failure.
2. Select the **Open** filter. On ticket **#101**, choose **Resolved** under **Update status**, then select **Save**.
3. An error appears. The ticket still shows **Open** under **Saved status** and stays in the Open filter.
4. Select **Retry**. The save succeeds and the Open filter shows its empty state.
5. Select **Resolved**. Ticket **#101** now appears with **Resolved** as its saved status, and the filter count is **2**.

You can complete the flow with Tab, the arrow keys, and Enter or Space. The mock API keeps successful changes in memory until you refresh.

## Verification and AI use

Codex helped implement the dashboard, mock API, and SVG graphics, and ran verification. The Chrome checks covered loading, keyboard operation, failure and retry, and filter updates at desktop and mobile widths. A clean `npm ci`, `npm run lint`, and `npm run build` passed.
